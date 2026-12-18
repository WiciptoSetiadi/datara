'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('booking_items', {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      booking_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'bookings', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      service_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'services', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      menu_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'menus', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      bundle_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'bundle_packages', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      service_name_snapshot: { type: Sequelize.STRING(150), allowNull: false },
      menu_name_snapshot: { type: Sequelize.STRING(150), allowNull: false },
      unit_price_snapshot: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      portions: { type: Sequelize.INTEGER, allowNull: false },
      subtotal: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      configuration_type: {
        type: Sequelize.ENUM('buffet', 'joglo', 'bundle'),
        allowNull: false,
      },
      slot_index: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('booking_items');
  },
};
