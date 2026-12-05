// services/adminDoctorService.js
// Every function takes `adminClinicId` as its first argument. That value
// ALWAYS comes from req.adminClinicId (set by requireOwnClinic from the
// authenticated user's session), never from the request body.
//
// Cross-clinic attempts return 404 — never 403 — so an admin cannot
// enumerate other clinics' doctors by probing IDs.

const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const ApiError = require('../utils/apiError');
const { escapeRegex } = require('../utils/validators');

// Fields the admin can update. `clinic` is intentionally absent — it comes
// from the admin's own session and cannot be changed via the API.
const UPDATABLE = [
  'fullName', 'specialty', 'bio', 'email', 'phone',
  'consultationDurationMinutes', 'rating', 'ratingCount',
];

function pickUpdatable(body) {
  const out = {};
  for (const k of UPDATABLE) {
    if (body[k] !== undefined) out[k] = body[k];
  }
  return out;
}

async function createDoctor(adminClinicId, data) {
  return Doctor.create({
    fullName: data.fullName,
    specialty: data.specialty,
    bio: data.bio || '',
    email: data.email || undefined,
    phone: data.phone || undefined,
    consultationDurationMinutes: data.consultationDurationMinutes || 30,
    clinic: adminClinicId,
    rating: 0,
    ratingCount: 0,
  });
}

async function listDoctors(adminClinicId, { q, specialty, active } = {}) {
  const filter = { clinic: adminClinicId };
  if (active === 'true') filter.isActive = true;
  else if (active === 'false') filter.isActive = false;

  if (specialty) filter.specialty = specialty;
  if (q) {
    const rx = escapeRegex(q.trim());
    filter.$or = [
      { fullName: { $regex: rx, $options: 'i' } },
      { specialty: { $regex: rx, $options: 'i' } },
      { bio: { $regex: rx, $options: 'i' } },
    ];
  }

  return Doctor.find(filter).sort({ fullName: 1 }).lean();
}

async function getDoctor(adminClinicId, doctorId) {
  if (!mongoose.isValidObjectId(doctorId)) throw new ApiError(404, 'Doctor not found.');
  const doc = await Doctor.findOne({ _id: doctorId, clinic: adminClinicId }).lean();
  if (!doc) throw new ApiError(404, 'Doctor not found.');
  return doc;
}

async function updateDoctor(adminClinicId, doctorId, body) {
  if (!mongoose.isValidObjectId(doctorId)) throw new ApiError(404, 'Doctor not found.');
  const updates = pickUpdatable(body);
  if (Object.keys(updates).length === 0) {
    throw new ApiError(422, 'No updatable fields provided.');
  }
  const doc = await Doctor.findOneAndUpdate(
    { _id: doctorId, clinic: adminClinicId },
    updates,
    { new: true, runValidators: true }
  ).lean();
  if (!doc) throw new ApiError(404, 'Doctor not found.');
  return doc;
}

async function deactivateDoctor(adminClinicId, doctorId) {
  if (!mongoose.isValidObjectId(doctorId)) throw new ApiError(404, 'Doctor not found.');
  const doctor = await Doctor.findOne({ _id: doctorId, clinic: adminClinicId });
  if (!doctor) throw new ApiError(404, 'Doctor not found.');

  // Block removal if the doctor has upcoming confirmed appointments.
  // The brief's "protect against accidental data loss" rule applies to
  // schedules and doctors alike.
  const upcoming = await Appointment.countDocuments({
    doctor: doctor._id,
    status: 'confirmed',
    startAt: { $gt: new Date() },
  });
  if (upcoming > 0) {
    throw new ApiError(
      409,
      `Cannot remove this doctor: ${upcoming} upcoming confirmed appointment(s). Cancel or complete them first.`
    );
  }

  doctor.isActive = false;
  await doctor.save();
  return doctor.toObject();
}

async function reactivateDoctor(adminClinicId, doctorId) {
  if (!mongoose.isValidObjectId(doctorId)) throw new ApiError(404, 'Doctor not found.');
  const doc = await Doctor.findOneAndUpdate(
    { _id: doctorId, clinic: adminClinicId },
    { isActive: true },
    { new: true }
  ).lean();
  if (!doc) throw new ApiError(404, 'Doctor not found.');
  return doc;
}

module.exports = {
  createDoctor,
  listDoctors,
  getDoctor,
  updateDoctor,
  deactivateDoctor,
  reactivateDoctor,
};
