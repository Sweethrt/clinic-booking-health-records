// services/clinicService.js
// Read-only queries for the public directory. No writes here.
// Admin create/update lives in Phase 8.

const mongoose = require('mongoose');
const Clinic = require('../models/Clinic');
const Doctor = require('../models/Doctor');
const ApiError = require('../utils/apiError');
const { escapeRegex } = require('../utils/validators');

function normalizePaging(page, limit) {
  const p = Math.max(1, Math.floor(Number(page)) || 1);
  const l = Math.min(50, Math.max(1, Math.floor(Number(limit)) || 20));
  return { page: p, limit: l };
}

async function listClinics({ q, city, specialty, page, limit }) {
  const paging = normalizePaging(page, limit);
  const filter = { isActive: true };

  if (typeof city === 'string' && city.trim()) {
    filter.city = city.trim();
  }

  if (typeof specialty === 'string' && specialty.trim()) {
    // Array containment — clinic has this specialty anywhere in its list.
    filter.specialties = specialty.trim();
  }

  if (typeof q === 'string' && q.trim()) {
    // Partial match across the searchable fields. Text index remains in
    // place for Phase 18 optimization at scale; regex here handles
    // prefixes like "lag" → "Lagos" which $text cannot.
    const escaped = escapeRegex(q.trim());
    filter.$or = [
      { name: { $regex: escaped, $options: 'i' } },
      { area: { $regex: escaped, $options: 'i' } },
      { city: { $regex: escaped, $options: 'i' } },
      { description: { $regex: escaped, $options: 'i' } },
      { specialties: { $regex: escaped, $options: 'i' } },
    ];
  }

  const skip = (paging.page - 1) * paging.limit;
  const [data, total] = await Promise.all([
    Clinic.find(filter).sort({ name: 1 }).skip(skip).limit(paging.limit).lean(),
    Clinic.countDocuments(filter),
  ]);

  return {
    data,
    pagination: {
      page: paging.page,
      limit: paging.limit,
      total,
      pages: Math.max(1, Math.ceil(total / paging.limit)),
    },
  };
}

async function getClinicById(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(404, 'Clinic not found.');
  }
  const clinic = await Clinic.findOne({ _id: id, isActive: true }).lean();
  if (!clinic) throw new ApiError(404, 'Clinic not found.');

  const doctors = await Doctor.find({ clinic: id, isActive: true })
    .sort({ fullName: 1 })
    .lean();

  return { ...clinic, doctors };
}

async function getFilterOptions() {
  const [cities, specialties] = await Promise.all([
    Clinic.distinct('city', { isActive: true }),
    Clinic.distinct('specialties', { isActive: true }),
  ]);
  return {
    cities: cities.filter(Boolean).sort(),
    specialties: specialties.filter(Boolean).sort(),
  };
}

module.exports = { listClinics, getClinicById, getFilterOptions };
