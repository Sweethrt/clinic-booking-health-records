// models/Appointment.js
// A patient's booking with a doctor at a specific start time.

const mongoose = require('mongoose');
const { baseSchemaOptions } = require('../utils/schemaOptions');

const STATUS = Object.freeze({
  CONFIRMED: 'confirmed',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
});

const statusHistorySchema = new mongoose.Schema(
  {
    // NOTE: No enum here. This allows us to log actions like 'notes_updated'
    // without breaking the schema, while the main `status` field below
    // remains strictly capped to CONFIRMED, COMPLETED, CANCELLED.
    status: { type: String, required: true },
    at: { type: Date, required: true, default: Date.now },
    action: { type: String, default: 'created' },
    by: { type: String, enum: ['patient', 'clinic_admin', 'system'], default: 'system' },
  },
  { _id: false }
);

const adminNotesSchema = new mongoose.Schema(
  {
    text: { type: String, trim: true, maxlength: [1000, 'Note is too long (max 1000).'], default: '' },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    authorName: { type: String, default: '' },
    updatedAt: { type: Date, default: null },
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
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    clinic: { type: mongoose.Schema.Types.ObjectId, ref: 'Clinic', required: true },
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

    adminNotes: { type: adminNotesSchema, default: () => ({}) },

    statusHistory: { type: [statusHistorySchema], default: [] },

    cancelledAt: { type: Date, default: null },
    cancelledBy: { type: String, enum: ['patient', 'clinic_admin', null], default: null },
    cancellationReason: { type: String, trim: true, maxlength: 200, default: '' },
  },
  baseSchemaOptions('appointments')
);

appointmentSchema.index(
  { doctor: 1, startAt: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'confirmed' },
    name: 'appointment_doctor_start_confirmed_unique',
  }
);

appointmentSchema.index({ patient: 1, startAt: -1 }, { name: 'appointment_patient_start_desc' });
appointmentSchema.index({ clinic: 1, status: 1, startAt: 1 }, { name: 'appointment_clinic_status_start' });
appointmentSchema.index({ patient: 1, startAt: 1, endAt: 1 }, { name: 'appointment_patient_overlap_check' });

module.exports = mongoose.model('Appointment', appointmentSchema);
module.exports.STATUS = STATUS;
