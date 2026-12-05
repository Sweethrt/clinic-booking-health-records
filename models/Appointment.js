// models/Appointment.js
// A patient's booking with a doctor at a specific start time.
//
// The critical design decision lives in the partial unique index at the
// bottom of this file — read the comment there before changing anything.
//
// Brief scope notes:
// - No real medical records, diagnoses, or prescriptions are stored.
// - The optional `notes` field is for non-clinical context only (e.g.
//   "first visit", "coming with my daughter"). It is capped at 500 chars
//   and is user-supplied, never a clinician's note. Epic 6 will add a
//   richer, still non-clinical notes view for clinic admins.

const mongoose = require('mongoose');
const { baseSchemaOptions } = require('../utils/schemaOptions');

const STATUS = Object.freeze({
  CONFIRMED: 'confirmed',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
});

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: Object.values(STATUS), required: true },
    at: { type: Date, required: true, default: Date.now },
    action: { type: String, default: 'created' }, // created | rescheduled | cancelled | completed
    by: { type: String, enum: ['patient', 'clinic_admin', 'system'], default: 'system' },
  },
  { _id: false }
);

const appointmentSchema = new mongoose.Schema(
  {
    reference: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^CS-[A-Z0-9]{8}$/, 'Invalid booking reference format.'],
    },

    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient is required.'],
    },

    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Doctor is required.'],
    },

    clinic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Clinic',
      required: [true, 'Clinic is required.'],
    },

    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    durationMinutes: { type: Number, required: true, min: 10, max: 120 },

    status: {
      type: String,
      enum: Object.values(STATUS),
      default: STATUS.CONFIRMED,
      required: true,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes must be at most 500 characters.'],
      default: '',
    },

    statusHistory: { type: [statusHistorySchema], default: [] },

    cancelledAt: { type: Date, default: null },
    cancelledBy: { type: String, enum: ['patient', 'clinic_admin', null], default: null },
    cancellationReason: { type: String, trim: true, maxlength: 200, default: '' },
  },
  baseSchemaOptions('appointments')
);

// ---- Indexes ----

// 🔑 THE double-booking defense.
//
// A unique compound index on (doctor, startAt) filtered to `status: 'confirmed'`:
//   • Two concurrent inserts for the same doctor + startAt cannot both succeed.
//     The second throws E11000 at the storage engine level.
//   • When a booking is cancelled or completed, its status changes and the
//     document drops out of this partial index — the slot is instantly free
//     for another booking. No explicit "release slot" code needed.
//   • The partial filter is essential: without it, historical (cancelled)
//     appointments would permanently block slots, and appointment history
//     would clutter the index with entries that do not block anything.
//
// If you ever add a new "active" status, add it to the partial filter, or
// the index will silently stop protecting that state.
appointmentSchema.index(
  { doctor: 1, startAt: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'confirmed' },
    name: 'appointment_doctor_start_confirmed_unique',
  }
);

// Patient's own appointment list — dashboard, "mine" endpoint.
appointmentSchema.index(
  { patient: 1, startAt: -1 },
  { name: 'appointment_patient_start_desc' }
);

// Phase 8 admin: "all confirmed appointments at my clinic, by date".
appointmentSchema.index(
  { clinic: 1, status: 1, startAt: 1 },
  { name: 'appointment_clinic_status_start' }
);

// Patient self-conflict check (same patient, overlapping time).
// Not unique — a patient MAY have completed/cancelled overlapping history.
appointmentSchema.index(
  { patient: 1, startAt: 1, endAt: 1 },
  { name: 'appointment_patient_overlap_check' }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
module.exports.STATUS = STATUS;
