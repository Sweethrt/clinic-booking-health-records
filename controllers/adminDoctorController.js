// controllers/adminDoctorController.js

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/apiError');
const adminDoctorService = require('../services/adminDoctorService');
const {
  validateAdminDoctorCreate, validateAdminDoctorUpdate,
} = require('../utils/validators');

const list = asyncHandler(async (req, res) => {
  const data = await adminDoctorService.listDoctors(req.adminClinicId, {
    q: req.query.q,
    specialty: req.query.specialty,
    active: req.query.active,
  });
  res.status(200).json({ status: 'ok', data });
});

const create = asyncHandler(async (req, res) => {
  const errors = validateAdminDoctorCreate(req.body || {});
  if (errors.length > 0) throw new ApiError(422, 'Validation failed.', errors);
  const doctor = await adminDoctorService.createDoctor(req.adminClinicId, req.body);
  res.status(201).json({ status: 'ok', doctor });
});

const get = asyncHandler(async (req, res) => {
  const doctor = await adminDoctorService.getDoctor(req.adminClinicId, req.params.id);
  res.status(200).json({ status: 'ok', doctor });
});

const update = asyncHandler(async (req, res) => {
  const errors = validateAdminDoctorUpdate(req.body || {});
  if (errors.length > 0) throw new ApiError(422, 'Validation failed.', errors);
  const doctor = await adminDoctorService.updateDoctor(
    req.adminClinicId, req.params.id, req.body
  );
  res.status(200).json({ status: 'ok', doctor });
});

const deactivate = asyncHandler(async (req, res) => {
  const doctor = await adminDoctorService.deactivateDoctor(req.adminClinicId, req.params.id);
  res.status(200).json({ status: 'ok', doctor });
});

const reactivate = asyncHandler(async (req, res) => {
  const doctor = await adminDoctorService.reactivateDoctor(req.adminClinicId, req.params.id);
  res.status(200).json({ status: 'ok', doctor });
});

module.exports = { list, create, get, update, deactivate, reactivate };
