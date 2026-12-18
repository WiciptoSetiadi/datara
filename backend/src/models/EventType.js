module.exports = (sequelize, DataTypes) => {
  const EventType = sequelize.define(
    'EventType',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      code: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(100), allowNull: false },
      guest_multiplier: { type: DataTypes.DECIMAL(4, 2), allowNull: false },
      min_invitations: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 100 },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'event_types' }
  );

  EventType.associate = (models) => {
    EventType.hasMany(models.Booking, { foreignKey: 'event_type_id', as: 'bookings' });
  };

  return EventType;
};
