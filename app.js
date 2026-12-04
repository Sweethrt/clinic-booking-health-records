// app.js
// Builds and configures the Express application.
// Kept separate from server.js so tests can import `app` without opening a port.

require('dotenv').config();

const express = require('express');
const path = require('path');
const morgan = require('morgan');

const app = express();

// ---- Body parsers ----
// Small limits to protect against abuse and to keep requests cheap on mobile networks.
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// ---- HTTP request logging ----
// Only in non-production. Render captures stdout automatically.
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// ---- Static frontend serving ----
// Serves every file under /public (index.html, css, js, images, icons, admin).
// The complete frontend is built in later phases; Phase 1 just proves it works.
app.use(
  express.static(path.join(__dirname, 'public'), {
    maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0,
    etag: true,
  })
);

// ---- Health check ----
// Used by Render and by the Phase 1 smoke test.
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'ilera-health',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
  });
});

// ---- JSON 404 for unknown API routes ----
// Any /api/* path that reached this point was not matched by a real route.
app.use('/api', (req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'API route not found: ' + req.method + ' ' + req.originalUrl,
  });
});

// ---- Friendly HTML 404 for any other path ----
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

// ---- Centralized error handler ----
// Never leak stack traces to the client in production.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  console.error('[error]', err);

  const payload = {
    status: 'error',
    message:
      statusCode === 500
        ? 'Something went wrong. Please try again.'
        : err.message,
  };

  if (process.env.NODE_ENV !== 'production' && err.stack) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
});

module.exports = app;
