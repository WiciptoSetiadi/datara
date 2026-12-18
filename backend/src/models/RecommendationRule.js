module.exports = (sequelize, DataTypes) => {
  const RecommendationRule = sequelize.define(
    'RecommendationRule',
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      code: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(120), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      components_json: { type: DataTypes.JSON, allowNull: false },
      allow_e1_e2_together: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      priority: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    { tableName: 'recommendation_rules' }
  );

  return RecommendationRule;
};
