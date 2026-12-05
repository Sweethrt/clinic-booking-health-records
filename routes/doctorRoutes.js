// routes/doctorRoutes.js
// Public read-only directory + availability. No auth. Safe to cache.

const express = require('express');
const doctorController = require('../controllers/doctorController');
const availabilityController = require('../controllers/availabilityController');
const publicCache = require('../middleware/publicCache');

const router = express.Router();

router.use(publicCache);

router.get('/', doctorController.list);
router.get('/:id', doctorController.getById);
router.get('/:id/availability', availabilityController.getForDoctor);

module.exports = router;
