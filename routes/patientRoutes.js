// routes/patientRoutes.js
// /api/patients/* — patient-only, must be authenticated.

const express = require('express');
const patientController = require('../controllers/patientController');
const { authRequired } = require('../middleware/authRequired');
const requireRole = require('../middleware/requireRole');
const { ROLES } = require('../config/constants');

const router = express.Router();

// Every route below requires a valid session AND patient role.
router.use(authRequired);
router.use(requireRole(ROLES.PATIENT));

router.get('/me', patientController.getMe);
router.patch('/me', patientController.updateMe);

module.exports = router;
