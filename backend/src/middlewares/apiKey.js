const crypto = require('crypto');
const config = require('../config/env');
const { UnauthorizedError } = require('../utils/errors');

function safeCompare(a, b) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Validates `x-api-key` header against configured API keys using constant-time comparison.
 */
function requireApiKey(req, res, next) {
  const providedKey = req.headers['x-api-key'];
  if (!providedKey || typeof providedKey !== 'string') {
    return next(new UnauthorizedError('API key is required in x-api-key header', 'API_KEY_REQUIRED'));
  }

  const isValid = config.apiKeys.some((validKey) => safeCompare(providedKey.trim(), validKey));
  if (!isValid) {
    return next(new UnauthorizedError('Invalid API key', 'INVALID_API_KEY'));
  }

  return next();
}

module.exports = {
  requireApiKey,
};
