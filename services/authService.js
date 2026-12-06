// services/authService.js
// Password hashing and token issuance.

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const { ROLES } = require('../config/constants');

const BCRYPT_ROUNDS = 10;
const TOKEN_TTL = '7d';

// Precomputed bcrypt hash of a throwaway string. Used to make the login
// path timing-consistent when the requested email does not exist — without
// this, an attacker could enumerate registered emails by measuring response
// latency (fast = user missing, slow = user exists but wrong password).
//
// The plaintext below is intentionally not stored anywhere; this hash is
// only ever compared against, never matched in practice.
const DUMMY_HASH =
  '$2a$10$CwTycUXWue0Thq9StjUM0uJ8u5H6K/5vQqzrnNF1vUgp1FxR4mOiy';

async function hashPassword(plain) {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

async function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

function issueToken(user) {
  // Sign with HS256 explicitly so the token header is unambiguous.
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: TOKEN_TTL, algorithm: 'HS256' }
  );
}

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
    if (err.code === 11000) {
      throw new ApiError(409, 'An account with this email already exists.');
    }
    throw err;
  }

  return { user: publicUser(user), token: issueToken(user) };
}

async function login({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

  // Timing-consistent path:
  //   • If user exists:  bcrypt.compare(password, user.passwordHash)
  //   • If user missing: bcrypt.compare(password, DUMMY_HASH) — always false
  // Either way, the bcrypt compare runs and takes roughly the same time.
  const hash = user ? user.passwordHash : DUMMY_HASH;
  const ok = await verifyPassword(password, hash);

  if (!user || !ok || !user.isActive) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  return { user: publicUser(user), token: issueToken(user) };
}

module.exports = { hashPassword, verifyPassword, issueToken, publicUser, register, login };
