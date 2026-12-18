module.exports = (sequelize, DataTypes) => {
  const PackageMenuOption = sequelize.define(
    'PackageMenuOption',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      code: { type: DataTypes.STRING(20), allowNull: false, unique: true },
      category_id: { type: DataTypes.INTEGER, allowNull: false },
      name: { type: DataTypes.STRING(150), allowNull: false },
      is_recommended: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'package_menu_options' }
  );

  PackageMenuOption.associate = (models) => {
    PackageMenuOption.belongsTo(models.MenuCategory, {
      foreignKey: 'category_id',
      as: 'category',
    });
  };

  return PackageMenuOption;
};
