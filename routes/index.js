// routes/index.js
// Single mount point for every API sub-router.
// Future phases append doctors, clinics, schedules, appointments, admin here.

const express = require('express');
const authRoutes = require('./authRoutes');
const patientRoutes = require('./patientRoutes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/patients', patientRoutes);

module.exports = router;
