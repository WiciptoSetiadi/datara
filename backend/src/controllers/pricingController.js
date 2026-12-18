const pricingService = require('../services/pricingService');
const { successResponse } = require('../utils/response');

async function calculate(req, res, next) {
  try {
    const result = await pricingService.calculatePricing(req.body);
    return successResponse(res, result, 'Pricing calculated successfully');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  calculate,
};
