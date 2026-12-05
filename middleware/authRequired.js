// middleware/authRequired.js
// Verifies the session cookie, loads the user, and attaches req.user.
// On any failure the request is rejected with 401 — never let it fall
// through to a controller.

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/apiError');

const COOKIE_NAME = 'clearslot_token';

async function authRequired(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
      return next(new ApiError(401, 'Authentication required.'));
    }

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      const msg = err.name === 'TokenExpiredError'
        ? 'Session expired. Please log in again.'
        : 'Invalid session. Please log in again.';
      return next(new ApiError(401, msg));
    }

    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      return next(new ApiError(401, 'Account not found or inactive.'));
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { authRequired, COOKIE_NAME };
