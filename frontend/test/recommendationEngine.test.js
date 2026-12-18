import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateEstimatedAttendees, generateRecommendations } from '../src/services/recommendationEngine.js';
import { INITIAL_SERVICES, INITIAL_JOGLO_MENUS, INITIAL_BUNDLES } from '../src/data/mockData.js';

test('AC-01: Undangan < 100 ditolak', () => {
  const result = generateRecommendations(
    { eventType: 'wedding', invitations: 99, budget: 10000000 },
    INITIAL_SERVICES,
    INITIAL_JOGLO_MENUS,
    INITIAL_BUNDLES
  );
  assert.equal(result.success, false);
  assert.match(result.error, /minimal adalah 100/i);
});

test('AC-02: Wedding 100 undangan -> 160 estimasi tamu', () => {
  const attendees = calculateEstimatedAttendees('wedding', 100);
  assert.equal(attendees, 160);

  const attendees200 = calculateEstimatedAttendees('wedding', 200);
  assert.equal(attendees200, 320);
});

test('AC-03: Non-wedding 100 undangan -> 200 estimasi tamu', () => {
  const attendees = calculateEstimatedAttendees('non-wedding', 100);
  assert.equal(attendees, 200);

  const attendees200 = calculateEstimatedAttendees('non-wedding', 200);
  assert.equal(attendees200, 400);
});

test('AC-07: Total di bawah budget masuk kelompok sesuai budget', () => {
  const result = generateRecommendations(
    { eventType: 'wedding', invitations: 100, budget: 15000000 },
    INITIAL_SERVICES,
    INITIAL_JOGLO_MENUS,
    INITIAL_BUNDLES
  );
  assert.equal(result.success, true);
  assert.ok(result.recommendations.within_budget.length > 0);
  result.recommendations.within_budget.forEach((item) => {
    assert.ok(item.total_cost <= 15000000);
    assert.equal(item.budget_status, 'within');
  });
});

test('AC-08: Total di atas budget masuk kelompok alternatif', () => {
  const result = generateRecommendations(
    { eventType: 'wedding', invitations: 100, budget: 5000000 },
    INITIAL_SERVICES,
    INITIAL_JOGLO_MENUS,
    INITIAL_BUNDLES
  );
  assert.equal(result.success, true);
  result.recommendations.above_budget.forEach((item) => {
    assert.ok(item.total_cost > 5000000);
    assert.equal(item.budget_status, 'above');
  });
});

test('AC-09: Tidak ada pilihan sesuai budget -> alternatif tetap ditampilkan', () => {
  const result = generateRecommendations(
    { eventType: 'wedding', invitations: 200, budget: 1000000 },
    INITIAL_SERVICES,
    INITIAL_JOGLO_MENUS,
    INITIAL_BUNDLES
  );
  assert.equal(result.success, true);
  assert.equal(result.recommendations.within_budget.length, 0);
  assert.ok(result.recommendations.above_budget.length > 0);
  assert.match(result.message, /Belum ditemukan konfigurasi/i);
});

test('AC-10: Bundling kapasitas 200 dinilai terhadap jumlah undangan U, bukan porsi G', () => {
  // If U = 200, Bundle 1 (max 200) must be flagged sufficient
  const result = generateRecommendations(
    { eventType: 'wedding', invitations: 200, budget: 20000000, preferences: ['bundle'] },
    INITIAL_SERVICES,
    INITIAL_JOGLO_MENUS,
    INITIAL_BUNDLES
  );
  const bundle1 = [...result.recommendations.within_budget, ...result.recommendations.above_budget].find(
    (r) => r.id === 'rec-bundle-bundle-1'
  );
  assert.ok(bundle1);
  assert.equal(bundle1.is_capacity_sufficient, true);
});
