const recommendationService = require('../services/recommendationService');

async function recommend(req, res, next) {
  try {
    const result = await recommendationService.generateRecommendations(req.body);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  recommend,
};
