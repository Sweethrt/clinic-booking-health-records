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

if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(cookieParser());

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

app.use(
  express.static(path.join(__dirname, 'public'), {
    maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0,
    etag: true,
  })
);

app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
});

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

app.get('/api/ping', (req, res) => {
  res.status(200).json({ status: 'ok', t: Date.now() });
});

app.use('/api', apiRouter);

app.use('/api', (req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'API route not found: ' + req.method + ' ' + req.originalUrl,
  });
});

app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

// ---- Centralized error handler ----
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  // Mongoose validation errors → 422 with field-level details.
  if (err.name === 'ValidationError' && err.errors) {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(422).json({ status: 'error', message: 'Validation failed.', details });
  }

  // Bad ObjectId cast → 404. Matches the "don't reveal existence" pattern.
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    return res.status(404).json({ status: 'error', message: 'Resource not found.' });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) console.error('[error]', err);

  const payload = {
    status: 'error',
    message:
      statusCode === 500 ? 'Something went wrong. Please try again.' : err.message,
  };

  // Details can be either an array (validator errors) or an object
  // (structured additional context, e.g. { conflictingReferences: [...] }).
  // Both shapes are useful; the frontend decides how to render them.
  if (err.details !== null && err.details !== undefined) {
    const isNonEmptyArray = Array.isArray(err.details) && err.details.length > 0;
    const isNonEmptyObject =
      !Array.isArray(err.details) &&
      typeof err.details === 'object' &&
      Object.keys(err.details).length > 0;
    if (isNonEmptyArray || isNonEmptyObject) {
      payload.details = err.details;
    }
  }

  if (process.env.NODE_ENV !== 'production' && err.stack) payload.stack = err.stack;

  res.status(statusCode).json(payload);
});

module.exports = app;
