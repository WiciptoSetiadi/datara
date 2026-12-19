const app = require('../src/app');

module.exports = (req, res) => {
  if (req.url && req.url.includes('__path=')) {
    const parsed = new URL(req.url, 'http://localhost');
    const originalPath = parsed.searchParams.get('__path');
    if (originalPath) {
      parsed.searchParams.delete('__path');
      const remainingQs = parsed.searchParams.toString();
      req.url = remainingQs ? `${originalPath}?${remainingQs}` : originalPath;
    }
  }

  return app(req, res);
};
