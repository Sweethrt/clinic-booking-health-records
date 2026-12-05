// app.js
// Builds and configures the Express application.

require('dotenv').config();

const express = require('express');
const path = require('path');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const { getDbInfo } = require('./utils/dbState');
const apiRouter = require('./routes');

const app = express();

// Render and most PaaS providers sit behind a reverse proxy. Setting this
// makes `req.ip` reflect the real client, which express-rate-limit and
// future logging depend on.
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// ---- Body parsers ----
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// ---- Cookie parser ----
// Required so req.cookies is available in authRequired middleware.
app.use(cookieParser());

// ---- Request logging (development only) ----
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// ---- Static frontend serving ----
// The service worker (Phase 15) will cache HTML shells from this mount.
app.use(
  express.static(path.join(__dirname, 'public'), {
    maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0,
    etag: true,
  })
);

// ---- API cache policy ----
// EVERY /api/* response is marked no-store. This is the core defense that
// makes Phase 15's "no private data in cache" rule enforceable: even if a
// service worker (or a browser bug) tries to cache an auth, profile, or
// appointment response, the browser refuses.
//
// Public directory data is intentionally still no-store here — Phase 15
// caches it explicitly in the service worker from a dedicated read-only
// endpoint, not from any authenticated route.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
});

// ---- Health check (for Render, uptime monitors, ops) ----
app.get('/api/health', (req, res) => {
  const db = getDbInfo();
  res.status(200).json({
    status: db.state === 'connected' ? 'ok' : 'degraded',
    service: 'clearslot',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    database: db,
  });
});

// ---- Ping (for the frontend to detect online/offline quickly) ----
// Phase 11 calls this with a 2s timeout. Tiny payload, no DB access,
// so it works even when the DB is degraded.
app.get('/api/ping', (req, res) => {
  res.status(200).json({ status: 'ok', t: Date.now() });
});

// ---- API routes ----
app.use('/api', apiRouter);

// ---- JSON 404 for unmatched API path ----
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
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;

  // Log only unexpected errors — expected ones (401, 404, 422, 409) are
  // part of normal flow and would drown the log in production.
  if (statusCode >= 500) {
    console.error('[error]', err);
  }

  const payload = {
    status: 'error',
    message:
      statusCode === 500
        ? 'Something went wrong. Please try again.'
        : err.message,
  };

  if (Array.isArray(err.details) && err.details.length > 0) {
    payload.details = err.details;
  }

  if (process.env.NODE_ENV !== 'production' && err.stack) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
});

module.exports = app;
