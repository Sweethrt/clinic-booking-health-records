// middleware/authRequired.js
// Verifies the session cookie, loads the user, and attaches req.user.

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
      // Explicit algorithms: reject any token not signed with HS256.
      // Prevents algorithm-confusion attacks where a malicious client
      // crafts a token with alg=none or alg=RS256 expecting the server to
      // treat the shared secret as a public key.
      payload = jwt.verify(token, process.env.JWT_SECRET, {
        algorithms: ['HS256'],
      });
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
