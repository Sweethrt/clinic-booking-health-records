// controllers/patientController.js
// Patient self-service endpoints. All require authRequired + requireRole(PATIENT)
// at the route level.

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/apiError');
const patientService = require('../services/patientService');
const { validateProfileUpdate } = require('../utils/validators');

const getMe = asyncHandler(async (req, res) => {
  const user = await patientService.getProfile(req.user._id);
  res.status(200).json({ status: 'ok', user });
});

const updateMe = asyncHandler(async (req, res) => {
  const errors = validateProfileUpdate(req.body || {});
  if (errors.length > 0) throw new ApiError(422, 'Validation failed.', errors);

  const user = await patientService.updateProfile(req.user._id, req.body);
  res.status(200).json({ status: 'ok', user });
});

module.exports = { getMe, updateMe };
