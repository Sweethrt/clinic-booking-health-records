// models/Schedule.js
// A recurring weekly availability block for one doctor.
//
// Example: "Dr. Nwosu works Monday 09:00-13:00 and 14:00-17:00"
// is stored as TWO Schedule documents:
//   { doctor, clinic, weekday: 'monday', startTime: '09:00', endTime: '13:00' }
//   { doctor, clinic, weekday: 'monday', startTime: '14:00', endTime: '17:00' }
//
// Overlapping blocks for the same doctor/weekday are rejected at the service
// layer (see scheduleService.assertNoOverlap) to guarantee unique slots.
//
// Note: `clinic` is denormalized from Doctor for Phase 8 admin queries
// ("show me all schedule blocks at my clinic"). If a doctor ever moved
// clinics, all their schedules would need to move too — out of MVP scope.

const mongoose = require('mongoose');
const { baseSchemaOptions } = require('../utils/schemaOptions');
const { WEEKDAYS } = require('../config/constants');
const { HHMM_RE } = require('../utils/timeUtils');

const scheduleSchema = new mongoose.Schema(
  {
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
    weekday: {
      type: String,
      required: [true, 'Weekday is required.'],
      enum: WEEKDAYS,
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required.'],
      match: [HHMM_RE, 'Start time must be HH:MM (24h).'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required.'],
      match: [HHMM_RE, 'End time must be HH:MM (24h).'],
    },
    isActive: { type: Boolean, default: true },
  },
  baseSchemaOptions('schedules')
);

// ---- Indexes ----
// The query behind every availability call is: "active schedules for
// doctor X on weekday Y". This compound index covers it exactly.
scheduleSchema.index(
  { doctor: 1, weekday: 1, isActive: 1 },
  { name: 'schedule_doctor_weekday_active' }
);

// Phase 8 admin query: "all active schedules at clinic Z".
scheduleSchema.index(
  { clinic: 1, isActive: 1 },
  { name: 'schedule_clinic_active' }
);

// ---- Validation ----
// startTime < endTime is enforced at the service layer (needs HH:MM parsing).
// Overlap prevention is also at the service layer (needs a query).

module.exports = mongoose.model('Schedule', scheduleSchema);
