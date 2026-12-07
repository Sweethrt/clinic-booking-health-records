// routes/appointmentRoutes.js
// All patient-facing booking routes. Patient role required.
// Admin-side management arrives in Phase 8.

const express = require('express');
const appointmentController = require('../controllers/appointmentController');
const { authRequired } = require('../middleware/authRequired');
const requireRole = require('../middleware/requireRole');
const { ROLES } = require('../config/constants');

const router = express.Router();

// Public tracking route (no auth required)
router.get('/track/:reference', appointmentController.track);

router.use(authRequired);
router.use(requireRole(ROLES.PATIENT));

router.post('/', appointmentController.create);
router.get('/mine', appointmentController.listMine);
router.get('/:id', appointmentController.getMine);
router.patch('/:id/reschedule', appointmentController.reschedule);
router.patch('/:id/cancel', appointmentController.cancel);

module.exports = router;

