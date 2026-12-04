require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

const server = app.listen(PORT, () => {
  console.log(`[server] Ilera Health API listening on http://localhost:${PORT} (${NODE_ENV})`);
  console.log(`[server] Health check: http://localhost:${PORT}/api/health`);
});

process.on('unhandledRejection', (err) => {
  console.error('[server] Unhandled promise rejection:', err);
  server.close(() => process.exit(1));
});

process.on('SIGTERM', () => {
  console.log('[server] SIGTERM received. Shutting down gracefully.');
  server.close(() => process.exit(0));
});
