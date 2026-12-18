const aiClient = require('./client');
const { successResponse } = require('../utils/response');

async function getHealth(req, res, next) {
  try {
    const data = await aiClient.getHealth();
    return successResponse(res, data, 'AI service health retrieved');
  } catch (err) {
    return next(err);
  }
}

async function getKatalog(req, res, next) {
  try {
    const { q, kategori, kelompok, limit } = req.query;
    const data = await aiClient.getKatalog({ q, kategori, kelompok, limit });
    return successResponse(res, data.items || [], 'AI catalog retrieved', 200, {
      total: data.total || 0,
    });
  } catch (err) {
    return next(err);
  }
}

// Mirrors the existing root-level recommendation response shape for the AI model.
async function recommend(req, res, next) {
  try {
    const result = await aiClient.getRecommendations(req.body);
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
}

async function recommendByQuery(req, res, next) {
  try {
    const result = await aiClient.getRecommendationsByQuery(req.query);
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
}

async function chat(req, res, next) {
  try {
    const result = await aiClient.chat(req.body || {});
    return successResponse(res, result, 'AI chat reply retrieved');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getHealth,
  getKatalog,
  recommend,
  recommendByQuery,
  chat,
};
