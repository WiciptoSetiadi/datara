'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('services', 'service_type', {
      type: Sequelize.ENUM('buffet', 'joglo', 'snack_box'),
      allowNull: false,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('services', 'service_type', {
      type: Sequelize.ENUM('buffet', 'joglo'),
      allowNull: false,
    });
  },
};
