require('dotenv').config();

const rawApiKeys = process.env.API_KEYS || process.env.API_KEY || 'reza-catering-api-key-dev-2026';

const rawTrustProxy = process.env.TRUST_PROXY;
const trustProxy =
  rawTrustProxy === 'false'
    ? false
    : rawTrustProxy !== undefined
      ? parseInt(rawTrustProxy, 10) || 1
      : process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL)
        ? 1
        : false;

module.exports = {
  port: parseInt(process.env.PORT, 10) || 5001,
  nodeEnv: process.env.NODE_ENV || 'development',
  trustProxy,
  apiKeys: rawApiKeys
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean),
  jwt: {
    secret: process.env.JWT_SECRET || 'reza-catering-dev-secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'reza-catering-dev-refresh-secret',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  corsOrigin: process.env.CORS_ORIGIN || '*',
  aiEnabled: process.env.NODE_ENV === 'test' ? true : process.env.AI_ENABLED !== 'false',
  aiServiceUrl: (process.env.AI_SERVICE_URL || 'http://localhost:5000').replace(/\/+$/, ''),
  aiTimeoutMs: parseInt(process.env.AI_SERVICE_TIMEOUT_MS, 10) || 10000,
  aiChatTimeoutMs: parseInt(process.env.AI_CHAT_TIMEOUT_MS, 10) || 30000,
  businessRules: {
    minInvitations: 100,
    maxConfirmedBookingsPerDate: 3,
    minDpAmount: 1000000,
    calendarRollingDays: 365,
  },
};
