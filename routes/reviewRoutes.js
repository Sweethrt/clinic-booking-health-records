const express = require('express');
const reviewController = require('../controllers/reviewController');
const { authRequired } = require('../middleware/authRequired');
const requireRole = require('../middleware/requireRole');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(authRequired);
router.use(requireRole(ROLES.PATIENT));

router.post('/', reviewController.create);
router.get('/mine', reviewController.listMine);

module.exports = router;
