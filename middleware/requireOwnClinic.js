// middleware/requireOwnClinic.js
// Attaches `req.adminClinicId` from the authenticated user's `clinic` field.
// Must run AFTER authRequired and requireRole(CLINIC_ADMIN).
//
// Services downstream use `req.adminClinicId` as a filter on EVERY query —
// this is the single source of truth for "which clinic can this admin touch".
// Never trust req.body.clinic, req.query.clinicId, or any client input for
// this value.

const ApiError = require('../utils/apiError');

function requireOwnClinic(req, res, next) {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }
  if (!req.user.clinic) {
    return next(new ApiError(403, 'Your account is not linked to a clinic. Contact support.'));
  }
  req.adminClinicId = req.user.clinic;
  next();
}

module.exports = requireOwnClinic;
