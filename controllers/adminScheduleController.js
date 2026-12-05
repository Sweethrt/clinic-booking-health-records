// controllers/adminScheduleController.js

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/apiError');
const adminScheduleService = require('../services/adminScheduleService');
const { validateAdminScheduleCreate } = require('../utils/validators');

const list = asyncHandler(async (req, res) => {
  const data = await adminScheduleService.listSchedules(req.adminClinicId, req.params.doctorId);
  res.status(200).json({ status: 'ok', data });
});

const create = asyncHandler(async (req, res) => {
  const errors = validateAdminScheduleCreate(req.body || {});
  if (errors.length > 0) throw new ApiError(422, 'Validation failed.', errors);
  const schedule = await adminScheduleService.createSchedule(
    req.adminClinicId, req.params.doctorId, req.body
  );
  res.status(201).json({ status: 'ok', schedule });
});

const deactivate = asyncHandler(async (req, res) => {
  const schedule = await adminScheduleService.deactivateSchedule(req.adminClinicId, req.params.id);
  res.status(200).json({ status: 'ok', schedule });
});

module.exports = { list, create, deactivate };
