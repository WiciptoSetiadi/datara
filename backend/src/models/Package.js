module.exports = (sequelize, DataTypes) => {
  const Package = sequelize.define(
    'Package',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      code: { type: DataTypes.STRING(10), allowNull: false, unique: true },
      group_name: { type: DataTypes.STRING(100), allowNull: false },
      name: { type: DataTypes.STRING(150), allowNull: false },
      price: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      unit: { type: DataTypes.STRING(50), allowNull: false },
      min_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
      capacity: { type: DataTypes.INTEGER, allowNull: true },
      capacity_unit: { type: DataTypes.STRING(50), allowNull: true },
      description: { type: DataTypes.TEXT, allowNull: true },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'packages' }
  );

  Package.associate = (models) => {
    Package.hasMany(models.PackageComponent, {
      foreignKey: 'package_id',
      as: 'components',
      order: [['sort_order', 'ASC']],
    });
  };

  return Package;
};
