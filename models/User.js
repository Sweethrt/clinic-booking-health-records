// models/User.js
// Users are patients or clinic administrators. Doctors are NOT users —
// they are managed by clinic admins and get their own model in Phase 4.
//
// Phase 2 declares the schema and indexes. Phase 3 adds password hashing,
// validation, and role-specific rules at the controller layer.

const mongoose = require('mongoose');
const { baseSchemaOptions } = require('../utils/schemaOptions');
const { ROLES } = require('../config/constants');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required.'],
      trim: true,
      minlength: [2, 'Full name is too short.'],
      maxlength: [100, 'Full name is too long.'],
    },

    email: {
      type: String,
      required: [true, 'Email is required.'],
      // unique: true creates a MongoDB unique index on the email field.
      // Auto-named `email_1` by Mongoose. This index is the primary
      // defense against duplicate accounts under concurrency.
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_RE, 'Please provide a valid email address.'],
    },

    phone: {
      type: String,
      required: [true, 'Phone number is required.'],
      trim: true,
      match: [PHONE_RE, 'Please provide a valid phone number.'],
    },

    // Populated by Phase 3. Never selected by default so it cannot leak
    // into API responses even if a route forgets to exclude it.
    passwordHash: {
      type: String,
      select: false,
    },

    dateOfBirth: {
      type: Date,
      // Optional at signup; the profile page lets patients add it later.
    },

    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.PATIENT,
      required: true,
    },

    // Only clinic administrators reference a clinic.
    clinic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Clinic',
      default: null,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  baseSchemaOptions('users')
);

// ---- Indexes ----
// The unique index on `email` is created automatically from `unique: true`
// above (auto-named `email_1`). Do NOT also declare an explicit
// `userSchema.index({ email: 1 }, ...)` — MongoDB rejects a second index
// on the same field with a different name.
//
// Non-unique indexes below are additive and safe to declare explicitly.

// Sparse index — only clinic_admin users have a non-null `clinic`.
// Phase 8 (admin dashboards) relies on this for clinic-scoped queries.
userSchema.index({ clinic: 1 }, { sparse: true, name: 'user_clinic_sparse' });

// Role lookups are common (e.g. "find all admins") — cheap to index.
userSchema.index({ role: 1 }, { name: 'user_role' });

module.exports = mongoose.model('User', userSchema);
