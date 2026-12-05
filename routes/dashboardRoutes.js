// routes/dashboardRoutes.js
// Patient-only. No public cache — data is patient-specific (PII).

const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { authRequired } = require('../middleware/authRequired');
const requireRole = require('../middleware/requireRole');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(authRequired);
router.use(requireRole(ROLES.PATIENT));

router.get('/', dashboardController.get);

module.exports = router;
