// services/doctorService.js
// Read-only queries for the public directory.
// Phase 8 adds admin doctor create/update under a different service.

const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const ApiError = require('../utils/apiError');
const { escapeRegex } = require('../utils/validators');
const { SPECIALTIES } = require('../config/constants');

function normalizePaging(page, limit) {
  const p = Math.max(1, Math.floor(Number(page)) || 1);
  const l = Math.min(50, Math.max(1, Math.floor(Number(limit)) || 20));
  return { page: p, limit: l };
}

async function listDoctors({ q, clinic, specialty, page, limit }) {
  const paging = normalizePaging(page, limit);
  const filter = { isActive: true };

  if (typeof clinic === 'string' && clinic.trim()) {
    // If the caller sends a bad ObjectId, return empty — not a 400.
    // Filters should degrade gracefully for frontend dropdowns.
    if (!mongoose.isValidObjectId(clinic.trim())) {
      return {
        data: [],
        pagination: { page: paging.page, limit: paging.limit, total: 0, pages: 1 },
      };
    }
    filter.clinic = clinic.trim();
  }

  if (typeof specialty === 'string' && specialty.trim()) {
    if (!SPECIALTIES.includes(specialty.trim())) {
      return {
        data: [],
        pagination: { page: paging.page, limit: paging.limit, total: 0, pages: 1 },
      };
    }
    filter.specialty = specialty.trim();
  }

  if (typeof q === 'string' && q.trim()) {
    const escaped = escapeRegex(q.trim());
    filter.$or = [
      { fullName: { $regex: escaped, $options: 'i' } },
      { bio: { $regex: escaped, $options: 'i' } },
    ];
  }

  const skip = (paging.page - 1) * paging.limit;
  const [data, total] = await Promise.all([
    Doctor.find(filter)
      .populate('clinic', 'name area city')
      .sort({ fullName: 1 })
      .skip(skip)
      .limit(paging.limit)
      .lean(),
    Doctor.countDocuments(filter),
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

async function getDoctorById(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(404, 'Doctor not found.');
  }
  const doctor = await Doctor.findOne({ _id: id, isActive: true })
    .populate('clinic', 'name area city address phone')
    .lean();
  if (!doctor) throw new ApiError(404, 'Doctor not found.');
  return doctor;
}

module.exports = { listDoctors, getDoctorById };
