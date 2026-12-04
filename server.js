// server.js
// The application entry point. Only responsibility: start the HTTP server
// and handle graceful shutdown. Everything else lives in app.js.

const app = require('./app');

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

const server = app.listen(PORT, () => {
  console.log(`[server] ClearSlot API listening on http://localhost:${PORT} (${NODE_ENV})`);
  console.log(`[server] Health check: http://localhost:${PORT}/api/health`);
});

process.on('unhandledRejection', (reason) => {
  console.error('[server] Unhandled promise rejection:', reason);
  server.close(() => process.exit(1));
});

process.on('SIGTERM', () => {
  console.log('[server] SIGTERM received. Shutting down gracefully.');
  server.close(() => process.exit(0));
});
