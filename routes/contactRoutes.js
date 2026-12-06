// routes/contactRoutes.js
const express = require('express');
const contactController = require('../controllers/contactController');
const rateLimit = require('express-rate-limit');

const router = express.Router();

// Rate limit contact submissions to prevent spam
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // Limit each IP to 3 contact requests per hour
  message: { status: 'error', message: 'Too many messages sent. Please try again later.' }
});

router.post('/', contactLimiter, contactController.submit);

module.exports = router;
