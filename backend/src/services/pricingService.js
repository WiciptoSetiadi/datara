const { EventType, Menu, Service, BundlePackage, Package } = require('../models');
const config = require('../config/env');
const { BadRequestError, NotFoundError } = require('../utils/errors');

/**
 * Pure calculation for guest estimation based on event multiplier.
 * Wedding: U * 2 * 0.8 (multiplier 1.6)
 * Non-wedding: U * 2 (multiplier 2.0)
 */
function computeEstimatedAttendees(invitationQuantity, guestMultiplier) {
  return Math.round(Number(invitationQuantity) * Number(guestMultiplier));
}

/**
 * Validates event type & invitation quantity (>= 100), returning eventType record and estimated attendees.
 */
async function validateAndEstimateEvent(eventTypeCode, invitationQuantity) {
  const eventType = await EventType.findOne({
    where: { code: eventTypeCode, is_active: true },
  });
  if (!eventType) {
    throw new BadRequestError(`Invalid or inactive event_type: ${eventTypeCode}`, null, 'INVALID_EVENT_TYPE');
  }

  const minInvitations = Math.max(
    config.businessRules.minInvitations,
    Number(eventType.min_invitations || config.businessRules.minInvitations)
  );

  if (!Number.isInteger(invitationQuantity) || invitationQuantity < minInvitations) {
    throw new BadRequestError(
      `Minimum invitation quantity is ${minInvitations}`,
      [{ path: 'invitation_quantity', message: `Must be an integer >= ${minInvitations}` }],
      'MIN_INVITATIONS_NOT_MET'
    );
  }

  const estimatedAttendees = computeEstimatedAttendees(
    invitationQuantity,
    eventType.guest_multiplier
  );

  return {
    eventType,
    estimatedAttendees,
  };
}

/**
 * Calculates dynamic pricing strictly from DB records (never trusts client-supplied prices).
 * Supports:
 * - mode: 'custom' | 'recommendation' with items: [{ menu_id, portions?, slot_index? }]
 * - mode: 'bundle' with bundle_id (rejects any customization attempt in MVP)
 */
async function calculateCatalog2027Pricing({
  event_type,
  invitation_quantity,
  package_code = null,
  package_quantity = null,
  addons = [],
}) {
  const eventType = await EventType.findOne({
    where: { code: event_type, is_active: true },
  });
  if (!eventType) {
    throw new BadRequestError(`Invalid or inactive event_type: ${event_type}`, null, 'INVALID_EVENT_TYPE');
  }

  const calculatedItems = [];
  let totalAmount = 0;
  let pkg = null;
  let estimatedAttendees = Math.max(1, Number(invitation_quantity) || 1);

  if (package_code) {
    pkg = await Package.findOne({
      where: { code: package_code, is_active: true },
    });
    if (!pkg) {
      throw new NotFoundError(`Catalog package ${package_code} not found or inactive`);
    }

    const minOrder = Number(pkg.min_order || 1);
    const qty = package_quantity !== null && package_quantity !== undefined ? Number(package_quantity) : minOrder;
    if (!Number.isInteger(qty) || qty < minOrder) {
      throw new BadRequestError(
        `Minimum order for "${pkg.name}" is ${minOrder}`,
        null,
        'MIN_ORDER_NOT_MET'
      );
    }

    const unitPrice = Number(pkg.price);
    const subtotal = unitPrice * qty;
    totalAmount += subtotal;

    if (pkg.group_name === 'Paket Bundling') {
      estimatedAttendees = pkg.code <= 'P15' ? 350 : pkg.code <= 'P17' ? 500 : 1000;
    } else if (pkg.capacity) {
      estimatedAttendees = Number(pkg.capacity) * qty;
    } else {
      estimatedAttendees = qty;
    }

    calculatedItems.push({
      service_id: null,
      menu_id: null,
      bundle_id: null,
      service_name_snapshot: pkg.group_name,
      menu_name_snapshot: pkg.name,
      unit_price_snapshot: unitPrice,
      portions: qty,
      subtotal,
      configuration_type: pkg.group_name === 'Paket Bundling' ? 'bundle' : 'buffet',
      slot_index: 1,
    });
  }

  if (Array.isArray(addons) && addons.length > 0) {
    for (let i = 0; i < addons.length; i += 1) {
      const addon = addons[i];
      const qty = Number(addon.qty || 0);
      if (!Number.isInteger(qty) || qty <= 0) {
        throw new BadRequestError('Addon quantity must be a positive integer');
      }

      let unitPrice = null;
      let serviceId = null;
      let menuId = null;
      let serviceName = 'Tambahan';
      let menuName = addon.name || 'Item Tambahan';

      if (addon.package_code) {
        const addonPkg = await Package.findOne({
          where: { code: addon.package_code, is_active: true },
        });
        if (!addonPkg) {
          throw new BadRequestError(`Addon package ${addon.package_code} not found or inactive`);
        }
        unitPrice = Number(addonPkg.price);
        serviceName = addonPkg.group_name;
        menuName = addonPkg.name;
      } else if (addon.menu_id) {
        const addonMenu = await Menu.findOne({
          where: { id: addon.menu_id, is_active: true },
          include: [{ model: Service, as: 'service', required: false }],
        });
        if (!addonMenu) {
          throw new BadRequestError(`Addon menu ID ${addon.menu_id} not found or inactive`);
        }
        unitPrice = Number(addonMenu.price_per_portion);
        serviceId = addonMenu.service?.id || null;
        menuId = addonMenu.id;
        serviceName = addonMenu.service?.name || 'Tambahan';
        menuName = addonMenu.name;
      } else if (addon.name) {
        const addonMenu = await Menu.findOne({
          where: { name: addon.name, is_active: true },
          include: [{ model: Service, as: 'service', required: false }],
        });
        if (addonMenu) {
          unitPrice = Number(addonMenu.price_per_portion);
          serviceId = addonMenu.service?.id || null;
          menuId = addonMenu.id;
          serviceName = addonMenu.service?.name || 'Tambahan';
          menuName = addonMenu.name;
        } else {
          const addonPkg = await Package.findOne({
            where: { name: addon.name, is_active: true },
          });
          if (addonPkg) {
            unitPrice = Number(addonPkg.price);
            serviceName = addonPkg.group_name;
            menuName = addonPkg.name;
          }
        }
      }

      if (unitPrice === null) {
        throw new BadRequestError(`Addon "${menuName}" not found or inactive`, null, 'INVALID_OR_INACTIVE_MENU');
      }

      const subtotal = unitPrice * qty;
      totalAmount += subtotal;

      calculatedItems.push({
        service_id: serviceId,
        menu_id: menuId,
        bundle_id: null,
        service_name_snapshot: serviceName,
        menu_name_snapshot: menuName,
        unit_price_snapshot: unitPrice,
        portions: qty,
        subtotal,
        configuration_type: 'joglo',
        slot_index: calculatedItems.length + 1,
      });
    }
  }

  return {
    event_summary: {
      event_type: eventType.code,
      event_type_name: eventType.name,
      invitation_quantity: Math.max(1, Number(invitation_quantity) || 1),
      estimated_attendees: estimatedAttendees,
    },
    configuration_type: pkg?.group_name === 'Paket Bundling' ? 'bundle' : 'custom',
    bundle: null,
    items: calculatedItems,
    total_amount: totalAmount,
  };
}

async function calculatePricing({
  event_type,
  invitation_quantity,
  mode = 'custom',
  items = [],
  bundle_id = null,
  custom_bundle_items = null,
  package_code = null,
  package_quantity = null,
  addons = [],
}) {
  if (package_code || (Array.isArray(addons) && addons.length > 0)) {
    return calculateCatalog2027Pricing({
      event_type,
      invitation_quantity,
      package_code,
      package_quantity,
      addons,
    });
  }

  const { eventType, estimatedAttendees } = await validateAndEstimateEvent(
    event_type,
    invitation_quantity
  );

  if (mode === 'bundle' || bundle_id) {
    if (Array.isArray(custom_bundle_items) && custom_bundle_items.length > 0) {
      throw new BadRequestError(
        'Bundle customization is not allowed in MVP',
        null,
        'BUNDLE_CUSTOMIZATION_NOT_ALLOWED'
      );
    }

    if (!bundle_id) {
      throw new BadRequestError('bundle_id is required for bundle pricing');
    }

    const bundle = await BundlePackage.findOne({
      where: { id: bundle_id, is_active: true },
    });
    if (!bundle) {
      throw new NotFoundError('Bundle package not found or inactive');
    }

    if (invitation_quantity > bundle.capacity_invitations) {
      throw new BadRequestError(
        `Invitation quantity (${invitation_quantity}) exceeds bundle capacity (${bundle.capacity_invitations})`,
        null,
        'BUNDLE_CAPACITY_EXCEEDED'
      );
    }

    const totalAmount = Number(bundle.price);

    return {
      event_summary: {
        event_type: eventType.code,
        event_type_name: eventType.name,
        invitation_quantity,
        estimated_attendees: estimatedAttendees,
      },
      configuration_type: 'bundle',
      bundle: {
        id: bundle.id,
        code: bundle.code,
        name: bundle.name,
        capacity_invitations: bundle.capacity_invitations,
        price: totalAmount,
      },
      items: [
        {
          bundle_id: bundle.id,
          service_id: null,
          menu_id: null,
          service_name_snapshot: 'Paket Bundling',
          menu_name_snapshot: bundle.name,
          unit_price_snapshot: totalAmount,
          portions: 1,
          subtotal: totalAmount,
          configuration_type: 'bundle',
          slot_index: 1,
        },
      ],
      total_amount: totalAmount,
    };
  }

  // Dynamic per-portion pricing for custom / recommendation items
  if (!Array.isArray(items) || items.length === 0) {
    throw new BadRequestError('At least one menu item is required for pricing calculation');
  }

  const menuIds = [...new Set(items.map((i) => i.menu_id))];
  const menus = await Menu.findAll({
    where: { id: menuIds, is_active: true },
    include: [
      {
        model: Service,
        as: 'service',
        where: { is_active: true },
      },
    ],
  });

  const menuMap = new Map(menus.map((m) => [m.id, m]));
  const calculatedItems = [];
  let totalAmount = 0;

  for (let idx = 0; idx < items.length; idx += 1) {
    const reqItem = items[idx];
    const menu = menuMap.get(reqItem.menu_id);
    if (!menu) {
      throw new BadRequestError(
        `Menu with ID ${reqItem.menu_id} is not found or inactive`,
        null,
        'INVALID_OR_INACTIVE_MENU'
      );
    }

    const portions = reqItem.portions !== undefined ? Number(reqItem.portions) : estimatedAttendees;
    if (!Number.isInteger(portions) || portions < estimatedAttendees) {
      throw new BadRequestError(
        `Portions for menu "${menu.name}" must be at least ${estimatedAttendees} (estimated attendees)`,
        null,
        'INSUFFICIENT_PORTIONS'
      );
    }

    const unitPrice = Number(menu.price_per_portion);
    const subtotal = unitPrice * portions;
    totalAmount += subtotal;

    calculatedItems.push({
      service_id: menu.service.id,
      menu_id: menu.id,
      bundle_id: null,
      service_name_snapshot: menu.service.name,
      menu_name_snapshot: menu.name,
      unit_price_snapshot: unitPrice,
      portions,
      subtotal,
      configuration_type: menu.service.service_type, // 'buffet' | 'joglo'
      slot_index: reqItem.slot_index || idx + 1,
    });
  }

  return {
    event_summary: {
      event_type: eventType.code,
      event_type_name: eventType.name,
      invitation_quantity,
      estimated_attendees: estimatedAttendees,
    },
    configuration_type: mode === 'recommendation' ? 'recommendation' : 'custom',
    bundle: null,
    items: calculatedItems,
    total_amount: totalAmount,
  };
}

module.exports = {
  computeEstimatedAttendees,
  validateAndEstimateEvent,
  calculatePricing,
};
