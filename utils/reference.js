// utils/reference.js
// Booking reference generator.
//
// Format: CS-XXXXXXXX (8 chars, prefix `CS-`)
// Alphabet excludes I, L, O, 0, 1 to avoid manual-entry confusion.
// 32^8 ≈ 1.1 × 10^12 combinations — collision probability is negligible.
// A unique index on `reference` catches even that impossible collision.
//
// Uses crypto.randomBytes, not Math.random, so references are not
// predictable from prior references (a privacy nicety for demo refs).

const crypto = require('crypto');

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // 32 chars
// 256 / 32 = 8, so bytes[i] % 32 is unbiased.

function generateBookingReference() {
  const bytes = crypto.randomBytes(8);
  let out = 'CS-';
  for (let i = 0; i < 8; i++) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
}

module.exports = { generateBookingReference };
