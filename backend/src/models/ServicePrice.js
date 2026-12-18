module.exports = (sequelize, DataTypes) => {
  const ServicePrice = sequelize.define(
    'ServicePrice',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      service_id: { type: DataTypes.INTEGER, allowNull: false },
      price_per_portion: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      label: { type: DataTypes.STRING(100), allowNull: true },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'service_prices' }
  );

  ServicePrice.associate = (models) => {
    ServicePrice.belongsTo(models.Service, { foreignKey: 'service_id', as: 'service' });
    ServicePrice.hasMany(models.Menu, { foreignKey: 'service_price_id', as: 'menus' });
  };

  return ServicePrice;
};
