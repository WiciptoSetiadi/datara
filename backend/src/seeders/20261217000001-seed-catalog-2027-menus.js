'use strict';

const fs = require('fs');
const path = require('path');

// shortcut: seeder membaca CSV dari folder data-science repo, salin data ke backend jika backend dideploy terpisah.
const CATALOG_DIR = path.resolve(__dirname, '../../../data-science/katalog_menu/2027');

function readCsv(filename) {
  const raw = fs.readFileSync(path.join(CATALOG_DIR, filename), 'utf8').replace(/^\uFEFF/, '');
  const lines = raw.trim().split(/\r?\n/);
  const headers = lines[0].split(',');
  return lines.slice(1).map((line) => {
    // Cukup untuk CSV katalog ini (tidak ada koma di dalam nilai).
    const cols = line.split(',');
    return Object.fromEntries(headers.map((h, i) => [h, cols[i] ?? '']));
  });
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const [services] = await queryInterface.sequelize.query(
      'SELECT id, code FROM services'
    );
    const serviceId = Object.fromEntries(services.map((s) => [s.code, s.id]));

    if (!serviceId.snack_box) {
      await queryInterface.bulkInsert('services', [
        {
          code: 'snack_box',
          name: 'Snack Box',
          service_type: 'snack_box',
          description: 'Kue dan snack box yang dapat dipesan satuan.',
          is_active: true,
          created_at: now,
          updated_at: now,
        },
      ]);
      const [[snackService]] = await queryInterface.sequelize.query(
        "SELECT id FROM services WHERE code = 'snack_box'"
      );
      serviceId.snack_box = snackService.id;
    }

    const [existingCategories] = await queryInterface.sequelize.query(
      'SELECT id, name, slug FROM menu_categories'
    );
    const categoryByName = new Map(existingCategories.map((c) => [c.name, c]));

    const menuOptions = readCsv('3_menu_pilihan.csv');
    const optionCategories = [...new Set(menuOptions.map((r) => r.kategori_aneka))];
    const newCategories = optionCategories
      .filter((name) => !categoryByName.has(name))
      .map((name) => ({
        service_id: serviceId.prasmanan,
        name,
        slug: slugify(name),
        is_active: true,
        created_at: now,
        updated_at: now,
      }));

    const snackCategoryName = 'Snack Box';
    if (!categoryByName.has(snackCategoryName)) {
      newCategories.push({
        service_id: serviceId.snack_box,
        name: snackCategoryName,
        slug: slugify(snackCategoryName),
        is_active: true,
        created_at: now,
        updated_at: now,
      });
    }
    if (newCategories.length > 0) {
      await queryInterface.bulkInsert('menu_categories', newCategories);
    }

    const [categories] = await queryInterface.sequelize.query(
      'SELECT id, name, slug FROM menu_categories'
    );
    const categoryIdByName = new Map(categories.map((c) => [c.name, c.id]));
    const categoryIdBySlug = new Map(categories.map((c) => [c.slug, c.id]));

    const [existingOptions] = await queryInterface.sequelize.query(
      'SELECT code FROM package_menu_options'
    );
    const optionCodes = new Set(existingOptions.map((o) => o.code));
    const newOptions = menuOptions
      .filter((row) => !optionCodes.has(row.menu_id))
      .map((row) => ({
        code: row.menu_id,
        category_id: categoryIdByName.get(row.kategori_aneka),
        name: row.nama_menu,
        is_recommended: row.rekomendasi === 'Ya',
        is_active: true,
        created_at: now,
        updated_at: now,
      }));
    if (newOptions.length > 0) {
      await queryInterface.bulkInsert('package_menu_options', newOptions);
    }

    const [existingMenus] = await queryInterface.sequelize.query(
      'SELECT code FROM menus WHERE code IS NOT NULL'
    );
    const menuCodes = new Set(existingMenus.map((m) => m.code));
    const jogloCategoryId = categoryIdBySlug.get('gubukan-nusantara');
    const jogloDessertCategoryId = categoryIdBySlug.get('gubukan-dessert-minuman');

    const newMenus = [
      ...readCsv('4_menu_joglo.csv')
        .filter((row) => !menuCodes.has(row.menu_id))
        .map((row) => ({
          service_id: serviceId.joglo,
          category_id:
            row.nama_menu === 'Ice Cone/Es Puter' ? jogloDessertCategoryId : jogloCategoryId,
          code: row.menu_id,
          name: row.nama_menu,
          price_per_portion: Number(row.harga_rp),
          unit: row.satuan,
          min_order: Number(row.min_order),
          is_recommended: false,
          is_active: true,
          created_at: now,
          updated_at: now,
        })),
      ...readCsv('5_snack_box.csv')
        .filter((row) => !menuCodes.has(row.snack_id))
        .map((row) => ({
          service_id: serviceId.snack_box,
          category_id: categoryIdByName.get(snackCategoryName),
          code: row.snack_id,
          name: row.nama_kue,
          price_per_portion: Number(row.harga_rp),
          unit: row.satuan,
          min_order: Number(row.min_order),
          is_recommended: false,
          is_active: true,
          created_at: now,
          updated_at: now,
        })),
    ];
    if (newMenus.length > 0) {
      await queryInterface.bulkInsert('menus', newMenus);
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('package_menu_options', null, {});
    await queryInterface.sequelize.query('DELETE FROM menus WHERE code IS NOT NULL');
    await queryInterface.sequelize.query(
      "DELETE FROM menu_categories WHERE slug LIKE 'aneka-%' OR slug = 'snack-box'"
    );
    await queryInterface.bulkDelete('services', { code: 'snack_box' }, {});
  },
};
