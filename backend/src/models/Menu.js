module.exports = (sequelize, DataTypes) => {
  const Menu = sequelize.define(
    'Menu',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      service_id: { type: DataTypes.INTEGER, allowNull: false },
      category_id: { type: DataTypes.INTEGER, allowNull: false },
      service_price_id: { type: DataTypes.INTEGER, allowNull: true },
      code: { type: DataTypes.STRING(30), allowNull: true, unique: true },
      name: { type: DataTypes.STRING(150), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      image_url: { type: DataTypes.TEXT('long'), allowNull: true },
      price_per_portion: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
      unit: { type: DataTypes.STRING(50), allowNull: true },
      min_order: { type: DataTypes.INTEGER, allowNull: true },
      is_recommended: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'menus' }
  );

  Menu.associate = (models) => {
    Menu.belongsTo(models.Service, { foreignKey: 'service_id', as: 'service' });
    Menu.belongsTo(models.MenuCategory, { foreignKey: 'category_id', as: 'category' });
    Menu.belongsTo(models.ServicePrice, { foreignKey: 'service_price_id', as: 'service_price' });
  };

  return Menu;
};
