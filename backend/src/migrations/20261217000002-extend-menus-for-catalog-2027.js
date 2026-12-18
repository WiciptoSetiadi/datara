'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('menus', 'code', {
      type: Sequelize.STRING(30),
      allowNull: true,
    });
    await queryInterface.addColumn('menus', 'unit', {
      type: Sequelize.STRING(50),
      allowNull: true,
    });
    await queryInterface.addColumn('menus', 'min_order', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    await queryInterface.addColumn('menus', 'is_recommended', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
    await queryInterface.addIndex('menus', ['code'], {
      unique: true,
      name: 'menus_code_unique',
    });
    // Menu pilihan paket tidak punya harga per porsi sendiri.
    await queryInterface.changeColumn('menus', 'price_per_portion', {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex('menus', 'menus_code_unique');
    await queryInterface.removeColumn('menus', 'is_recommended');
    await queryInterface.removeColumn('menus', 'min_order');
    await queryInterface.removeColumn('menus', 'unit');
    await queryInterface.removeColumn('menus', 'code');
    await queryInterface.changeColumn('menus', 'price_per_portion', {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: false,
    });
  },
};
