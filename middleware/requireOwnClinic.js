const ApiError = require('../utils/apiError');
const { ROLES } = require('../config/constants');

function requireOwnClinic(req, res, next) {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }

  // Super Admins can see everything. We set adminClinicId to null as a flag.
  if (req.user.role === ROLES.SUPER_ADMIN) {
    req.adminClinicId = null;
    return next();
  }

  // Standard Clinic Admins must belong to a clinic.
  if (!req.user.clinic) {
    return next(new ApiError(403, 'Your account is not linked to a clinic. Contact support.'));
  }
  
  req.adminClinicId = req.user.clinic;
  next();
}

module.exports = requireOwnClinic;
