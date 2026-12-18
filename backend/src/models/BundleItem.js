module.exports = (sequelize, DataTypes) => {
  const BundleItem = sequelize.define(
    'BundleItem',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      bundle_id: { type: DataTypes.INTEGER, allowNull: false },
      service_id: { type: DataTypes.INTEGER, allowNull: true },
      menu_id: { type: DataTypes.INTEGER, allowNull: true },
      item_name: { type: DataTypes.STRING(150), allowNull: false },
      quantity_info: { type: DataTypes.STRING(100), allowNull: true },
      notes: { type: DataTypes.TEXT, allowNull: true },
    },
    { tableName: 'bundle_items' }
  );

  BundleItem.associate = (models) => {
    BundleItem.belongsTo(models.BundlePackage, { foreignKey: 'bundle_id', as: 'bundle' });
    BundleItem.belongsTo(models.Service, { foreignKey: 'service_id', as: 'service' });
    BundleItem.belongsTo(models.Menu, { foreignKey: 'menu_id', as: 'menu' });
  };

  return BundleItem;
};
