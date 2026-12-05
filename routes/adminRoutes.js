// routes/adminRoutes.js
// All admin routes. The middleware chain applies once at the top:
//   authRequired → requireRole(CLINIC_ADMIN) → requireOwnClinic
// Every handler then has guaranteed access to req.user and req.adminClinicId.

const express = require('express');
const { authRequired } = require('../middleware/authRequired');
const requireRole = require('../middleware/requireRole');
const requireOwnClinic = require('../middleware/requireOwnClinic');
const { ROLES } = require('../config/constants');

const adminDoctorController = require('../controllers/adminDoctorController');
const adminScheduleController = require('../controllers/adminScheduleController');
const adminAppointmentController = require('../controllers/adminAppointmentController');
const adminStatsController = require('../controllers/adminStatsController');

const router = express.Router();

router.use(authRequired);
router.use(requireRole(ROLES.CLINIC_ADMIN));
router.use(requireOwnClinic);

// Stats
router.get('/stats', adminStatsController.get);

// Doctors
router.get('/doctors', adminDoctorController.list);
router.post('/doctors', adminDoctorController.create);
router.get('/doctors/:id', adminDoctorController.get);
router.patch('/doctors/:id', adminDoctorController.update);
router.delete('/doctors/:id', adminDoctorController.deactivate);
router.patch('/doctors/:id/reactivate', adminDoctorController.reactivate);

// Schedules (nested under doctor for creation; standalone for deactivation)
router.get('/doctors/:doctorId/schedules', adminScheduleController.list);
router.post('/doctors/:doctorId/schedules', adminScheduleController.create);
router.delete('/schedules/:id', adminScheduleController.deactivate);

// Appointments
router.get('/appointments', adminAppointmentController.list);
router.get('/appointments/:id', adminAppointmentController.get);
router.patch('/appointments/:id/complete', adminAppointmentController.complete);
router.patch('/appointments/:id/cancel', adminAppointmentController.cancel);

module.exports = router;
