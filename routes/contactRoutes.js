const express = require('express');
const contactController = require('../controllers/contactController');
const rateLimit = require('express-rate-limit');

const router = express.Router();

const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: { status: 'error', message: 'Too many messages sent. Please try again later.' }
});

router.post('/', contactLimiter, contactController.submit);

module.exports = router;
