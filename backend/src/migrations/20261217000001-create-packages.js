'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('packages', {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      code: { type: Sequelize.STRING(10), allowNull: false, unique: true },
      group_name: { type: Sequelize.STRING(100), allowNull: false },
      name: { type: Sequelize.STRING(150), allowNull: false },
      price: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      unit: { type: Sequelize.STRING(50), allowNull: false },
      min_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
      capacity: { type: Sequelize.INTEGER, allowNull: true },
      capacity_unit: { type: Sequelize.STRING(50), allowNull: true },
      description: { type: Sequelize.TEXT, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('packages', ['group_name'], {
      name: 'idx_packages_group_name',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('packages');
  },
};
