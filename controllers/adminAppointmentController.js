// controllers/adminAppointmentController.js

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/apiError');
const adminAppointmentService = require('../services/adminAppointmentService');

const list = asyncHandler(async (req, res) => {
  const { data, pagination } = await adminAppointmentService.listAppointments(
    req.adminClinicId, req.query
  );
  res.status(200).json({ status: 'ok', data, pagination });
});

const get = asyncHandler(async (req, res) => {
  const appointment = await adminAppointmentService.getAppointment(
    req.adminClinicId, req.params.id
  );
  res.status(200).json({ status: 'ok', appointment });
});

const complete = asyncHandler(async (req, res) => {
  const appointment = await adminAppointmentService.markCompleted(
    req.adminClinicId, req.params.id
  );
  res.status(200).json({ status: 'ok', appointment });
});

const cancel = asyncHandler(async (req, res) => {
  const appointment = await adminAppointmentService.cancelAppointment(
    req.adminClinicId, req.params.id, req.body?.reason
  );
  res.status(200).json({ status: 'ok', appointment });
});

const bulkUpdate = asyncHandler(async (req, res) => {
  const { ids, status } = req.body || {};
  const result = await adminAppointmentService.bulkUpdateStatus(
    req.adminClinicId, ids, status
  );
  res.status(200).json({ status: 'ok', ...result });
});

const updateNotes = asyncHandler(async (req, res) => {
  const { text } = req.body || {};
  if (!text || typeof text !== 'string') {
    throw new ApiError(422, 'text is required.');
  }
  const appointment = await adminAppointmentService.updateNotes(
    req.adminClinicId, req.params.id, text, req.user
  );
  res.status(200).json({ status: 'ok', appointment });
});

module.exports = { list, get, complete, cancel, updateNotes, bulkUpdate };

