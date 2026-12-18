const { Sequelize } = require('sequelize');
const config = require('../config/database');

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];

const sequelize = new Sequelize(
  dbConfig.database,
  dbConfig.username,
  dbConfig.password,
  dbConfig
);

const db = {
  sequelize,
  Sequelize,
  User: require('./User')(sequelize, Sequelize.DataTypes),
  EventType: require('./EventType')(sequelize, Sequelize.DataTypes),
  Service: require('./Service')(sequelize, Sequelize.DataTypes),
  ServicePrice: require('./ServicePrice')(sequelize, Sequelize.DataTypes),
  MenuCategory: require('./MenuCategory')(sequelize, Sequelize.DataTypes),
  Menu: require('./Menu')(sequelize, Sequelize.DataTypes),
  Package: require('./Package')(sequelize, Sequelize.DataTypes),
  PackageComponent: require('./PackageComponent')(sequelize, Sequelize.DataTypes),
  PackageMenuOption: require('./PackageMenuOption')(sequelize, Sequelize.DataTypes),
  BundlePackage: require('./BundlePackage')(sequelize, Sequelize.DataTypes),
  BundleItem: require('./BundleItem')(sequelize, Sequelize.DataTypes),
  RecommendationRule: require('./RecommendationRule')(sequelize, Sequelize.DataTypes),
  Booking: require('./Booking')(sequelize, Sequelize.DataTypes),
  BookingItem: require('./BookingItem')(sequelize, Sequelize.DataTypes),
  BookingPayment: require('./BookingPayment')(sequelize, Sequelize.DataTypes),
  RefreshToken: require('./RefreshToken')(sequelize, Sequelize.DataTypes),
};

Object.keys(db).forEach((modelName) => {
  if (db[modelName] && typeof db[modelName].associate === 'function') {
    db[modelName].associate(db);
  }
});

module.exports = db;
