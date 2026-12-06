// controllers/adminPatientController.js

const asyncHandler = require('../utils/asyncHandler');
const adminPatientService = require('../services/adminPatientService');

const list = asyncHandler(async (req, res) => {
  const data = await adminPatientService.listClinicPatients(
    req.adminClinicId, req.query
  );
  res.status(200).json({ status: 'ok', data });
});

module.exports = { list };
