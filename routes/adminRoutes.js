const express = require('express');
const { authRequired } = require('../middleware/authRequired');
const requireRole = require('../middleware/requireRole');
const requireOwnClinic = require('../middleware/requireOwnClinic');
const { ROLES } = require('../config/constants');

const adminDoctorController = require('../controllers/adminDoctorController');
const adminScheduleController = require('../controllers/adminScheduleController');
const adminAppointmentController = require('../controllers/adminAppointmentController');
const adminStatsController = require('../controllers/adminStatsController');
const adminPatientController = require('../controllers/adminPatientController');
const adminMiscController = require('../controllers/adminMiscController');

const router = express.Router();

const adminClinicController = require('../controllers/adminClinicController');

router.use(authRequired);
router.use(requireRole(ROLES.CLINIC_ADMIN, ROLES.SUPER_ADMIN));
router.use(requireOwnClinic);

router.get('/stats', adminStatsController.get);
router.get('/patients', adminPatientController.list);

// Clinic Management
router.get('/clinics', adminClinicController.list);
router.post('/clinics', adminClinicController.create);
router.patch('/clinics/:id', adminClinicController.update);
router.patch('/clinics/:id/suspend', adminClinicController.toggleSuspend);
router.delete('/clinics/:id', adminClinicController.remove);

router.get('/doctors', adminDoctorController.list);
router.post('/doctors', adminDoctorController.create);
router.get('/doctors/:id', adminDoctorController.get);
router.patch('/doctors/:id', adminDoctorController.update);
router.delete('/doctors/:id', adminDoctorController.deactivate);
router.patch('/doctors/:id/reactivate', adminDoctorController.reactivate);
router.patch('/doctors/:id/verify', adminMiscController.toggleVerify);

router.get('/doctors/:doctorId/schedules', adminScheduleController.list);
router.post('/doctors/:doctorId/schedules', adminScheduleController.create);
router.delete('/schedules/:id', adminScheduleController.deactivate);

router.get('/appointments', adminAppointmentController.list);
router.get('/appointments/:id', adminAppointmentController.get);
router.patch('/appointments/:id/complete', adminAppointmentController.complete);
router.patch('/appointments/:id/cancel', adminAppointmentController.cancel);
router.patch('/appointments/bulk', adminAppointmentController.bulkUpdate);
router.patch('/appointments/:id/notes', adminAppointmentController.updateNotes);

// Messages & Reviews
router.get('/messages', adminMiscController.getMessages);
router.patch('/messages/:id/read', adminMiscController.markMessageRead);
router.delete('/messages/:id', adminMiscController.deleteMessage);

router.get('/reviews', adminMiscController.getReviews);
router.patch('/reviews/:id/approve', adminMiscController.approveReview);
router.delete('/reviews/:id', adminMiscController.deleteReview);

module.exports = router;



