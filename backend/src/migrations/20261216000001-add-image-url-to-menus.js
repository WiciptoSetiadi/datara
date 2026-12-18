'use strict';

// Migration lama create-menus sudah berisi image_url, jadi kolom hanya ditambahkan
// bila database yang sudah terlanjur migrate belum memilikinya.
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('menus');
    if (!table.image_url) {
      await queryInterface.addColumn('menus', 'image_url', {
        type: Sequelize.TEXT('long'),
        allowNull: true,
      });
    }
  },

  async down(queryInterface) {
    const table = await queryInterface.describeTable('menus');
    if (table.image_url) {
      await queryInterface.removeColumn('menus', 'image_url');
    }
  },
};
