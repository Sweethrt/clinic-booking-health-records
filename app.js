// app.js
// Builds and configures the Express application.
// Kept separate from server.js so tests can import `app` without opening a port.

require('dotenv').config();

const express = require('express');
const path = require('path');
const morgan = require('morgan');
const { getDbInfo } = require('./utils/dbState');

const app = express();

// ---- Body parsers ----
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// ---- Request logging (development only) ----
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// ---- Static frontend serving ----
app.use(
  express.static(path.join(__dirname, 'public'), {
    maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0,
    etag: true,
  })
);

// ---- Health check ----
// Reports process status AND database status. Render's health check only
// cares that the process answers; database state is logged for operators.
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

// ---- JSON 404 for unknown API routes ----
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
