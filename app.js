// app.js — Builds and configures the Express application.
//
// Security middleware order (deliberate):
//   1. helmet       — sets HTTP security headers on every response
//   2. parsers      — JSON, urlencoded, cookies
//   3. hpp          — blocks HTTP parameter pollution
//   4. static       — public assets
//   5. cache policy — /api no-store override
//   6. rate limit   — /api global limiter
//   7. routes       — actual endpoints
//   8. error handler — last, no leaks

require('dotenv').config();

const express = require('express');
const path = require('path');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const hpp = require('hpp');
const rateLimit = require('express-rate-limit');

const { getDbInfo } = require('./utils/dbState');
const apiRouter = require('./routes');

const app = express();

// ---- Disable fingerprinting ----
app.disable('x-powered-by');

// ---- Trust proxy (for Render, real IPs, rate limiting) ----
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// ---- Helmet: security headers ----
//
// CSP is configured explicitly (not helmet's default) because our app has
// specific needs:
//   • script-src 'self' only — NO inline event handlers or <script> blocks
//     (all inline handlers have been refactored to addEventListener).
//   • style-src 'self' 'unsafe-inline' — we use inline style="..." attributes
//     extensively. Allowing unsafe-inline for STYLES is low-risk (CSS injection
//     is far less severe than JS injection) and required for our layout.
//   • img-src 'self' data: — we embed SVG data-URLs in a few places.
//   • connect-src 'self' — no external API calls.
//   • frame-ancestors 'none' — blocks clickjacking.
//   • base-uri 'self' — prevents <base href> attacks.
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc:    ["'self'"],
      scriptSrc:     ["'self'"],
      styleSrc:      ["'self'", "'unsafe-inline'"],
      imgSrc:        ["'self'", 'data:'],
      connectSrc:    ["'self'"],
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

// ---- Body parsers ----
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// ---- Cookie parser ----
app.use(cookieParser());

// ---- HPP: block HTTP parameter pollution ----
// Rejects requests like ?q=foo&q=bar (arrays where a string is expected).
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
// 300 requests per 15 minutes per IP. Auth endpoints have a stricter
// 10-per-15-min limit applied inside routes/authRoutes.js.
const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'error', message: 'Too many requests. Please slow down.' },
  // Skip rate limiting for the PWA ping endpoint — health checks are cheap
  // and we don't want a status page to be throttled.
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

  // Bad ObjectId cast → 404.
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

  // Stack traces: only in non-production. Never leaked to real users.
  if (process.env.NODE_ENV !== 'production' && err.stack) payload.stack = err.stack;

  res.status(statusCode).json(payload);
});

module.exports = app;
