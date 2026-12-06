// routes/eventRoutes.js
const express = require('express');
const { addClient } = require('../utils/sseManager');

const router = express.Router();

router.get('/stream', (req, res) => {
  addClient(req, res);
});

module.exports = router;
