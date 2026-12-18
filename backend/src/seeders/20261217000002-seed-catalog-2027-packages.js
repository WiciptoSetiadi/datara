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
    const cols = line.split(',');
    return Object.fromEntries(headers.map((h, i) => [h, cols[i] ?? '']));
  });
}

function optionalInt(value) {
  return value === '' || value === undefined ? null : Number(value);
}

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const packageRows = readCsv('1_paket_utama.csv');
    const componentRows = readCsv('2_isi_paket.csv');

    const [existingPackages] = await queryInterface.sequelize.query(
      'SELECT code FROM packages'
    );
    const packageCodes = new Set(existingPackages.map((p) => p.code));
    const newPackages = packageRows
      .filter((row) => !packageCodes.has(row.paket_id))
      .map((row) => ({
        code: row.paket_id,
        group_name: row.kelompok,
        name: row.nama_paket,
        price: Number(row.harga_rp),
        unit: row.satuan,
        min_order: Number(row.min_order),
        capacity: optionalInt(row.kapasitas),
        capacity_unit: row.kapasitas_satuan || null,
        is_active: true,
        created_at: now,
        updated_at: now,
      }));
    if (newPackages.length > 0) {
      await queryInterface.bulkInsert('packages', newPackages);
    }

    const [packages] = await queryInterface.sequelize.query('SELECT id, code FROM packages');
    const packageId = Object.fromEntries(packages.map((p) => [p.code, p.id]));

    const [menus] = await queryInterface.sequelize.query(
      'SELECT id, code FROM menus WHERE code IS NOT NULL'
    );
    const menuId = Object.fromEntries(menus.map((m) => [m.code, m.id]));

    const [categories] = await queryInterface.sequelize.query(
      'SELECT id, name FROM menu_categories'
    );
    const categoryId = Object.fromEntries(categories.map((c) => [c.name, c.id]));

    const [existingComponents] = await queryInterface.sequelize.query(
      `SELECT pc.id, p.code AS package_code, pc.sort_order
       FROM package_components pc
       JOIN packages p ON p.id = pc.package_id`
    );
    const existingKeys = new Set(
      existingComponents.map((c) => `${c.package_code}:${c.sort_order}`)
    );

    const newComponents = componentRows
      .filter((row) => !existingKeys.has(`${row.paket_id}:${row.urutan}`))
      .map((row) => ({
        package_id: packageId[row.paket_id],
        sort_order: Number(row.urutan),
        component_type: row.jenis_komponen,
        label: row.nama_komponen,
        selection_count: optionalInt(row.jumlah_pilihan),
        options_json:
          row.daftar_pilihan === ''
            ? null
            : JSON.stringify(row.daftar_pilihan.split(';').map((s) => s.trim())),
        joglo_price_rp: optionalInt(row.harga_joglo_rp),
        qty_pax: optionalInt(row.qty_pax),
        ref_package_id:
          row.jenis_komponen === 'PAKET' ? packageId[row.ref_id] || null : null,
        ref_menu_id:
          row.jenis_komponen === 'TETAP' && row.ref_id ? menuId[row.ref_id] || null : null,
        created_at: now,
        updated_at: now,
      }));
    if (newComponents.length > 0) {
      await queryInterface.bulkInsert('package_components', newComponents);
    }

    const [components] = await queryInterface.sequelize.query(
      `SELECT pc.id, p.code AS package_code, pc.sort_order
       FROM package_components pc
       JOIN packages p ON p.id = pc.package_id`
    );
    const componentIdByKey = new Map(
      components.map((c) => [`${c.package_code}:${c.sort_order}`, c.id])
    );

    const [existingPivots] = await queryInterface.sequelize.query(
      'SELECT package_component_id, menu_category_id FROM package_component_categories'
    );
    const pivotKeys = new Set(
      existingPivots.map((p) => `${p.package_component_id}:${p.menu_category_id}`)
    );

    const newPivots = [];
    componentRows
      .filter((row) => row.jenis_komponen === 'PILIH_MENU' && row.kategori_aneka !== '')
      .forEach((row) => {
        const componentId = componentIdByKey.get(`${row.paket_id}:${row.urutan}`);
        row.kategori_aneka.split(';').forEach((rawName) => {
          const catId = categoryId[rawName.trim()];
          if (!componentId || !catId) return;
          const key = `${componentId}:${catId}`;
          if (!pivotKeys.has(key)) {
            pivotKeys.add(key);
            newPivots.push({
              package_component_id: componentId,
              menu_category_id: catId,
            });
          }
        });
      });
    if (newPivots.length > 0) {
      await queryInterface.bulkInsert('package_component_categories', newPivots);
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('package_component_categories', null, {});
    await queryInterface.bulkDelete('package_components', null, {});
    await queryInterface.bulkDelete('packages', null, {});
  },
};
