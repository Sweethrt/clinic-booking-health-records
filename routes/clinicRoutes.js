// routes/clinicRoutes.js
// Public read-only directory. No auth. Safe to cache.

const express = require('express');
const clinicController = require('../controllers/clinicController');
const publicCache = require('../middleware/publicCache');

const router = express.Router();

// Every route below returns public fictional data — safe to cache.
router.use(publicCache);

router.get('/', clinicController.list);
router.get('/meta/filters', clinicController.filters);
router.get('/:id', clinicController.getById);

module.exports = router;
