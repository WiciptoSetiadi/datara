const request = require('supertest');
const app = require('../../src/app');
const config = require('../../src/config/env');
const {
  sequelize,
  Menu,
  Booking,
  BookingPayment,
  RefreshToken,
} = require('../../src/models');

const API_KEY = config.apiKeys[0];

// Helper that attaches x-api-key automatically to Supertest requests
const api = {
  get: (url) => request(app).get(url).set('x-api-key', API_KEY),
  post: (url) => request(app).post(url).set('x-api-key', API_KEY),
  patch: (url) => request(app).patch(url).set('x-api-key', API_KEY),
  put: (url) => request(app).put(url).set('x-api-key', API_KEY),
  delete: (url) => request(app).delete(url).set('x-api-key', API_KEY),
};

describe('Integration Tests — Reza Catering Backend (AC-01 to AC-20)', () => {
  let customerToken;
  let customer2Token;
  let adminToken;
  let prasmanan29kMenu;
  let jogloMenu1;
  let jogloMenu2;
  let bundle200;

  const testEventDate = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  })();

  const concurrentTestDate = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 45);
    return d.toISOString().slice(0, 10);
  })();

  beforeAll(async () => {
    await sequelize.authenticate();

    // Clean transactional tables before test run
    await BookingPayment.destroy({ where: {}, force: true });
    await Booking.destroy({ where: {}, force: true });
    await RefreshToken.destroy({ where: {}, force: true });

    // Login seeded admin & customer
    const adminLogin = await api
      .post('/api/auth/login')
      .send({ email: 'admin@rezacatering.com', password: 'AdminReza123!' });
    expect(adminLogin.statusCode).toBe(200);
    expect(adminLogin.body.data.access_token).toBeTruthy();
    expect(adminLogin.body.data.refresh_token).toBeTruthy();
    adminToken = adminLogin.body.data.access_token;

    const custLogin = await api
      .post('/api/auth/login')
      .send({ email: 'customer@example.com', password: 'Customer123!' });
    expect(custLogin.statusCode).toBe(200);
    customerToken = custLogin.body.data.access_token;

    // Register or login second customer for ownership isolation test
    const uniqueEmail = `cust2_${Date.now()}@example.com`;
    const cust2Reg = await api
      .post('/api/auth/register')
      .send({
        name: 'Customer Dua',
        email: uniqueEmail,
        password: 'Password123!',
        phone: '081111222333',
      });
    expect(cust2Reg.statusCode).toBe(201);
    customer2Token = cust2Reg.body.data.access_token;

    // Fetch catalog items for tests
    const menusRes = await api.get('/api/catalog/menus');
    expect(menusRes.statusCode).toBe(200);
    const menus = menusRes.body.data;
    prasmanan29kMenu = menus.find(
      (m) => m.service.service_type === 'buffet' && Number(m.price_per_portion) === 29000
    );
    const jogloMenus = menus.filter((m) => m.service.service_type === 'joglo');
    jogloMenu1 = jogloMenus[0];
    jogloMenu2 = jogloMenus[1];

    const bundlesRes = await api.get('/api/catalog/bundles');
    expect(bundlesRes.statusCode).toBe(200);
    bundle200 = bundlesRes.body.data.find((b) => b.capacity_invitations === 200);
  });

  afterAll(async () => {
    await sequelize.close();
  });

  test('Auth: public routes, JWT Access Token, Refresh Token rotation & Logout', async () => {
    // Public routes must be reachable from the browser without x-api-key
    const noKey = await request(app).get('/api/catalog/services');
    expect(noKey.statusCode).toBe(200);

    // Login & rotate refresh token
    const loginRes = await api
      .post('/api/auth/login')
      .send({ email: 'customer@example.com', password: 'Customer123!' });
    expect(loginRes.statusCode).toBe(200);
    const oldRefresh = loginRes.body.data.refresh_token;

    const refreshRes = await api
      .post('/api/auth/refresh')
      .send({ refresh_token: oldRefresh });
    expect(refreshRes.statusCode).toBe(200);
    expect(refreshRes.body.data.access_token).toBeTruthy();
    expect(refreshRes.body.data.refresh_token).toBeTruthy();
    expect(refreshRes.body.data.refresh_token).not.toBe(oldRefresh);

    // Reusing old refresh token must fail (reuse detection)
    const reuseRes = await api
      .post('/api/auth/refresh')
      .send({ refresh_token: oldRefresh });
    expect(reuseRes.statusCode).toBe(401);
    expect(reuseRes.body.code).toBe('REFRESH_TOKEN_REVOKED');

    // Logout revokes current refresh token
    const login2 = await api
      .post('/api/auth/login')
      .send({ email: 'customer@example.com', password: 'Customer123!' });
    const logoutRes = await api
      .post('/api/auth/logout')
      .send({ refresh_token: login2.body.data.refresh_token });
    expect(logoutRes.statusCode).toBe(200);

    const afterLogout = await api
      .post('/api/auth/refresh')
      .send({ refresh_token: login2.body.data.refresh_token });
    expect(afterLogout.statusCode).toBe(401);
  });

  test('Health check, Public catalog & Admin list endpoints return standardized pagination', async () => {
    const health = await api.get('/api/health');
    expect(health.statusCode).toBe(200);

    const services = await api.get('/api/catalog/services?page=1&limit=1');
    expect(services.statusCode).toBe(200);
    expect(services.body.data).toHaveLength(1);
    expect(services.body.meta.pagination).toMatchObject({
      page: 1,
      limit: 1,
      has_next_page: true,
      has_prev_page: false,
    });
    expect(services.body.meta.pagination.total).toBeGreaterThanOrEqual(2);

    const menusPage2 = await api.get('/api/catalog/menus?page=2&limit=3');
    expect(menusPage2.statusCode).toBe(200);
    expect(menusPage2.body.data.length).toBeGreaterThan(0);
    expect(menusPage2.body.data.length).toBeLessThanOrEqual(3);
    expect(menusPage2.body.meta.pagination.page).toBe(2);
    expect(menusPage2.body.meta.pagination.has_prev_page).toBe(true);

    const adminMenus = await api
      .get('/api/admin/menus?page=1&limit=2')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminMenus.statusCode).toBe(200);
    expect(adminMenus.body.data).toHaveLength(2);
    expect(adminMenus.body.meta.pagination.limit).toBe(2);
  });

  test('AC-01: Undangan 99 ditolak', async () => {
    const res = await api
      .post('/api/pricing/calculate')
      .send({
        event_type: 'wedding',
        invitation_quantity: 99,
        items: [{ menu_id: prasmanan29kMenu.id }],
      });
    expect(res.statusCode).toBe(400);
    expect(res.body.code).toBe('MIN_INVITATIONS_NOT_MET');
  });

  test('AC-02 & AC-04: Wedding 100 undangan -> 160 estimasi tamu & Prasmanan Rp29.000 dihitung sesuai porsi', async () => {
    const res = await api
      .post('/api/pricing/calculate')
      .send({
        event_type: 'wedding',
        invitation_quantity: 100,
        items: [{ menu_id: prasmanan29kMenu.id }],
      });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.event_summary.estimated_attendees).toBe(160);
    expect(res.body.data.total_amount).toBe(160 * 29000);
  });

  test('AC-03: Non-wedding 100 undangan -> 200 estimasi tamu', async () => {
    const res = await api
      .post('/api/pricing/calculate')
      .send({
        event_type: 'non_wedding',
        invitation_quantity: 100,
        items: [{ menu_id: prasmanan29kMenu.id }],
      });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.event_summary.estimated_attendees).toBe(200);
  });

  test('AC-05 & AC-06: Dua menu Joglo berbeda & E1+E2 (Prasmanan + Joglo) dapat diproses bersama', async () => {
    const res = await api
      .post('/api/pricing/calculate')
      .send({
        event_type: 'wedding',
        invitation_quantity: 100,
        items: [
          { menu_id: prasmanan29kMenu.id, slot_index: 1 },
          { menu_id: jogloMenu1.id, slot_index: 2 },
          { menu_id: jogloMenu2.id, slot_index: 3 },
        ],
      });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.items).toHaveLength(3);
    const expectedTotal =
      160 * Number(prasmanan29kMenu.price_per_portion) +
      160 * Number(jogloMenu1.price_per_portion) +
      160 * Number(jogloMenu2.price_per_portion);
    expect(res.body.data.total_amount).toBe(expectedTotal);
  });

  test('AC-07 & AC-08: Recommendation memisahkan within_budget dan above_budget sesuai aturan', async () => {
    const res = await api
      .post('/api/recommendations')
      .send({
        event_type: 'wedding',
        invitation_quantity: 100,
        budget: 7000000,
        service_preferences: ['buffet', 'joglo', 'bundle'],
      });
    expect(res.statusCode).toBe(200);
    expect(res.body.event_summary.estimated_attendees).toBe(160);

    const { within_budget, above_budget } = res.body.recommendations;
    expect(Array.isArray(within_budget)).toBe(true);
    expect(Array.isArray(above_budget)).toBe(true);
    expect(within_budget.length).toBeGreaterThan(0);
    expect(above_budget.length).toBeGreaterThan(0);

    within_budget.forEach((rec) => {
      expect(rec.total_price).toBeLessThanOrEqual(7000000);
      expect(rec.budget_status).toBe('within_budget');
    });

    above_budget.forEach((rec) => {
      expect(rec.total_price).toBeGreaterThan(7000000);
      expect(rec.budget_status).toBe('above_budget');
    });

    // Check sorting: within_budget ascending by total_price
    for (let i = 1; i < within_budget.length; i += 1) {
      expect(within_budget[i].total_price).toBeGreaterThanOrEqual(within_budget[i - 1].total_price);
    }
    // Check sorting: above_budget ascending by budget_difference
    for (let i = 1; i < above_budget.length; i += 1) {
      expect(above_budget[i].budget_difference).toBeGreaterThanOrEqual(
        above_budget[i - 1].budget_difference
      );
    }
  });

  test('AC-09: Tidak ada pilihan sesuai budget -> alternatif di atas budget tetap ditampilkan', async () => {
    const res = await api
      .post('/api/recommendations')
      .send({
        event_type: 'wedding',
        invitation_quantity: 100,
        budget: 1000000, // terlalu kecil
        service_preferences: ['buffet', 'joglo', 'bundle'],
      });
    expect(res.statusCode).toBe(200);
    expect(res.body.recommendations.within_budget).toHaveLength(0);
    expect(res.body.recommendations.above_budget.length).toBeGreaterThan(0);
  });

  test('AC-10 & AC-11: Bundling kapasitas 200 maksimal 200 undangan & kustomisasi bundling ditolak pada MVP', async () => {
    const okRes = await api
      .post('/api/pricing/calculate')
      .send({
        event_type: 'wedding',
        invitation_quantity: 200,
        mode: 'bundle',
        bundle_id: bundle200.id,
      });
    expect(okRes.statusCode).toBe(200);
    expect(okRes.body.data.total_amount).toBe(Number(bundle200.price));

    const overRes = await api
      .post('/api/pricing/calculate')
      .send({
        event_type: 'wedding',
        invitation_quantity: 201,
        mode: 'bundle',
        bundle_id: bundle200.id,
      });
    expect(overRes.statusCode).toBe(400);
    expect(overRes.body.code).toBe('BUNDLE_CAPACITY_EXCEEDED');

    const customRes = await api
      .post('/api/pricing/calculate')
      .send({
        event_type: 'wedding',
        invitation_quantity: 150,
        mode: 'bundle',
        bundle_id: bundle200.id,
        custom_bundle_items: [{ menu_id: jogloMenu1.id }],
      });
    expect(customRes.statusCode).toBe(400);
    expect(customRes.body.code).toBe('BUNDLE_CUSTOMIZATION_NOT_ALLOWED');
  });

  test('AC-18: Customer mengubah harga request -> Backend menolak manipulasi', async () => {
    const res = await api
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        event_type: 'wedding',
        event_date: testEventDate,
        location: 'Gedung Serbaguna Jakarta',
        invitation_quantity: 100,
        budget: 10000000,
        configuration_type: 'custom',
        items: [{ menu_id: prasmanan29kMenu.id }],
        client_total_amount: 100000, // Manipulated price!
      });
    expect(res.statusCode).toBe(400);
    expect(res.body.code).toBe('PRICE_MANIPULATION_DETECTED');
  });

  test('AC-12..AC-15, AC-17, AC-19, AC-20: Booking capacity, snapshot, DP validation & ownership', async () => {
    // Create 4 pending bookings on testEventDate
    const createdIds = [];
    const bookingCodes = [];
    for (let i = 0; i < 4; i += 1) {
      const res = await api
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          event_type: 'wedding',
          event_date: testEventDate,
          location: `Venue ${i + 1}`,
          invitation_quantity: 100,
          budget: 10000000,
          configuration_type: 'custom',
          items: [{ menu_id: prasmanan29kMenu.id }],
        });
      expect(res.statusCode).toBe(201);
      createdIds.push(res.body.data.id);
      bookingCodes.push(res.body.data.booking_code);
    }

    // Public tracking: no auth, requires matching booking code/id + registered phone
    const tracked = await request(app).get(
      `/api/bookings/track?booking_code=${bookingCodes[0]}&phone=081298765432`
    );
    expect(tracked.statusCode).toBe(200);
    expect(tracked.body.data.booking_code).toBe(bookingCodes[0]);
    expect(tracked.body.data.user.email).toBeUndefined();
    expect(tracked.body.data.user.phone).toContain('****');

    const trackedById = await request(app).get(
      `/api/bookings/track?booking_id=${createdIds[0]}&phone=081298765432`
    );
    expect(trackedById.statusCode).toBe(200);

    const wrongPhone = await request(app).get(
      `/api/bookings/track?booking_code=${bookingCodes[0]}&phone=081111111111`
    );
    expect(wrongPhone.statusCode).toBe(404);
    expect(wrongPhone.body.code).toBe('BOOKING_NOT_FOUND');

    // AC-14: Pending bookings do NOT count toward capacity
    let avail = await api.get(`/api/bookings/availability?date=${testEventDate}`);
    expect(avail.body.data.confirmed_count).toBe(0);
    expect(avail.body.data.status).toBe('Available');

    // Ownership check: customer2 cannot view customer1's booking
    const forbiddenView = await api
      .get(`/api/bookings/${createdIds[0]}`)
      .set('Authorization', `Bearer ${customer2Token}`);
    expect(forbiddenView.statusCode).toBe(403);

    // Confirm 2 bookings -> AC-12: Available
    await api
      .patch(`/api/admin/bookings/${createdIds[0]}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'confirmed' });
    await api
      .patch(`/api/admin/bookings/${createdIds[1]}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'confirmed' });

    avail = await api.get(`/api/bookings/availability?date=${testEventDate}`);
    expect(avail.body.data.confirmed_count).toBe(2);
    expect(avail.body.data.status).toBe('Available');

    // Cancel 4th booking -> AC-15: Cancelled does not count
    await api
      .patch(`/api/admin/bookings/${createdIds[3]}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'cancelled' });

    avail = await api.get(`/api/bookings/availability?date=${testEventDate}`);
    expect(avail.body.data.confirmed_count).toBe(2);

    // Confirm 3rd booking -> AC-13: Fully booked
    await api
      .patch(`/api/admin/bookings/${createdIds[2]}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'confirmed' });

    avail = await api.get(`/api/bookings/availability?date=${testEventDate}`);
    expect(avail.body.data.confirmed_count).toBe(3);
    expect(avail.body.data.status).toBe('Fully booked');

    // AC-19: DP < 1jt ditolak
    const lowDp = await api
      .post(`/api/bookings/${createdIds[0]}/payments`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        amount: 500000,
        payment_type: 'dp',
        proof_url: 'https://example.com/proof.jpg',
      });
    expect(lowDp.statusCode).toBe(400);
    expect(lowDp.body.code).toBe('MIN_DP_NOT_MET');

    // AC-20: DP > total_amount ditolak
    const overDp = await api
      .post(`/api/bookings/${createdIds[0]}/payments`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        amount: 99999999,
        payment_type: 'dp',
        proof_url: 'https://example.com/proof.jpg',
      });
    expect(overDp.statusCode).toBe(400);
    expect(overDp.body.code).toBe('PAYMENT_EXCEEDS_TOTAL');

    // Valid DP + Admin verification
    const validDp = await api
      .post(`/api/bookings/${createdIds[0]}/payments`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        amount: 1500000,
        payment_type: 'dp',
        proof_url: 'https://example.com/proof-valid.jpg',
      });
    expect(validDp.statusCode).toBe(201);

    const verifyRes = await api
      .patch(`/api/admin/payments/${validDp.body.data.id}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ verification_status: 'verified' });
    expect(verifyRes.statusCode).toBe(200);
    expect(verifyRes.body.data.booking_payment_summary.paid_amount).toBe(1500000);

    // AC-17: Harga katalog berubah -> histori booking tidak berubah
    const originalPrice = Number(prasmanan29kMenu.price_per_portion);
    await Menu.update({ price_per_portion: 31000 }, { where: { id: prasmanan29kMenu.id } });

    const bookingAfterPriceChange = await api
      .get(`/api/bookings/${createdIds[0]}`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(bookingAfterPriceChange.statusCode).toBe(200);
    expect(Number(bookingAfterPriceChange.body.data.items[0].unit_price_snapshot)).toBe(
      originalPrice
    );

    // Restore original menu price
    await Menu.update({ price_per_portion: originalPrice }, { where: { id: prasmanan29kMenu.id } });
  });

  test('AC-16: Dua approval bersamaan pada slot terakhir tidak menyebabkan overbooking', async () => {
    // Create 4 pending bookings on concurrentTestDate
    const ids = [];
    for (let i = 0; i < 4; i += 1) {
      const res = await api
        .post('/api/bookings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          event_type: 'non_wedding',
          event_date: concurrentTestDate,
          location: `Concurrent Venue ${i + 1}`,
          invitation_quantity: 100,
          budget: 15000000,
          configuration_type: 'custom',
          items: [{ menu_id: prasmanan29kMenu.id }],
        });
      expect(res.statusCode).toBe(201);
      ids.push(res.body.data.id);
    }

    // Confirm first 2 bookings
    await api
      .patch(`/api/admin/bookings/${ids[0]}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'confirmed' });
    await api
      .patch(`/api/admin/bookings/${ids[1]}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'confirmed' });

    // Fire 2 concurrent approvals for the 3rd and 4th bookings
    const [res3, res4] = await Promise.all([
      api
        .patch(`/api/admin/bookings/${ids[2]}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'confirmed' }),
      api
        .patch(`/api/admin/bookings/${ids[3]}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'confirmed' }),
    ]);

    const statuses = [res3.statusCode, res4.statusCode].sort();
    expect(statuses).toEqual([200, 409]);

    const avail = await api.get(`/api/bookings/availability?date=${concurrentTestDate}`);
    expect(avail.body.data.confirmed_count).toBe(3);
  });
});
