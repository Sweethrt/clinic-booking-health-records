// models/Doctor.js
// A fictional doctor attached to exactly one clinic.
// Doctors are NOT users — they do not log in. Clinic admins manage them
// on their behalf (Phase 8). This keeps the auth model simple and matches
// how the brief describes the product.

const mongoose = require('mongoose');
const { baseSchemaOptions } = require('../utils/schemaOptions');
const { SPECIALTIES } = require('../config/constants');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;

const doctorSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Doctor full name is required.'],
      trim: true,
      minlength: [3, 'Doctor full name is too short.'],
      maxlength: [120, 'Doctor full name is too long.'],
    },

    specialty: {
      type: String,
      required: [true, 'Specialty is required.'],
      enum: SPECIALTIES,
    },

    bio: {
      type: String,
      trim: true,
      maxlength: [1000, 'Bio is too long.'],
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [EMAIL_RE, 'Please provide a valid email address.'],
    },

    phone: {
      type: String,
      trim: true,
      match: [PHONE_RE, 'Please provide a valid phone number.'],
    },

    clinic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Clinic',
      required: [true, 'Doctor must belong to a clinic.'],
    },

    consultationDurationMinutes: {
      type: Number,
      default: 30,
      min: [10, 'Consultation must be at least 10 minutes.'],
      max: [120, 'Consultation must be at most 120 minutes.'],
    },

    // Fictional demo rating — never sourced from real reviews.
    rating: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },

    isActive: { type: Boolean, default: true },
    isVerified: { type: Boolean, default: false },
  },
  baseSchemaOptions('doctors')
);

// ---- Indexes ----
// No single-field indexes here on purpose. Compound indexes below cover
// every query in Phase 4 and Phase 5; adding `index: true` on a field
// alongside a compound index would create a redundant single-field index.
// (This was the exact bug fixed in Phase 3 on User.email.)

// Phase 4's "doctors at clinic X, active only, sorted by name" query.
doctorSchema.index({ clinic: 1, isActive: 1 }, { name: 'doctor_clinic_active' });

// Phase 4's "doctors with specialty Y, active only" query.
doctorSchema.index({ specialty: 1, isActive: 1 }, { name: 'doctor_specialty_active' });

module.exports = mongoose.model('Doctor', doctorSchema);

