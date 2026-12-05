// server.js
// Application entry point. Responsibilities:
//   1. Connect to MongoDB.
//   2. Start the HTTP listener only after the database is up.
//   3. Handle graceful shutdown (SIGTERM from Render, Ctrl+C locally).

const connectDB = require('./config/db');
const app = require('./app');
const mongoose = require('mongoose');

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

async function start() {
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
