const { AppError } = require('../utils/errors');
const config = require('../config/env');

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    code: 'ROUTE_NOT_FOUND',
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  // Sequelize validation or unique constraint errors
  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({
      success: false,
      code: 'DUPLICATE_ENTRY',
      message: err.errors?.[0]?.message || 'Duplicate entry',
    });
  }

  if (err.name === 'SequelizeValidationError') {
    return res.status(400).json({
      success: false,
      code: 'DATABASE_VALIDATION_ERROR',
      message: err.errors?.[0]?.message || 'Validation error',
    });
  }

  if (config.nodeEnv !== 'test') {
    console.error('[UnhandledError]', err);
  }

  return res.status(500).json({
    success: false,
    code: 'INTERNAL_SERVER_ERROR',
    message: config.nodeEnv === 'production' ? 'Internal server error' : err.message,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
