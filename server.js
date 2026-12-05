// server.js
// Application entry point. Responsibilities:
//   1. Validate critical env vars (JWT_SECRET).
//   2. Connect to MongoDB.
//   3. Start the HTTP listener only after the DB is up.
//   4. Handle graceful shutdown (SIGTERM from Render, Ctrl+C locally).

const connectDB = require('./config/db');
const app = require('./app');
const mongoose = require('mongoose');

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

function assertEnv() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error('[server] FATAL: JWT_SECRET must be set and at least 32 characters.');
    console.error('[server] Generate one with: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"');
    process.exit(1);
  }
}

async function start() {
  assertEnv();

  try {
    await connectDB();
  } catch (err) {
    console.error('[server] Startup aborted — database connection failed.');
    console.error('[server] Check MONGODB_URI in .env and MongoDB network access.');
    process.exit(1);
  }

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
    server.close(async () => {
      try {
        await mongoose.disconnect();
      } catch (_) {
        // Swallow — we are already exiting.
      }
      process.exit(0);
    });
  });
}

start();
