module.exports = (sequelize, DataTypes) => {
  const BundlePackage = sequelize.define(
    'BundlePackage',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      code: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(120), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      price: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      capacity_invitations: { type: DataTypes.INTEGER, allowNull: false },
      is_customizable: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'bundle_packages' }
  );

  BundlePackage.associate = (models) => {
    BundlePackage.hasMany(models.BundleItem, { foreignKey: 'bundle_id', as: 'items' });
  };

  return BundlePackage;
};
