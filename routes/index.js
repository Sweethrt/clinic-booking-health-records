// routes/index.js
// Single mount point for every API sub-router.
// Future phases append schedules, appointments, admin here.

const express = require('express');
const authRoutes = require('./authRoutes');
const patientRoutes = require('./patientRoutes');
const clinicRoutes = require('./clinicRoutes');
const doctorRoutes = require('./doctorRoutes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/patients', patientRoutes);
router.use('/clinics', clinicRoutes);
router.use('/doctors', doctorRoutes);

module.exports = router;
