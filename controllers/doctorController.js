// controllers/doctorController.js
// Thin HTTP layer. All logic lives in doctorService.

const asyncHandler = require('../utils/asyncHandler');
const doctorService = require('../services/doctorService');

const list = asyncHandler(async (req, res) => {
  const { data, pagination } = await doctorService.listDoctors({
    q: req.query.q,
    clinic: req.query.clinic,
    specialty: req.query.specialty,
    page: req.query.page,
    limit: req.query.limit,
  });
  res.status(200).json({ status: 'ok', data, pagination });
});

const getById = asyncHandler(async (req, res) => {
  const doctor = await doctorService.getDoctorById(req.params.id);
  res.status(200).json({ status: 'ok', doctor });
});

module.exports = { list, getById };
