// services/authService.js
// All password hashing and token issuance lives here.
// The controller stays thin — it validates input, calls this service,
// and sets the cookie.

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const { ROLES } = require('../config/constants');

const BCRYPT_ROUNDS = 10; // ~100ms per hash on 2024 hardware — good UX/security trade-off
const TOKEN_TTL = '7d';

async function hashPassword(plain) {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

async function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

function issueToken(user) {
  // `sub` = subject (user id), `role` is also encoded so middleware can
  // short-circuit some checks. It is re-verified against the DB on every
  // request via authRequired, so a stale role in a token cannot grant
  // access on its own.
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: TOKEN_TTL }
  );
}

// The shape returned to clients. Never includes passwordHash (the schema
// also strips it, but being explicit here documents intent).
function publicUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    dateOfBirth: user.dateOfBirth,
    role: user.role,
    clinic: user.clinic,
    createdAt: user.createdAt,
  };
}

async function register({ fullName, email, phone, password }) {
  const normalizedEmail = email.toLowerCase();

  // Fast path — reject before hashing to save CPU on obvious duplicates.
  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await hashPassword(password);

  let user;
  try {
    user = await User.create({
      fullName,
      email: normalizedEmail,
      phone,
      passwordHash,
      role: ROLES.PATIENT,
    });
  } catch (err) {
    // Race condition: two simultaneous registrations passed the pre-check.
    // The unique index on `email` rejects the second. Translate to 409.
    if (err.code === 11000) {
      throw new ApiError(409, 'An account with this email already exists.');
    }
    throw err;
  }

  return { user: publicUser(user), token: issueToken(user) };
}

async function login({ email, password }) {
  // passwordHash is select:false on the schema — must opt in explicitly.
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

  // Constant message regardless of which check failed — prevents user
  // enumeration (attacker cannot tell if email exists).
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  return { user: publicUser(user), token: issueToken(user) };
}

module.exports = { hashPassword, verifyPassword, issueToken, publicUser, register, login };
