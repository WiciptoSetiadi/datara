'use strict';

const bcrypt = require('bcryptjs');

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const adminPasswordHash = await bcrypt.hash('AdminReza123!', 10);
    const customerPasswordHash = await bcrypt.hash('Customer123!', 10);

    // 1. Users
    await queryInterface.bulkInsert('users', [
      {
        name: 'Admin Reza Catering',
        email: 'admin@rezacatering.com',
        password_hash: adminPasswordHash,
        phone: '081234567890',
        role: 'admin',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        name: 'Budi Santoso',
        email: 'customer@example.com',
        password_hash: customerPasswordHash,
        phone: '081298765432',
        role: 'customer',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);

    // 2. Event Types (PRD 3.1)
    await queryInterface.bulkInsert('event_types', [
      {
        code: 'wedding',
        name: 'Pernikahan',
        guest_multiplier: 1.60, // U * 2 * 0.8
        min_invitations: 100,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        code: 'non_wedding',
        name: 'Non-Pernikahan',
        guest_multiplier: 2.00, // U * 2
        min_invitations: 100,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);

    // 3. Services (PRD 3.2)
    await queryInterface.bulkInsert('services', [
      {
        code: 'prasmanan',
        name: 'Prasmanan',
        service_type: 'buffet',
        description: 'Layanan hidangan prasmanan utama dengan pilihan paket harga per porsi.',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        code: 'joglo',
        name: 'Joglo / Gubukan',
        service_type: 'joglo',
        description: 'Layanan gubukan / pondokan spesial dengan pilihan menu beragam.',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);

    const [services] = await queryInterface.sequelize.query(
      'SELECT id, code FROM services ORDER BY id ASC'
    );
    const prasmananId = services.find((s) => s.code === 'prasmanan').id;
    const jogloId = services.find((s) => s.code === 'joglo').id;

    // 4. Service Prices (PRD 3.2: Prasmanan 29k, 32k, 35k, 41k; Joglo 6k-18k)
    await queryInterface.bulkInsert('service_prices', [
      {
        service_id: prasmananId,
        price_per_portion: 29000,
        label: 'Prasmanan Ekonomis (Rp29.000)',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        service_id: prasmananId,
        price_per_portion: 32000,
        label: 'Prasmanan Standar (Rp32.000)',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        service_id: prasmananId,
        price_per_portion: 35000,
        label: 'Prasmanan Spesial (Rp35.000)',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        service_id: prasmananId,
        price_per_portion: 41000,
        label: 'Prasmanan VIP (Rp41.000)',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);

    const [prices] = await queryInterface.sequelize.query(
      'SELECT id, price_per_portion FROM service_prices WHERE service_id = :sid ORDER BY price_per_portion ASC',
      { replacements: { sid: prasmananId } }
    );
    const priceByVal = {};
    prices.forEach((p) => {
      priceByVal[Number(p.price_per_portion)] = p.id;
    });

    // 5. Menu Categories
    await queryInterface.bulkInsert('menu_categories', [
      {
        service_id: prasmananId,
        name: 'Paket Prasmanan',
        slug: 'paket-prasmanan',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        service_id: jogloId,
        name: 'Gubukan Nusantara',
        slug: 'gubukan-nusantara',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        service_id: jogloId,
        name: 'Gubukan Dessert & Minuman',
        slug: 'gubukan-dessert-minuman',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);

    const [categories] = await queryInterface.sequelize.query(
      'SELECT id, slug FROM menu_categories'
    );
    const catPrasmananId = categories.find((c) => c.slug === 'paket-prasmanan').id;
    const catJogloMainId = categories.find((c) => c.slug === 'gubukan-nusantara').id;
    const catJogloDessertId = categories.find((c) => c.slug === 'gubukan-dessert-minuman').id;

    // 6. Menus
    await queryInterface.bulkInsert('menus', [
      // Prasmanan menus (4 tiers)
      {
        service_id: prasmananId,
        category_id: catPrasmananId,
        service_price_id: priceByVal[29000],
        name: 'Prasmanan Melati',
        description: 'Nasi putih, sup kimlo, ayam goreng mentega, sambal goreng ati, kerupuk, air mineral, buah potong.',
        price_per_portion: 29000,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        service_id: prasmananId,
        category_id: catPrasmananId,
        service_price_id: priceByVal[32000],
        name: 'Prasmanan Mawar',
        description: 'Nasi putih, nasi goreng, sup manten, rendang daging, kakap asam manis, capcay, kerupuk, buah & puding.',
        price_per_portion: 32000,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        service_id: prasmananId,
        category_id: catPrasmananId,
        service_price_id: priceByVal[35000],
        name: 'Prasmanan Anggrek',
        description: 'Nasi putih, nasi briyani, sup asparagus, daging lada hitam, ayam kodok, udang tempura, salad, puding & buah.',
        price_per_portion: 35000,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        service_id: prasmananId,
        category_id: catPrasmananId,
        service_price_id: priceByVal[41000],
        name: 'Prasmanan Kenanga VIP',
        description: 'Nasi putih, nasi kebuli, zuppa soup, beef teriyaki, salmon panggang, galantine, aneka salad, dessert table.',
        price_per_portion: 41000,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      // Joglo menus (range Rp6.000 - Rp18.000)
      {
        service_id: jogloId,
        category_id: catJogloDessertId,
        service_price_id: null,
        name: 'Es Dawet Ayu',
        description: 'Es dawet gula jawa santan segar per porsi.',
        price_per_portion: 6000,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        service_id: jogloId,
        category_id: catJogloMainId,
        service_price_id: null,
        name: 'Bakso Malang Komplit',
        description: 'Bakso urat, bakso halus, tahu, siomay, mie kuning, kuah kaldu sapi.',
        price_per_portion: 10000,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        service_id: jogloId,
        category_id: catJogloMainId,
        service_price_id: null,
        name: 'Soto Kudus',
        description: 'Soto ayam kampung kuah bening dengan tauge dan bawang goreng.',
        price_per_portion: 12000,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        service_id: jogloId,
        category_id: catJogloMainId,
        service_price_id: null,
        name: 'Sate Ayam Madura & Lontong',
        description: 'Sate ayam bumbu kacang khas Madura dengan lontong.',
        price_per_portion: 15000,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        service_id: jogloId,
        category_id: catJogloMainId,
        service_price_id: null,
        name: 'Zuppa Soup & Kambing Guling Mini',
        description: 'Hidangan gubukan premium pilihan untuk acara spesial.',
        price_per_portion: 18000,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);

    // 7. Bundle Packages (PRD 3.4: 15jt/200, 20jt/300, 40jt/600, fixed non-customizable)
    await queryInterface.bulkInsert('bundle_packages', [
      {
        code: 'bundling_1',
        name: 'Bundling 1',
        description: 'Paket bundling lengkap untuk kapasitas maksimal 200 undangan.',
        price: 15000000,
        capacity_invitations: 200,
        is_customizable: false,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        code: 'bundling_2',
        name: 'Bundling 2',
        description: 'Paket bundling lengkap untuk kapasitas maksimal 300 undangan.',
        price: 20000000,
        capacity_invitations: 300,
        is_customizable: false,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        code: 'bundling_3',
        name: 'Bundling 3',
        description: 'Paket bundling lengkap untuk kapasitas maksimal 600 undangan.',
        price: 40000000,
        capacity_invitations: 600,
        is_customizable: false,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);

    // 8. Recommendation Rules (PRD 3.3)
    await queryInterface.bulkInsert('recommendation_rules', [
      {
        code: 'standar',
        name: 'Standar',
        description: 'Konfigurasi Standar: 1 Prasmanan + 2 Joglo.',
        components_json: JSON.stringify([
          { service_code: 'prasmanan', service_type: 'buffet', slots: 1 },
          { service_code: 'joglo', service_type: 'joglo', slots: 2 },
        ]),
        allow_e1_e2_together: true,
        priority: 1,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        code: 'hemat',
        name: 'Hemat',
        description: 'Konfigurasi Hemat: 1 Prasmanan + 1 Joglo.',
        components_json: JSON.stringify([
          { service_code: 'prasmanan', service_type: 'buffet', slots: 1 },
          { service_code: 'joglo', service_type: 'joglo', slots: 1 },
        ]),
        allow_e1_e2_together: true,
        priority: 2,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        code: 'joglo_only',
        name: 'Joglo Only',
        description: 'Konfigurasi Joglo Only: 3 Joglo.',
        components_json: JSON.stringify([
          { service_code: 'joglo', service_type: 'joglo', slots: 3 },
        ]),
        allow_e1_e2_together: true,
        priority: 3,
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('recommendation_rules', null, {});
    await queryInterface.bulkDelete('bundle_items', null, {});
    await queryInterface.bulkDelete('bundle_packages', null, {});
    await queryInterface.bulkDelete('menus', null, {});
    await queryInterface.bulkDelete('menu_categories', null, {});
    await queryInterface.bulkDelete('service_prices', null, {});
    await queryInterface.bulkDelete('services', null, {});
    await queryInterface.bulkDelete('event_types', null, {});
    await queryInterface.bulkDelete('users', null, {});
  },
};
