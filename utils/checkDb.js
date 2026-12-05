// utils/checkDb.js
// Standalone DB connection checker. Run with: npm run dbcheck
// Prints connection info, collection list, and indexes, then exits.
// Does NOT start the HTTP server.

require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');

async function main() {
  try {
    await connectDB();

    // Loading the models registers them with Mongoose, which is required
    // before createIndexes() can do anything.
    const User = require('../models/User');
    const Clinic = require('../models/Clinic');

    // Idempotent — safe to run on every deploy. Does NOT drop existing indexes.
    await User.createIndexes();
    await Clinic.createIndexes();

    console.log('[checkDb] database:', mongoose.connection.name);
    console.log('[checkDb] host:', mongoose.connection.host);

    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('[checkDb] collections:', collections.map((c) => c.name).join(', ') || '(none)');

    const userIndexes = await mongoose.connection.db.collection('users').indexes();
    console.log('[checkDb] users indexes:', userIndexes.map((i) => i.name).join(', ') || '(none)');

    const clinicIndexes = await mongoose.connection.db.collection('clinics').indexes();
    console.log('[checkDb] clinics indexes:', clinicIndexes.map((i) => i.name).join(', ') || '(none)');

    console.log('[checkDb] OK');
  } catch (err) {
    console.error('[checkDb] FAILED:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

main();
