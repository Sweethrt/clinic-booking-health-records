// tests/setup.js
// Connects to the test database and ensures a clean slate before the suite runs.

const path = require('path');
// Explicitly point to .env and use quiet:true to suppress the console noise
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });
const mongoose = require('mongoose');

process.env.JWT_SECRET = 'test-secret-key-that-is-long-enough-to-pass-validation';
process.env.NODE_ENV = 'test';

beforeAll(async () => {
  let testUri = process.env.MONGODB_URI;
  if (!testUri) throw new Error('MONGODB_URI is not set in .env');

  // Safely replace ONLY the database name with clearslot_test
  testUri = testUri.replace(/(mongodb(?:\+srv)?:\/\/[^/]+)(\/[^?]*)?/, '$1/clearslot_test');

  await mongoose.connect(testUri);
  
  // Drop the DB once before this test file runs, ensuring isolation between files
  await mongoose.connection.dropDatabase();
});

afterAll(async () => {
  await mongoose.disconnect();
});
