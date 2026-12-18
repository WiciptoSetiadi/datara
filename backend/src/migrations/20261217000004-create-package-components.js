'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('package_components', {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      package_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'packages', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      component_type: {
        type: Sequelize.ENUM(
          'PILIH_MENU',
          'PILIH_DARI_DAFTAR',
          'PILIH_JOGLO',
          'PAKET',
          'TETAP'
        ),
        allowNull: false,
      },
      label: { type: Sequelize.STRING(150), allowNull: false },
      selection_count: { type: Sequelize.INTEGER, allowNull: true, defaultValue: 1 },
      options_json: { type: Sequelize.JSON, allowNull: true },
      joglo_price_rp: { type: Sequelize.DECIMAL(12, 2), allowNull: true },
      qty_pax: { type: Sequelize.INTEGER, allowNull: true },
      ref_package_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'packages', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      ref_menu_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'menus', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('package_components', ['package_id', 'sort_order'], {
      unique: true,
      name: 'uq_package_components_package_sort',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('package_components');
  },
};
