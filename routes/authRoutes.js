// routes/authRoutes.js
// /api/auth/* — public register/login, authenticated logout/me.

const express = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const { authRequired } = require('../middleware/authRequired');

const router = express.Router();

// Brute-force protection: 10 attempts per IP per 15 min on register and login.
// This is per-process — a multi-instance deployment would need a shared store
// (Redis). For Render's single-web-service deployment (Phase 20) this is fine.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { status: 'error', message: 'Too many attempts. Please try again in 15 minutes.' },
});

router.post('/register', authLimiter, authController.register);
router.post('/login', authLimiter, authController.login);
router.post('/logout', authController.logout);
router.get('/me', authRequired, authController.me);

module.exports = router;
