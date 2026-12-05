// controllers/dashboardController.js
// Patient dashboard — one endpoint, one response.

const asyncHandler = require('../utils/asyncHandler');
const dashboardService = require('../services/dashboardService');

const get = asyncHandler(async (req, res) => {
  const dashboard = await dashboardService.getDashboard(req.user._id);
  res.status(200).json({ status: 'ok', dashboard });
});

module.exports = { get };
