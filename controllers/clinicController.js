// controllers/clinicController.js
// Thin HTTP layer. All logic lives in clinicService.

const asyncHandler = require('../utils/asyncHandler');
const clinicService = require('../services/clinicService');

const list = asyncHandler(async (req, res) => {
  const { data, pagination } = await clinicService.listClinics({
    q: req.query.q,
    city: req.query.city,
    specialty: req.query.specialty,
    page: req.query.page,
    limit: req.query.limit,
  });
  res.status(200).json({ status: 'ok', data, pagination });
});

const getById = asyncHandler(async (req, res) => {
  const clinic = await clinicService.getClinicById(req.params.id);
  res.status(200).json({ status: 'ok', clinic });
});

const filters = asyncHandler(async (req, res) => {
  const options = await clinicService.getFilterOptions();
  res.status(200).json({ status: 'ok', ...options });
});

module.exports = { list, getById, filters };
