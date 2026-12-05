// middleware/requireRole.js
// Role gate. Use AFTER authRequired in the route chain.
// Example: router.get('/admin-only', authRequired, requireRole(ROLES.CLINIC_ADMIN), ...)

const ApiError = require('../utils/apiError');

function requireRole(...allowed) {
  return function roleGate(req, res, next) {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!allowed.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to do this.'));
    }
    next();
  };
}

module.exports = requireRole;
