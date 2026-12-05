// controllers/authController.js
// Thin layer between HTTP and authService. Sets/clears the session cookie.
//
// IMPORTANT: the JWT token is NEVER included in the JSON response.
// It lives only in the httpOnly cookie. This is what makes Phase 15's
// "no private data cached" rule achievable — a service worker cannot
// read httpOnly cookies, so no session material can ever land in the cache.

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/apiError');
const authService = require('../services/authService');
const { COOKIE_NAME } = require('../middleware/authRequired');
const { validateRegistration, validateLogin } = require('../utils/validators');

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function cookieOptions() {
  return {
    httpOnly: true,
    // secure:true requires HTTPS. We disable it on localhost so cookies
    // flow during development. On Render (production) it is enabled.
    secure: process.env.NODE_ENV === 'production',
    // sameSite=lax blocks cross-site POST cookies while allowing top-level
    // navigation. This is the recommended default for auth cookies.
    sameSite: 'lax',
    maxAge: SEVEN_DAYS_MS,
    path: '/',
  };
}

const register = asyncHandler(async (req, res) => {
  const errors = validateRegistration(req.body || {});
  if (errors.length > 0) throw new ApiError(422, 'Validation failed.', errors);

  const { user, token } = await authService.register(req.body);
  res.cookie(COOKIE_NAME, token, cookieOptions());
  res.status(201).json({ status: 'ok', user });
});

const login = asyncHandler(async (req, res) => {
  const errors = validateLogin(req.body || {});
  if (errors.length > 0) throw new ApiError(422, 'Validation failed.', errors);

  const { user, token } = await authService.login(req.body);
  res.cookie(COOKIE_NAME, token, cookieOptions());
  res.status(200).json({ status: 'ok', user });
});

const logout = asyncHandler(async (req, res) => {
  // No authRequired on this route — logout must always succeed so an
  // expired session can still be cleaned up.
  res.clearCookie(COOKIE_NAME, { path: '/' });
  res.status(200).json({ status: 'ok', message: 'Logged out.' });
});

const me = asyncHandler(async (req, res) => {
  res.status(200).json({ status: 'ok', user: authService.publicUser(req.user) });
});

module.exports = { register, login, logout, me };
