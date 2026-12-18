const {
  Service,
  Menu,
  BundlePackage,
  BundleItem,
  RecommendationRule,
} = require('../models');
const { validateAndEstimateEvent } = require('./pricingService');
const { formatRupiah } = require('../utils/response');

/**
 * Generates combinations with replacement of size `k` from `arr`.
 * Allows 2 Joglo slots to have different menus (AC-05) or same menu.
 */
function combinationsWithReplacement(arr, k) {
  if (k === 0) return [[]];
  if (arr.length === 0) return [];
  const results = [];

  function backtrack(startIdx, current) {
    if (current.length === k) {
      results.push([...current]);
      return;
    }
    for (let i = startIdx; i < arr.length; i += 1) {
      current.push(arr[i]);
      backtrack(i, current);
      current.pop();
    }
  }

  backtrack(0, []);
  return results;
}

/**
 * Selects up to `maxCount` representative menus while preserving any preferred menus
 * and distinct price points (min, mid, max) for scalability.
 */
function selectCandidateMenus(menus, preferredMenuIds = [], maxCount = 6) {
  if (menus.length <= maxCount) return menus;

  const preferredSet = new Set(preferredMenuIds);
  const preferred = menus.filter((m) => preferredSet.has(m.id));
  const others = menus.filter((m) => !preferredSet.has(m.id));

  const picked = [...preferred];
  const seenPrices = new Set(picked.map((m) => Number(m.price_per_portion)));

  // First pass: pick distinct price points
  for (const menu of others) {
    if (picked.length >= maxCount) break;
    const price = Number(menu.price_per_portion);
    if (!seenPrices.has(price)) {
      picked.push(menu);
      seenPrices.add(price);
    }
  }

  // Second pass: fill remaining slots if needed
  for (const menu of others) {
    if (picked.length >= maxCount) break;
    if (!picked.some((p) => p.id === menu.id)) {
      picked.push(menu);
    }
  }

  return picked.sort((a, b) => Number(a.price_per_portion) - Number(b.price_per_portion));
}

/**
 * Knowledge-Based Recommendation Engine using Forward Chaining (PRD Section 8).
 */
async function generateRecommendations({
  event_type,
  invitation_quantity,
  budget,
  service_preferences = ['buffet', 'joglo', 'bundle'],
  menu_preferences = [],
}) {
  // RULE 1 & RULE 2: Validate minimum 100 invitations & calculate estimated attendees
  const { eventType, estimatedAttendees } = await validateAndEstimateEvent(
    event_type,
    invitation_quantity
  );

  const numericBudget = Number(budget);
  const allowedServices = new Set(
    Array.isArray(service_preferences) && service_preferences.length > 0
      ? service_preferences
      : ['buffet', 'joglo', 'bundle']
  );

  // RULE 3: Retrieve active service prices, menus, rules, and bundles
  const [activeMenus, activeRules, activeBundles] = await Promise.all([
    Menu.findAll({
      where: { is_active: true },
      include: [
        {
          model: Service,
          as: 'service',
          where: { is_active: true },
          attributes: ['id', 'code', 'name', 'service_type'],
        },
      ],
      order: [['price_per_portion', 'ASC']],
    }),
    RecommendationRule.findAll({
      where: { is_active: true },
      order: [['priority', 'ASC'], ['id', 'ASC']],
    }),
    BundlePackage.findAll({
      where: { is_active: true },
      include: [{ model: BundleItem, as: 'items', required: false }],
      order: [['price', 'ASC']],
    }),
  ]);

  const menusByType = {
    buffet: selectCandidateMenus(
      activeMenus.filter((m) => m.service.service_type === 'buffet'),
      menu_preferences
    ),
    joglo: selectCandidateMenus(
      activeMenus.filter((m) => m.service.service_type === 'joglo'),
      menu_preferences
    ),
  };

  const candidates = [];

  // RULE 4, 5, 6: Generate valid service configurations from rules & calculate total cost
  for (const rule of activeRules) {
    const components = Array.isArray(rule.components_json) ? rule.components_json : [];
    if (components.length === 0) continue;

    // Check if all required service types in the rule are allowed by service_preferences
    const isRuleAllowed = components.every((comp) => allowedServices.has(comp.service_type));
    if (!isRuleAllowed) continue;

    // Build slot menu combinations for each component in the rule
    let ruleCombinations = [[]];
    let possible = true;

    for (const comp of components) {
      const pool = menusByType[comp.service_type] || [];
      if (pool.length === 0) {
        possible = false;
        break;
      }
      const slotCombos = combinationsWithReplacement(pool, comp.slots);
      const nextCombinations = [];
      for (const existing of ruleCombinations) {
        for (const combo of slotCombos) {
          nextCombinations.push([...existing, ...combo]);
        }
      }
      ruleCombinations = nextCombinations;
    }

    if (!possible) continue;

    const componentDesc = components
      .map((c) => `${c.slots} ${c.service_type === 'buffet' ? 'Prasmanan' : 'Joglo'}`)
      .join(' dan ');

    for (const menuList of ruleCombinations) {
      let totalPrice = 0;
      const selectedMenus = [];
      const priceBreakdown = [];

      menuList.forEach((menu, index) => {
        const unitPrice = Number(menu.price_per_portion);
        const subtotal = unitPrice * estimatedAttendees;
        totalPrice += subtotal;

        selectedMenus.push({
          slot_index: index + 1,
          service_id: menu.service.id,
          service_name: menu.service.name,
          service_type: menu.service.service_type,
          menu_id: menu.id,
          menu_name: menu.name,
          price_per_portion: unitPrice,
        });

        priceBreakdown.push({
          slot_index: index + 1,
          item_name: `${menu.service.name} - ${menu.name}`,
          portions: estimatedAttendees,
          unit_price: unitPrice,
          subtotal,
        });
      });

      const budgetDiff = totalPrice - numericBudget;
      const isWithinBudget = totalPrice <= numericBudget;

      const explanation = [
        isWithinBudget
          ? `Sesuai budget karena total biaya (${formatRupiah(totalPrice)}) berada di bawah atau sama dengan anggaran (${formatRupiah(numericBudget)}).`
          : `Alternatif di atas budget karena biaya melebihi anggaran sebesar ${formatRupiah(budgetDiff)}.`,
        `Pilihan ini menggunakan konfigurasi ${rule.name} dengan ${componentDesc} untuk estimasi ${estimatedAttendees} tamu.`,
      ];

      candidates.push({
        recommendation_type: 'rule',
        rule_id: rule.id,
        rule_code: rule.code,
        rule_name: rule.name,
        bundle_id: null,
        selected_menus: selectedMenus,
        price_breakdown: priceBreakdown,
        total_price: totalPrice,
        budget_status: isWithinBudget ? 'within_budget' : 'above_budget',
        budget_difference: budgetDiff,
        explanation,
      });
    }
  }

  // Include valid fixed bundle packages if 'bundle' is in service_preferences
  if (allowedServices.has('bundle')) {
    for (const bundle of activeBundles) {
      // PRD 3.4: Bundle capacity is compared against invitation_quantity, NOT estimated_attendees
      if (bundle.capacity_invitations < invitation_quantity) {
        continue;
      }

      const totalPrice = Number(bundle.price);
      const budgetDiff = totalPrice - numericBudget;
      const isWithinBudget = totalPrice <= numericBudget;

      const explanation = [
        isWithinBudget
          ? `Sesuai budget karena harga paket (${formatRupiah(totalPrice)}) tidak melebihi anggaran (${formatRupiah(numericBudget)}).`
          : `Alternatif di atas budget karena biaya melebihi anggaran sebesar ${formatRupiah(budgetDiff)}.`,
        `Paket tetap ${bundle.name} dengan kapasitas hingga ${bundle.capacity_invitations} undangan (untuk ${invitation_quantity} undangan Anda).`,
      ];

      candidates.push({
        recommendation_type: 'bundle',
        rule_id: null,
        rule_code: bundle.code,
        rule_name: bundle.name,
        bundle_id: bundle.id,
        capacity_invitations: bundle.capacity_invitations,
        selected_menus: [],
        bundle_items: (bundle.items || []).map((bi) => ({
          item_name: bi.item_name,
          quantity_info: bi.quantity_info,
        })),
        price_breakdown: [
          {
            slot_index: 1,
            item_name: bundle.name,
            portions: 1,
            unit_price: totalPrice,
            subtotal: totalPrice,
          },
        ],
        total_price: totalPrice,
        budget_status: isWithinBudget ? 'within_budget' : 'above_budget',
        budget_difference: budgetDiff,
        explanation,
      });
    }
  }

  // RULE 7 & 8: Separate into within_budget and above_budget
  const withinBudget = candidates
    .filter((c) => c.budget_status === 'within_budget')
    // RULE 9: Sort within-budget by ascending total price
    .sort((a, b) => a.total_price - b.total_price);

  const aboveBudget = candidates
    .filter((c) => c.budget_status === 'above_budget')
    // RULE 10: Sort above-budget by smallest positive budget difference
    .sort((a, b) => a.budget_difference - b.budget_difference);

  const message =
    withinBudget.length > 0
      ? 'Recommendation generated successfully'
      : `Belum ditemukan pilihan yang memenuhi anggaran ${formatRupiah(numericBudget)}, berikut alternatif terdekat di atas budget.`;

  return {
    event_summary: {
      event_type: eventType.code,
      event_type_name: eventType.name,
      invitation_quantity,
      estimated_attendees: estimatedAttendees,
      budget: numericBudget,
    },
    recommendations: {
      within_budget: withinBudget,
      above_budget: aboveBudget,
    },
    counts: {
      within_budget: withinBudget.length,
      above_budget: aboveBudget.length,
    },
    message,
  };
}

module.exports = {
  generateRecommendations,
  combinationsWithReplacement,
  selectCandidateMenus,
};
