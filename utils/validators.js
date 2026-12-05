// utils/validators.js
// Hand-rolled request body validators + shared helpers.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;

function isNonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

// Escape a user-supplied string so it can be safely used inside a RegExp
// without matching RegExp metacharacters. Prevents ReDoS via patterns like
// `(a+)+$`. Used by Phase 4's clinic/doctor search.
function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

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

module.exports = { validateRegistration, validateLogin, validateProfileUpdate, escapeRegex };
