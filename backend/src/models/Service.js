module.exports = (sequelize, DataTypes) => {
  const Service = sequelize.define(
    'Service',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      code: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(120), allowNull: false },
      service_type: { type: DataTypes.ENUM('buffet', 'joglo', 'snack_box'), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'services' }
  );

  Service.associate = (models) => {
    Service.hasMany(models.ServicePrice, { foreignKey: 'service_id', as: 'prices' });
    Service.hasMany(models.MenuCategory, { foreignKey: 'service_id', as: 'categories' });
    Service.hasMany(models.Menu, { foreignKey: 'service_id', as: 'menus' });
  };

  return Service;
};
