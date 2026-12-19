const config = require('../config/env');
const { AppError } = require('../utils/errors');

async function requestAi(path, { method = 'GET', query, body, timeoutMs = config.aiTimeoutMs } = {}) {
  if (!config.aiEnabled) {
    throw new AppError('AI service is currently disabled', 503, 'AI_SERVICE_UNAVAILABLE');
  }

  let url = `${config.aiServiceUrl}${path}`;
  if (query) {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return;
      if (Array.isArray(value)) {
        value.forEach((item) => params.append(key, item));
      } else {
        params.append(key, value);
      }
    });
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const reason = err.name === 'TimeoutError' ? 'timeout' : err.message;
    throw new AppError(
      `AI service unavailable: ${reason}`,
      502,
      'AI_SERVICE_UNAVAILABLE'
    );
  }

  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch (err) {
      throw new AppError('AI service returned invalid JSON', 502, 'AI_SERVICE_ERROR');
    }
  }

  if (!response.ok) {
    // AI memakai { error, message } untuk chat dan { error } untuk rekomendasi/katalog.
    const message =
      (payload && (payload.message || payload.error)) || 'AI service error';
    if (response.status === 400) {
      throw new AppError(message, 400, 'AI_VALIDATION_ERROR');
    }
    if (response.status === 503) {
      const upstreamCode = payload && payload.error;
      const code =
        upstreamCode === 'chat_upstream_error' ? 'AI_UPSTREAM_ERROR' : 'AI_SERVICE_UNAVAILABLE';
      throw new AppError(message, 503, code);
    }
    if (response.status === 500) {
      throw new AppError(message, 500, 'AI_SERVICE_ERROR');
    }
    throw new AppError(message, 502, 'AI_SERVICE_ERROR');
  }

  return payload;
}

function getHealth() {
  return requestAi('/api/health');
}

function getKatalog(query) {
  return requestAi('/api/katalog', { query });
}

function getRecommendations(body) {
  return requestAi('/api/recommendations', { method: 'POST', body });
}

function getRecommendationsByQuery(query) {
  return requestAi('/api/recommendations', { query });
}

function chat(body) {
  return requestAi('/api/chat', {
    method: 'POST',
    body,
    timeoutMs: config.aiChatTimeoutMs,
  });
}

module.exports = {
  getHealth,
  getKatalog,
  getRecommendations,
  getRecommendationsByQuery,
  chat,
};
