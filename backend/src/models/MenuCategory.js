module.exports = (sequelize, DataTypes) => {
  const MenuCategory = sequelize.define(
    'MenuCategory',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      service_id: { type: DataTypes.INTEGER, allowNull: false },
      name: { type: DataTypes.STRING(100), allowNull: false },
      slug: { type: DataTypes.STRING(100), allowNull: false, unique: true },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'menu_categories' }
  );

  MenuCategory.associate = (models) => {
    MenuCategory.belongsTo(models.Service, { foreignKey: 'service_id', as: 'service' });
    MenuCategory.hasMany(models.Menu, { foreignKey: 'category_id', as: 'menus' });
    MenuCategory.hasMany(models.PackageMenuOption, {
      foreignKey: 'category_id',
      as: 'options',
    });
    MenuCategory.belongsToMany(models.PackageComponent, {
      through: 'package_component_categories',
      foreignKey: 'menu_category_id',
      otherKey: 'package_component_id',
      timestamps: false,
      as: 'components',
    });
  };

  return MenuCategory;
};
