module.exports = (sequelize, DataTypes) => {
  const BookingItem = sequelize.define(
    'BookingItem',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      booking_id: { type: DataTypes.INTEGER, allowNull: false },
      service_id: { type: DataTypes.INTEGER, allowNull: true },
      menu_id: { type: DataTypes.INTEGER, allowNull: true },
      bundle_id: { type: DataTypes.INTEGER, allowNull: true },
      service_name_snapshot: { type: DataTypes.STRING(150), allowNull: false },
      menu_name_snapshot: { type: DataTypes.STRING(150), allowNull: false },
      unit_price_snapshot: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      portions: { type: DataTypes.INTEGER, allowNull: false },
      subtotal: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      configuration_type: {
        type: DataTypes.ENUM('buffet', 'joglo', 'bundle'),
        allowNull: false,
      },
      slot_index: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    },
    { tableName: 'booking_items' }
  );

  BookingItem.associate = (models) => {
    BookingItem.belongsTo(models.Booking, { foreignKey: 'booking_id', as: 'booking' });
    BookingItem.belongsTo(models.Service, { foreignKey: 'service_id', as: 'service' });
    BookingItem.belongsTo(models.Menu, { foreignKey: 'menu_id', as: 'menu' });
    BookingItem.belongsTo(models.BundlePackage, { foreignKey: 'bundle_id', as: 'bundle' });
  };

  return BookingItem;
};
