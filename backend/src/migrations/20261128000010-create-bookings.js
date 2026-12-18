'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('bookings', {
      id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true },
      booking_code: { type: Sequelize.STRING(40), allowNull: false, unique: true },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      event_type_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'event_types', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      event_type_code: { type: Sequelize.STRING(50), allowNull: false },
      event_date: { type: Sequelize.DATEONLY, allowNull: false },
      event_time: { type: Sequelize.STRING(30), allowNull: true },
      location: { type: Sequelize.TEXT, allowNull: false },
      invitation_quantity: { type: Sequelize.INTEGER, allowNull: false },
      estimated_attendees: { type: Sequelize.INTEGER, allowNull: false },
      budget: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      total_amount: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      paid_amount: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      remaining_amount: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      configuration_type: {
        type: Sequelize.ENUM('recommendation', 'custom', 'bundle'),
        allowNull: false,
      },
      bundle_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'bundle_packages', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      recommendation_rule_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'recommendation_rules', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      status: {
        type: Sequelize.ENUM('pending', 'confirmed', 'cancelled', 'completed'),
        allowNull: false,
        defaultValue: 'pending',
      },
      notes: { type: Sequelize.TEXT, allowNull: true },
      submitted_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      confirmed_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP') },
    });

    await queryInterface.addIndex('bookings', ['event_date', 'status'], {
      name: 'idx_bookings_event_date_status',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('bookings');
  },
};
