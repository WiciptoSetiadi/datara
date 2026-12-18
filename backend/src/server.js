const app = require('./app');
const config = require('./config/env');
const { sequelize } = require('./models');

async function startServer() {
  try {
    await sequelize.authenticate();
    console.log('[DB] MySQL connection established successfully.');

    app.listen(config.port, () => {
      console.log(`[Server] Reza Catering Backend running on port ${config.port} (${config.nodeEnv})`);
    });
  } catch (err) {
    console.error('[StartupError] Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
