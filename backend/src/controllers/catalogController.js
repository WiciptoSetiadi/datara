const catalogService = require('../services/catalogService');
const { successResponse } = require('../utils/response');

async function getEventTypes(req, res, next) {
  try {
    const { rows, meta } = await catalogService.getActiveEventTypes(req.query);
    return successResponse(res, rows, 'Event types retrieved', 200, meta);
  } catch (err) {
    return next(err);
  }
}

async function getServices(req, res, next) {
  try {
    const { rows, meta } = await catalogService.getActiveServices(req.query);
    return successResponse(res, rows, 'Services retrieved', 200, meta);
  } catch (err) {
    return next(err);
  }
}

async function getMenus(req, res, next) {
  try {
    const { rows, meta } = await catalogService.getActiveMenus(req.query);
    return successResponse(res, rows, 'Menus retrieved', 200, meta);
  } catch (err) {
    return next(err);
  }
}

async function getBundles(req, res, next) {
  try {
    const { rows, meta } = await catalogService.getActiveBundles(req.query);
    return successResponse(res, rows, 'Bundles retrieved', 200, meta);
  } catch (err) {
    return next(err);
  }
}

async function getPackages(req, res, next) {
  try {
    const { rows, meta } = await catalogService.getActivePackages(req.query);
    return successResponse(res, rows, 'Packages retrieved', 200, meta);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getEventTypes,
  getServices,
  getMenus,
  getBundles,
  getPackages,
};
