// app.js — Builds and configures the Express application.

if (process.env.NODE_ENV !== 'test') { if (process.env.NODE_ENV !== 'test') { require('dotenv').config(); } }

const express = require('express');
const path = require('path');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const hpp = require('hpp');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const { getDbInfo } = require('./utils/dbState');
const apiRouter = require('./routes');

const app = express();

app.disable('x-powered-by');

if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// ---- Helmet: security headers ----
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc:    ["'self'"],
      scriptSrc:     ["'self'"],
      styleSrc:      ["'self'", "'unsafe-inline'"],
      // ALLOW UNSPLASH IMAGES in img-src AND connect-src
      imgSrc:        ["'self'", 'data:', 'https://images.unsplash.com'],
      connectSrc:    ["'self'", 'https://images.unsplash.com'],
      fontSrc:       ["'self'"],
      objectSrc:     ["'none'"],
      mediaSrc:      ["'none'"],
      frameSrc:      ["'none'"],
      frameAncestors:["'none'"],
      baseUri:       ["'self'"],
      formAction:    ["'self'"],
      workerSrc:     ["'self'"],
      manifestSrc:   ["'self'"],
      upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
    },
  },
  crossOriginEmbedderPolicy: false,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));

// ---- Favicon fallback ----
// Browsers often request /favicon.ico blindly. Redirect it to our SVG.
app.get('/favicon.ico', (req, res) => {
  res.redirect(301, '/icons/favicon.svg');
});

// ---- Compression ----
app.use(compression());

// ---- Body parsers ----
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// ---- Cookie parser ----
app.use(cookieParser());

// ---- HPP: block HTTP parameter pollution ----
app.use(hpp());

// ---- Request logging ----
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// ---- Static frontend ----
app.use(
  express.static(path.join(__dirname, 'public'), {
    maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0,
    etag: true,
  })
);

// ---- API cache policy ----
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
});

// ---- Global API rate limiter ----
const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'error', message: 'Too many requests. Please slow down.' },
  skip: (req) => req.path === '/ping' || req.path === '/health',
});
app.use('/api', globalApiLimiter);

// ---- Health and ping ----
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

// ---- API routes ----
app.use('/api', apiRouter);

// ---- API 404 ----
app.use('/api', (req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'API route not found: ' + req.method + ' ' + req.originalUrl,
  });
});

// ---- HTML 404 ----
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

// ---- Centralized error handler ----
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError' && err.errors) {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(422).json({ status: 'error', message: 'Validation failed.', details });
  }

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

  if (err.details !== null && err.details !== undefined) {
    const isNonEmptyArray = Array.isArray(err.details) && err.details.length > 0;
    const isNonEmptyObject =
      !Array.isArray(err.details) &&
      typeof err.details === 'object' &&
      Object.keys(err.details).length > 0;
    if (isNonEmptyArray || isNonEmptyObject) payload.details = err.details;
  }

  if (process.env.NODE_ENV !== 'production' && err.stack) payload.stack = err.stack;

  res.status(statusCode).json(payload);
});

module.exports = app;




