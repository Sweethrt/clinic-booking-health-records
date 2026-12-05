// services/patientService.js
// Profile read/update. Scope is deliberately narrow: only fullName, phone,
// dateOfBirth are updatable. Email changes, role changes, and password
// changes are NOT part of this endpoint — they require their own flows
// (email change needs verification; password change needs current-password
// confirmation). Those are out of MVP scope.

const User = require('../models/User');
const ApiError = require('../utils/apiError');
const { publicUser } = require('./authService');

const UPDATABLE_FIELDS = ['fullName', 'phone', 'dateOfBirth'];

async function getProfile(userId) {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'Patient not found.');
  return publicUser(user);
}

async function updateProfile(userId, updates) {
  const sanitized = {};
  for (const key of UPDATABLE_FIELDS) {
    if (updates[key] !== undefined) sanitized[key] = updates[key];
  }

  if (Object.keys(sanitized).length === 0) {
    throw new ApiError(422, 'No updatable fields provided.', []);
  }

  const user = await User.findByIdAndUpdate(userId, sanitized, {
    new: true,
    runValidators: true,
  });
  if (!user) throw new ApiError(404, 'Patient not found.');
  return publicUser(user);
}

module.exports = { getProfile, updateProfile };
