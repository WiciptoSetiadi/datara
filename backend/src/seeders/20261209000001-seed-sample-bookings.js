'use strict';

/**
 * Sample bookings so the public tracking endpoint
 * (GET /api/bookings/track) can be tried immediately after seeding.
 *
 * Demo customer: customer@example.com / Customer123! (phone 081298765432)
 * Demo codes:
 *   - RC-20261209-DEMO01  -> confirmed + verified DP
 *   - RC-20261209-DEMO02  -> pending + pending payment
 *   - RC-20261209-DEMO03  -> completed bundle + verified full payment
 */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const demoPrefix = 'RC-20261209-DEMO';

    // Make the seeder safe to re-run manually.
    const [existing] = await queryInterface.sequelize.query(
      `SELECT id FROM bookings WHERE booking_code LIKE '${demoPrefix}%'`
    );
    if (existing.length > 0) {
      const ids = existing.map((row) => row.id);
      await queryInterface.bulkDelete('booking_payments', { booking_id: ids });
      await queryInterface.bulkDelete('booking_items', { booking_id: ids });
      await queryInterface.bulkDelete('bookings', { id: ids });
    }

    const [users] = await queryInterface.sequelize.query(
      "SELECT id, email FROM users WHERE email IN ('customer@example.com', 'admin@rezacatering.com')"
    );
    const customer = users.find((u) => u.email === 'customer@example.com');
    const admin = users.find((u) => u.email === 'admin@rezacatering.com');
    if (!customer) {
      return;
    }

    const [eventTypes] = await queryInterface.sequelize.query(
      'SELECT id, code FROM event_types'
    );
    const wedding = eventTypes.find((e) => e.code === 'wedding');
    const nonWedding = eventTypes.find((e) => e.code === 'non_wedding');

    const [menus] = await queryInterface.sequelize.query(
      `SELECT m.id, m.name, m.price_per_portion, m.service_id, s.name AS service_name, s.service_type
       FROM menus m
       JOIN services s ON s.id = m.service_id`
    );
    const menuByName = new Map(menus.map((m) => [m.name, m]));

    const [bundles] = await queryInterface.sequelize.query(
      "SELECT id, name, price FROM bundle_packages WHERE code = 'bundling_2'"
    );
    const bundle = bundles[0];

    const prasmananMelati = menuByName.get('Prasmanan Melati');
    const sateAyam = menuByName.get('Sate Ayam Madura & Lontong');
    const esDawet = menuByName.get('Es Dawet Ayu');
    const prasmananMawar = menuByName.get('Prasmanan Mawar');
    const sotoKudus = menuByName.get('Soto Kudus');

    await queryInterface.bulkInsert('bookings', [
      {
        booking_code: `${demoPrefix}01`,
        user_id: customer.id,
        event_type_id: wedding.id,
        event_type_code: wedding.code,
        event_date: '2027-05-17',
        event_time: '11:00 WIB',
        location: 'Gedung Graha Saba, Yogyakarta',
        invitation_quantity: 150,
        estimated_attendees: 240,
        budget: 15000000,
        total_amount: 12000000,
        paid_amount: 3000000,
        remaining_amount: 9000000,
        configuration_type: 'custom',
        bundle_id: null,
        recommendation_rule_id: null,
        status: 'confirmed',
        notes: 'Contoh pesanan terkonfirmasi untuk uji tracking publik.',
        submitted_at: now,
        confirmed_at: now,
        created_at: now,
        updated_at: now,
      },
      {
        booking_code: `${demoPrefix}02`,
        user_id: customer.id,
        event_type_id: nonWedding.id,
        event_type_code: nonWedding.code,
        event_date: '2027-07-25',
        event_time: '10:00 WIB',
        location: 'Aula Kelurahan Condongcatur, Sleman',
        invitation_quantity: 120,
        estimated_attendees: 240,
        budget: 12000000,
        total_amount: 10560000,
        paid_amount: 0,
        remaining_amount: 10560000,
        configuration_type: 'custom',
        bundle_id: null,
        recommendation_rule_id: null,
        status: 'pending',
        notes: 'Contoh pesanan yang masih menunggu konfirmasi admin.',
        submitted_at: now,
        confirmed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        booking_code: `${demoPrefix}03`,
        user_id: customer.id,
        event_type_id: wedding.id,
        event_type_code: wedding.code,
        event_date: '2026-11-15',
        event_time: '12:00 WIB',
        location: 'Pendopo Agung Royal Ambarrukmo, Yogyakarta',
        invitation_quantity: 250,
        estimated_attendees: 400,
        budget: 25000000,
        total_amount: Number(bundle.price),
        paid_amount: Number(bundle.price),
        remaining_amount: 0,
        configuration_type: 'bundle',
        bundle_id: bundle.id,
        recommendation_rule_id: null,
        status: 'completed',
        notes: 'Contoh pesanan selesai dengan paket bundling.',
        submitted_at: now,
        confirmed_at: now,
        created_at: now,
        updated_at: now,
      },
    ]);

    const [bookingRows] = await queryInterface.sequelize.query(
      `SELECT id, booking_code FROM bookings WHERE booking_code LIKE '${demoPrefix}%'`
    );
    const bookingIdByCode = new Map(bookingRows.map((b) => [b.booking_code, b.id]));

    await queryInterface.bulkInsert('booking_items', [
      // DEMO01: Prasmanan + 2 Joglo, 240 estimated attendees
      {
        booking_id: bookingIdByCode.get(`${demoPrefix}01`),
        service_id: prasmananMelati.service_id,
        menu_id: prasmananMelati.id,
        bundle_id: null,
        service_name_snapshot: prasmananMelati.service_name,
        menu_name_snapshot: prasmananMelati.name,
        unit_price_snapshot: Number(prasmananMelati.price_per_portion),
        portions: 240,
        subtotal: 6960000,
        configuration_type: 'buffet',
        slot_index: 1,
        created_at: now,
        updated_at: now,
      },
      {
        booking_id: bookingIdByCode.get(`${demoPrefix}01`),
        service_id: sateAyam.service_id,
        menu_id: sateAyam.id,
        bundle_id: null,
        service_name_snapshot: sateAyam.service_name,
        menu_name_snapshot: sateAyam.name,
        unit_price_snapshot: Number(sateAyam.price_per_portion),
        portions: 240,
        subtotal: 3600000,
        configuration_type: 'joglo',
        slot_index: 2,
        created_at: now,
        updated_at: now,
      },
      {
        booking_id: bookingIdByCode.get(`${demoPrefix}01`),
        service_id: esDawet.service_id,
        menu_id: esDawet.id,
        bundle_id: null,
        service_name_snapshot: esDawet.service_name,
        menu_name_snapshot: esDawet.name,
        unit_price_snapshot: Number(esDawet.price_per_portion),
        portions: 240,
        subtotal: 1440000,
        configuration_type: 'joglo',
        slot_index: 3,
        created_at: now,
        updated_at: now,
      },
      // DEMO02: Prasmanan + 1 Joglo, 240 estimated attendees
      {
        booking_id: bookingIdByCode.get(`${demoPrefix}02`),
        service_id: prasmananMawar.service_id,
        menu_id: prasmananMawar.id,
        bundle_id: null,
        service_name_snapshot: prasmananMawar.service_name,
        menu_name_snapshot: prasmananMawar.name,
        unit_price_snapshot: Number(prasmananMawar.price_per_portion),
        portions: 240,
        subtotal: 7680000,
        configuration_type: 'buffet',
        slot_index: 1,
        created_at: now,
        updated_at: now,
      },
      {
        booking_id: bookingIdByCode.get(`${demoPrefix}02`),
        service_id: sotoKudus.service_id,
        menu_id: sotoKudus.id,
        bundle_id: null,
        service_name_snapshot: sotoKudus.service_name,
        menu_name_snapshot: sotoKudus.name,
        unit_price_snapshot: Number(sotoKudus.price_per_portion),
        portions: 240,
        subtotal: 2880000,
        configuration_type: 'joglo',
        slot_index: 2,
        created_at: now,
        updated_at: now,
      },
      // DEMO03: fixed bundle package
      {
        booking_id: bookingIdByCode.get(`${demoPrefix}03`),
        service_id: null,
        menu_id: null,
        bundle_id: bundle.id,
        service_name_snapshot: 'Paket Bundling',
        menu_name_snapshot: bundle.name,
        unit_price_snapshot: Number(bundle.price),
        portions: 1,
        subtotal: Number(bundle.price),
        configuration_type: 'bundle',
        slot_index: 1,
        created_at: now,
        updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert('booking_payments', [
      {
        booking_id: bookingIdByCode.get(`${demoPrefix}01`),
        amount: 3000000,
        payment_type: 'dp',
        proof_url: 'https://example.com/proof/demo01-dp.jpg',
        payment_date: now,
        verification_status: 'verified',
        verified_by: admin ? admin.id : null,
        verified_at: now,
        rejection_reason: null,
        created_at: now,
        updated_at: now,
      },
      {
        booking_id: bookingIdByCode.get(`${demoPrefix}02`),
        amount: 1500000,
        payment_type: 'dp',
        proof_url: 'https://example.com/proof/demo02-dp.jpg',
        payment_date: now,
        verification_status: 'pending',
        verified_by: null,
        verified_at: null,
        rejection_reason: null,
        created_at: now,
        updated_at: now,
      },
      {
        booking_id: bookingIdByCode.get(`${demoPrefix}03`),
        amount: Number(bundle.price),
        payment_type: 'full',
        proof_url: 'https://example.com/proof/demo03-full.jpg',
        payment_date: now,
        verification_status: 'verified',
        verified_by: admin ? admin.id : null,
        verified_at: now,
        rejection_reason: null,
        created_at: now,
        updated_at: now,
      },
    ]);
  },

  async down(queryInterface) {
    const [rows] = await queryInterface.sequelize.query(
      "SELECT id FROM bookings WHERE booking_code LIKE 'RC-20261209-DEMO%'"
    );
    const ids = rows.map((row) => row.id);
    if (ids.length === 0) {
      return;
    }
    await queryInterface.bulkDelete('booking_payments', { booking_id: ids });
    await queryInterface.bulkDelete('booking_items', { booking_id: ids });
    await queryInterface.bulkDelete('bookings', { id: ids });
  },
};
