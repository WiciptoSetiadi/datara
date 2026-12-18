module.exports = (sequelize, DataTypes) => {
  const PackageComponent = sequelize.define(
    'PackageComponent',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      package_id: { type: DataTypes.INTEGER, allowNull: false },
      sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
      component_type: {
        type: DataTypes.ENUM('PILIH_MENU', 'PILIH_DARI_DAFTAR', 'PILIH_JOGLO', 'PAKET', 'TETAP'),
        allowNull: false,
      },
      label: { type: DataTypes.STRING(150), allowNull: false },
      selection_count: { type: DataTypes.INTEGER, allowNull: true, defaultValue: 1 },
      options_json: { type: DataTypes.JSON, allowNull: true },
      joglo_price_rp: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
      qty_pax: { type: DataTypes.INTEGER, allowNull: true },
      ref_package_id: { type: DataTypes.INTEGER, allowNull: true },
      ref_menu_id: { type: DataTypes.INTEGER, allowNull: true },
    },
    { tableName: 'package_components' }
  );

  PackageComponent.associate = (models) => {
    PackageComponent.belongsTo(models.Package, { foreignKey: 'package_id', as: 'package' });
    PackageComponent.belongsTo(models.Package, {
      foreignKey: 'ref_package_id',
      as: 'ref_package',
    });
    PackageComponent.belongsTo(models.Menu, { foreignKey: 'ref_menu_id', as: 'ref_menu' });
    PackageComponent.belongsToMany(models.MenuCategory, {
      through: 'package_component_categories',
      foreignKey: 'package_component_id',
      otherKey: 'menu_category_id',
      timestamps: false,
      as: 'categories',
    });
  };

  return PackageComponent;
};
