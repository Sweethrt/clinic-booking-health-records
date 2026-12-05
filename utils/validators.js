// utils/validators.js
// Request body validators.

const { SPECIALTIES, WEEKDAYS } = require('../config/constants');
const { HHMM_RE } = require('./timeUtils');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;

function isNonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ---- Phase 3 (patient) ----

function validateRegistration(body) {
  const errors = [];
  if (!isNonEmptyString(body.fullName) || body.fullName.trim().length < 2) {
    errors.push({ field: 'fullName', message: 'Full name must be at least 2 characters.' });
  } else if (body.fullName.trim().length > 100) {
    errors.push({ field: 'fullName', message: 'Full name must be at most 100 characters.' });
  }
  if (!isNonEmptyString(body.email) || !EMAIL_RE.test(body.email)) {
    errors.push({ field: 'email', message: 'A valid email address is required.' });
  }
  if (!isNonEmptyString(body.phone) || !PHONE_RE.test(body.phone)) {
    errors.push({ field: 'phone', message: 'A valid phone number is required.' });
  }
  if (typeof body.password !== 'string' || body.password.length < 8) {
    errors.push({ field: 'password', message: 'Password must be at least 8 characters.' });
  } else if (body.password.length > 128) {
    errors.push({ field: 'password', message: 'Password must be at most 128 characters.' });
  }
  return errors;
}

function validateLogin(body) {
  const errors = [];
  if (!isNonEmptyString(body.email) || !EMAIL_RE.test(body.email)) {
    errors.push({ field: 'email', message: 'A valid email address is required.' });
  }
  if (typeof body.password !== 'string' || body.password.length === 0) {
    errors.push({ field: 'password', message: 'Password is required.' });
  }
  return errors;
}

function validateProfileUpdate(body) {
  const errors = [];
  if (body.fullName !== undefined) {
    if (!isNonEmptyString(body.fullName) || body.fullName.trim().length < 2) {
      errors.push({ field: 'fullName', message: 'Full name must be at least 2 characters.' });
    } else if (body.fullName.trim().length > 100) {
      errors.push({ field: 'fullName', message: 'Full name must be at most 100 characters.' });
    }
  }
  if (body.phone !== undefined) {
    if (!isNonEmptyString(body.phone) || !PHONE_RE.test(body.phone)) {
      errors.push({ field: 'phone', message: 'A valid phone number is required.' });
    }
  }
  if (body.dateOfBirth !== undefined && body.dateOfBirth !== null) {
    const d = new Date(body.dateOfBirth);
    if (Number.isNaN(d.getTime())) {
      errors.push({ field: 'dateOfBirth', message: 'Date of birth must be a valid date.' });
    } else if (d > new Date()) {
      errors.push({ field: 'dateOfBirth', message: 'Date of birth cannot be in the future.' });
    }
  }
  return errors;
}

// ---- Phase 8 (admin: doctors) ----

function validateAdminDoctorCreate(body) {
  const errors = [];
  if (!isNonEmptyString(body.fullName) || body.fullName.trim().length < 3) {
    errors.push({ field: 'fullName', message: 'Doctor full name must be at least 3 characters.' });
  } else if (body.fullName.trim().length > 120) {
    errors.push({ field: 'fullName', message: 'Doctor full name must be at most 120 characters.' });
  }
  if (!isNonEmptyString(body.specialty) || !SPECIALTIES.includes(body.specialty)) {
    errors.push({ field: 'specialty', message: `Specialty must be one of: ${SPECIALTIES.join(', ')}.` });
  }
  if (body.email !== undefined && body.email !== '') {
    if (!EMAIL_RE.test(body.email)) {
      errors.push({ field: 'email', message: 'Email must be a valid email address.' });
    }
  }
  if (body.phone !== undefined && body.phone !== '') {
    if (!PHONE_RE.test(body.phone)) {
      errors.push({ field: 'phone', message: 'Phone must be a valid phone number.' });
    }
  }
  if (body.bio !== undefined && body.bio !== '') {
    if (typeof body.bio !== 'string' || body.bio.length > 1000) {
      errors.push({ field: 'bio', message: 'Bio must be a string of at most 1000 characters.' });
    }
  }
  if (body.consultationDurationMinutes !== undefined) {
    const d = Number(body.consultationDurationMinutes);
    if (!Number.isInteger(d) || d < 10 || d > 120) {
      errors.push({ field: 'consultationDurationMinutes', message: 'Consultation duration must be an integer between 10 and 120 minutes.' });
    }
  }
  return errors;
}

function validateAdminDoctorUpdate(body) {
  // All fields optional — same checks as create but only for present fields.
  const errors = [];
  if (body.fullName !== undefined) {
    if (!isNonEmptyString(body.fullName) || body.fullName.trim().length < 3) {
      errors.push({ field: 'fullName', message: 'Doctor full name must be at least 3 characters.' });
    }
  }
  if (body.specialty !== undefined) {
    if (!SPECIALTIES.includes(body.specialty)) {
      errors.push({ field: 'specialty', message: `Specialty must be one of: ${SPECIALTIES.join(', ')}.` });
    }
  }
  if (body.email !== undefined && body.email !== '') {
    if (!EMAIL_RE.test(body.email)) {
      errors.push({ field: 'email', message: 'Email must be a valid email address.' });
    }
  }
  if (body.phone !== undefined && body.phone !== '') {
    if (!PHONE_RE.test(body.phone)) {
      errors.push({ field: 'phone', message: 'Phone must be a valid phone number.' });
    }
  }
  if (body.bio !== undefined) {
    if (typeof body.bio !== 'string' || body.bio.length > 1000) {
      errors.push({ field: 'bio', message: 'Bio must be a string of at most 1000 characters.' });
    }
  }
  if (body.consultationDurationMinutes !== undefined) {
    const d = Number(body.consultationDurationMinutes);
    if (!Number.isInteger(d) || d < 10 || d > 120) {
      errors.push({ field: 'consultationDurationMinutes', message: 'Consultation duration must be an integer between 10 and 120 minutes.' });
    }
  }
  return errors;
}

// ---- Phase 8 (admin: schedules) ----

function validateAdminScheduleCreate(body) {
  const errors = [];
  if (!isNonEmptyString(body.weekday) || !WEEKDAYS.includes(body.weekday)) {
    errors.push({ field: 'weekday', message: `Weekday must be one of: ${WEEKDAYS.join(', ')}.` });
  }
  if (!isNonEmptyString(body.startTime) || !HHMM_RE.test(body.startTime)) {
    errors.push({ field: 'startTime', message: 'startTime must be HH:MM (24h).' });
  }
  if (!isNonEmptyString(body.endTime) || !HHMM_RE.test(body.endTime)) {
    errors.push({ field: 'endTime', message: 'endTime must be HH:MM (24h).' });
  }
  if (!errors.some((e) => e.field === 'startTime' || e.field === 'endTime')) {
    if (body.endTime <= body.startTime) {
      errors.push({ field: 'endTime', message: 'endTime must be after startTime.' });
    }
  }
  return errors;
}

module.exports = {
  validateRegistration,
  validateLogin,
  validateProfileUpdate,
  validateAdminDoctorCreate,
  validateAdminDoctorUpdate,
  validateAdminScheduleCreate,
  escapeRegex,
};
