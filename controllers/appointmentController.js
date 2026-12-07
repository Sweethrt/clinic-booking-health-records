// controllers/appointmentController.js
// Patient booking HTTP layer.

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/apiError');
const bookingService = require('../services/bookingService');

const VALID_BUCKETS = new Set(['all', 'upcoming', 'history', 'completed', 'cancelled']);

const create = asyncHandler(async (req, res) => {
  const { doctorId, startAt, notes } = req.body || {};
  if (!doctorId || !startAt) {
    throw new ApiError(422, 'doctorId and startAt are required.');
  }
  const appointment = await bookingService.createBooking({
    patientId: req.user._id,
    doctorId,
    startAt,
    notes,
  });
  res.status(201).json({ status: 'ok', appointment });
});

const listMine = asyncHandler(async (req, res) => {
  const bucket = String(req.query.bucket || 'all').toLowerCase();
  if (!VALID_BUCKETS.has(bucket)) {
    throw new ApiError(422, 'bucket must be one of: all, upcoming, history, completed, cancelled.');
  }
  const data = await bookingService.listMineBucketed(req.user._id, bucket);
  res.status(200).json({ status: 'ok', bucket, data });
});

const track = asyncHandler(async (req, res) => {
  const reference = req.params.reference;
  if (!reference) throw new ApiError(422, 'Reference code is required.');
  
  const appointment = await bookingService.getByReference(reference);
  res.status(200).json({ status: 'ok', appointment });
});

const getMine = asyncHandler(async (req, res) => {
  const appointment = await bookingService.getMineById({
    patientId: req.user._id,
    appointmentId: req.params.id,
  });
  res.status(200).json({ status: 'ok', appointment });
});

const reschedule = asyncHandler(async (req, res) => {
  const { startAt } = req.body || {};
  if (!startAt) throw new ApiError(422, 'startAt is required.');
  const appointment = await bookingService.reschedule({
    patientId: req.user._id,
    appointmentId: req.params.id,
    newStartAt: startAt,
  });
  res.status(200).json({ status: 'ok', appointment });
});

const cancel = asyncHandler(async (req, res) => {
  const { reason } = req.body || {};
  const appointment = await bookingService.cancel({
    patientId: req.user._id,
    appointmentId: req.params.id,
    reason,
  });
  res.status(200).json({ status: 'ok', appointment });
});

module.exports = { create, listMine, getMine, track, reschedule, cancel };

