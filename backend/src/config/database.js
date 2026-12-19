require('dotenv').config();
const mysql2 = require('mysql2');

const useSsl = process.env.DB_SSL === 'true' || process.env.DB_SSL === '1';
const sslCa = process.env.DB_SSL_CA
  ? process.env.DB_SSL_CA.replace(/\\n/g, '\n')
  : undefined;

const sslConfig = useSsl
  ? {
      minVersion: 'TLSv1.2',
      ...(sslCa ? { ca: sslCa } : {}),
      rejectUnauthorized:
        process.env.DB_SSL_REJECT_UNAUTHORIZED !== undefined
          ? process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true'
          : true,
    }
  : undefined;

const connectTimeout = parseInt(process.env.DB_CONNECT_TIMEOUT, 10) || 20000;

const common = {
  username: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || null,
  host: process.env.DB_HOST || '127.0.0.1',
  port: parseInt(process.env.DB_PORT, 10) || 3306,
  dialect: 'mysql',
  dialectModule: mysql2,
  timezone: '+07:00',
  dialectOptions: {
    connectTimeout,
    ...(sslConfig ? { ssl: sslConfig } : {}),
  },
  define: {
    underscored: true,
    timestamps: true,
  },
};

module.exports = {
  development: {
    ...common,
    database: process.env.DB_NAME || 'reza_catering',
    logging: false,
  },
  test: {
    ...common,
    database: process.env.DB_TEST_NAME || 'reza_catering_test',
    logging: false,
  },
  production: {
    ...common,
    database: process.env.DB_NAME || 'reza_catering',
    logging: false,
    pool: {
      max: parseInt(process.env.DB_POOL_MAX, 10) || 5,
      min: parseInt(process.env.DB_POOL_MIN, 10) || 0,
      acquire: 30000,
      idle: 10000,
    },
  },
};
