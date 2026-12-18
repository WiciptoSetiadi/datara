const { computeEstimatedAttendees } = require('../../src/services/pricingService');
const {
  combinationsWithReplacement,
  selectCandidateMenus,
} = require('../../src/services/recommendationService');

describe('Unit Tests — Guest Estimation & Recommendation Helpers', () => {
  test('AC-02: Wedding guest estimation U * 2 * 0.8 (100 -> 160, 200 -> 320)', () => {
    expect(computeEstimatedAttendees(100, 1.6)).toBe(160);
    expect(computeEstimatedAttendees(200, 1.6)).toBe(320);
  });

  test('AC-03: Non-wedding guest estimation U * 2 (100 -> 200, 200 -> 400)', () => {
    expect(computeEstimatedAttendees(100, 2.0)).toBe(200);
    expect(computeEstimatedAttendees(200, 2.0)).toBe(400);
  });

  test('combinationsWithReplacement allows 2 different Joglo menus or same menu', () => {
    const menus = [{ id: 1 }, { id: 2 }];
    const combos = combinationsWithReplacement(menus, 2);
    expect(combos).toHaveLength(3); // [1,1], [1,2], [2,2]
    expect(combos.some((c) => c[0].id === 1 && c[1].id === 2)).toBe(true);
  });

  test('selectCandidateMenus preserves preferred menus and distinct price points', () => {
    const menus = [
      { id: 1, price_per_portion: 6000 },
      { id: 2, price_per_portion: 10000 },
      { id: 3, price_per_portion: 10000 },
      { id: 4, price_per_portion: 12000 },
      { id: 5, price_per_portion: 15000 },
      { id: 6, price_per_portion: 18000 },
      { id: 7, price_per_portion: 18000 },
    ];
    const selected = selectCandidateMenus(menus, [3], 4);
    expect(selected).toHaveLength(4);
    expect(selected.some((m) => m.id === 3)).toBe(true);
  });
});
