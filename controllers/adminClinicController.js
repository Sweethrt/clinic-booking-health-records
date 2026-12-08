const asyncHandler = require('../utils/asyncHandler');
const adminClinicService = require('../services/adminClinicService');

const list = asyncHandler(async (req, res) => {
  const data = await adminClinicService.listClinics();
  res.status(200).json({ status: 'ok', data });
});

const create = asyncHandler(async (req, res) => {
  const clinic = await adminClinicService.createClinic(req.body);
  res.status(201).json({ status: 'ok', clinic });
});

const update = asyncHandler(async (req, res) => {
  const clinic = await adminClinicService.updateClinic(req.params.id, req.body);
  res.status(200).json({ status: 'ok', clinic });
});

const toggleSuspend = asyncHandler(async (req, res) => {
  const clinic = await adminClinicService.toggleSuspend(req.params.id);
  res.status(200).json({ status: 'ok', clinic });
});

const remove = asyncHandler(async (req, res) => {
  const result = await adminClinicService.deleteClinic(req.params.id);
  res.status(200).json({ status: 'ok', ...result });
});

module.exports = { list, create, update, toggleSuspend, remove };
