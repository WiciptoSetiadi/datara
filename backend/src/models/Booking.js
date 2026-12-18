module.exports = (sequelize, DataTypes) => {
  const Booking = sequelize.define(
    'Booking',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      booking_code: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      user_id: { type: DataTypes.INTEGER, allowNull: false },
      event_type_id: { type: DataTypes.INTEGER, allowNull: false },
      event_type_code: { type: DataTypes.STRING(50), allowNull: false },
      event_date: { type: DataTypes.DATEONLY, allowNull: false },
      event_time: { type: DataTypes.STRING(30), allowNull: true },
      location: { type: DataTypes.TEXT, allowNull: false },
      invitation_quantity: { type: DataTypes.INTEGER, allowNull: false },
      estimated_attendees: { type: DataTypes.INTEGER, allowNull: false },
      budget: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      total_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      paid_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      remaining_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      configuration_type: {
        type: DataTypes.ENUM('recommendation', 'custom', 'bundle'),
        allowNull: false,
      },
      bundle_id: { type: DataTypes.INTEGER, allowNull: true },
      recommendation_rule_id: { type: DataTypes.INTEGER, allowNull: true },
      status: {
        type: DataTypes.ENUM('pending', 'confirmed', 'cancelled', 'completed'),
        allowNull: false,
        defaultValue: 'pending',
      },
      notes: { type: DataTypes.TEXT, allowNull: true },
      submitted_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      confirmed_at: { type: DataTypes.DATE, allowNull: true },
    },
    { tableName: 'bookings' }
  );

  Booking.associate = (models) => {
    Booking.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
    Booking.belongsTo(models.EventType, { foreignKey: 'event_type_id', as: 'event_type' });
    Booking.belongsTo(models.BundlePackage, { foreignKey: 'bundle_id', as: 'bundle' });
    Booking.belongsTo(models.RecommendationRule, {
      foreignKey: 'recommendation_rule_id',
      as: 'recommendation_rule',
    });
    Booking.hasMany(models.BookingItem, { foreignKey: 'booking_id', as: 'items' });
    Booking.hasMany(models.BookingPayment, { foreignKey: 'booking_id', as: 'payments' });
  };

  return Booking;
};
