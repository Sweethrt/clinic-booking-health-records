// controllers/adminStatsController.js

const asyncHandler = require('../utils/asyncHandler');
const adminStatsService = require('../services/adminStatsService');

const get = asyncHandler(async (req, res) => {
  const stats = await adminStatsService.getStats(req.adminClinicId);
  res.status(200).json({ status: 'ok', stats });
});

module.exports = { get };
