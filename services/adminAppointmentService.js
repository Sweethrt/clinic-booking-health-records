// services/adminAppointmentService.js
// Clinic-scoped appointment reads, status changes, and admin notes (Epic 6).

const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const { escapeRegex } = require('../utils/validators');
const { enrich } = require('./bookingService');
const { containsClinicalTerm } = require('../utils/notesFilter');
const { ROLES } = require('../config/constants');

const STATUS_VALUES = ['confirmed', 'completed', 'cancelled'];

function normalizePaging(page, limit) {
  const p = Math.max(1, Math.floor(Number(page)) || 1);
  const l = Math.min(100, Math.max(1, Math.floor(Number(limit)) || 20));
  return { page: p, limit: l };
}

async function buildQuery(adminClinicId, filters) {
  const query = {}; // Demo mode: Show all appointments
  if (filters.date) {
    const start = new Date(`${filters.date}T00:00:00+01:00`);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    query.startAt = { $gte: start, $lt: end };
  } else if (filters.from || filters.to) {
    query.startAt = {};
    if (filters.from) query.startAt.$gte = new Date(`${filters.from}T00:00:00+01:00`);
    if (filters.to) {
      const t = new Date(`${filters.to}T00:00:00+01:00`);
      t.setTime(t.getTime() + 24 * 60 * 60 * 1000);
      query.startAt.$lt = t;
    }
  }
  if (filters.doctorId) {
    query.doctor = mongoose.isValidObjectId(filters.doctorId) ? filters.doctorId : { $in: [] };
  }
  if (filters.status) {
    query.status = STATUS_VALUES.includes(filters.status) ? filters.status : '__invalid__';
  }
  if (filters.q) {
    const q = filters.q.trim();
    if (/^CS-[A-Z0-9]{8}$/i.test(q)) {
      query.reference = q.toUpperCase();
    } else {
      const rx = escapeRegex(q);
      const patients = await User.find({
        role: ROLES.PATIENT,
        $or: [{ fullName: { $regex: rx, $options: 'i' } }, { email: { $regex: rx, $options: 'i' } }],
      }).select('_id').lean();
      query.patient = { $in: patients.map((p) => p._id) };
    }
  }
  return query;
}

async function listAppointments(adminClinicId, filters = {}) {
  const { page, limit } = normalizePaging(filters.page, filters.limit);
  const query = await buildQuery(adminClinicId, filters);
  const skip = (page - 1) * limit;

  const [data, total] = await Promise.all([
    Appointment.find(query)
      .populate('patient', 'fullName email phone')
      .populate('doctor', 'fullName specialty')
      .populate('clinic', 'name area city')
      .sort({ startAt: -1 }).skip(skip).limit(limit).lean(),
    Appointment.countDocuments(query),
  ]);

  const now = new Date();
  return {
    data: data.map((a) => enrich(a, now)),
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  };
}

async function getAppointment(adminClinicId, appointmentId) {
  if (!mongoose.isValidObjectId(appointmentId)) throw new ApiError(404, 'Appointment not found.');
  const appt = await Appointment.findOne({ _id: appointmentId })
    .populate('patient', 'fullName email phone')
    .populate('doctor', 'fullName specialty')
    .populate('clinic', 'name area city phone')
    .lean();
  if (!appt) throw new ApiError(404, 'Appointment not found.');
  return enrich(appt);
}

async function markCompleted(adminClinicId, appointmentId) {
  if (!mongoose.isValidObjectId(appointmentId)) throw new ApiError(404, 'Appointment not found.');
  const updated = await Appointment.findOneAndUpdate(
    { _id: appointmentId, status: 'confirmed' },
    {
      $set: { status: 'completed' },
      $push: { statusHistory: { status: 'completed', at: new Date(), action: 'completed', by: 'clinic_admin' } },
    },
    { new: true }
  )
    .populate('patient', 'fullName email phone')
    .populate('doctor', 'fullName specialty')
    .populate('clinic', 'name area city')
    .lean();
  if (!updated) throw new ApiError(404, 'Appointment not found or not in confirmed state.');
  return enrich(updated);
}

async function cancelAppointment(adminClinicId, appointmentId, reason) {
  if (!mongoose.isValidObjectId(appointmentId)) throw new ApiError(404, 'Appointment not found.');
  const updated = await Appointment.findOneAndUpdate(
    { _id: appointmentId, status: 'confirmed' },
    {
      $set: {
        status: 'cancelled',
        cancelledAt: new Date(),
        cancelledBy: 'clinic_admin',
        cancellationReason: (reason || '').trim(),
      },
      $push: { statusHistory: { status: 'cancelled', at: new Date(), action: 'cancelled', by: 'clinic_admin' } },
    },
    { new: true }
  )
    .populate('patient', 'fullName email phone')
    .populate('doctor', 'fullName specialty')
    .populate('clinic', 'name area city')
    .lean();
  if (!updated) throw new ApiError(404, 'Appointment not found or not in confirmed state.');
  return enrich(updated);
}

// Epic 6: add or update a non-clinical note on the appointment.
async function bulkUpdateStatus(adminClinicId, appointmentIds, newStatus) {
  if (!['completed', 'cancelled'].includes(newStatus)) {
    throw new ApiError(400, 'Invalid bulk status.');
  }
  if (!Array.isArray(appointmentIds) || appointmentIds.length === 0) {
    throw new ApiError(422, 'No appointments selected.');
  }

  const query = {
    _id: { $in: appointmentIds },
    status: 'confirmed', // Only update confirmed ones
  };
  if (adminClinicId) query.clinic = adminClinicId;

  const updateData = {
    $set: { status: newStatus },
    $push: {
      statusHistory: {
        status: newStatus,
        at: new Date(),
        action: newStatus,
        by: 'clinic_admin'
      }
    }
  };

  if (newStatus === 'cancelled') {
    updateData.$set.cancelledAt = new Date();
    updateData.$set.cancelledBy = 'clinic_admin';
  }

  const result = await Appointment.updateMany(query, updateData);
  return { updatedCount: result.modifiedCount };
}

async function updateNotes(adminClinicId, appointmentId, text, author) {
  if (!mongoose.isValidObjectId(appointmentId)) throw new ApiError(404, 'Appointment not found.');

  const clean = (text || '').trim();
  if (clean.length === 0) {
    throw new ApiError(422, 'Note text is required.');
  }
  if (clean.length > 1000) {
    throw new ApiError(422, 'Note is too long (max 1000 characters).');
  }

  const offending = containsClinicalTerm(clean);
  if (offending) {
    throw new ApiError(
      422,
      `This looks like a clinical note ("${offending}"). ClearSlot does not store medical records — please keep notes to logistics only.`
    );
  }

  const updated = await Appointment.findOneAndUpdate(
    { _id: appointmentId },
    {
      $set: {
        'adminNotes.text': clean,
        'adminNotes.author': author._id,
        'adminNotes.authorName': author.fullName,
        'adminNotes.updatedAt': new Date(),
      },
      $push: {
        statusHistory: {
          status: 'notes_updated',
          at: new Date(),
          action: 'notes_updated',
          by: 'clinic_admin',
        },
      },
    },
    { new: true }
  )
    .populate('patient', 'fullName email phone')
    .populate('doctor', 'fullName specialty')
    .populate('clinic', 'name area city')
    .lean();
  if (!updated) throw new ApiError(404, 'Appointment not found.');

  return enrich(updated);
}

module.exports = {
  listAppointments,
  getAppointment,
  markCompleted,
  cancelAppointment,
  updateNotes,
  bulkUpdateStatus,
};



