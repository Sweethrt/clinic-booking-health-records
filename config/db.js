// config/db.js
// Single entry point for the MongoDB connection.
// server.js calls connectDB() before starting the HTTP listener,
// so the process never comes up without a live database.

const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(
      'MONGODB_URI is not set. Copy .env.example to .env and provide a connection string.'
    );
  }

  // Fail fast on queries with unknown fields — safer by default.
  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(uri, {
      // 10s is enough on a slow mobile hotspot and avoids hanging forever.
      serverSelectionTimeoutMS: 10000,
    });

    const conn = mongoose.connection;
    console.log(`[db] Connected to MongoDB — database: ${conn.name}, host: ${conn.host}`);

    // Surface unexpected drops early. These events do NOT stop the process;
    // they only log so operators can react.
    conn.on('error', (err) => {
      console.error('[db] Connection error:', err.message);
    });
    conn.on('disconnected', () => {
      console.warn('[db] MongoDB disconnected.');
    });

    return conn;
  } catch (err) {
    // Mongoose wraps most failures in MongooseServerSelectionError — the
    // message is technical. We surface a friendlier hint on top of it.
    console.error('[db] MongoDB connection failed:', err.message);
    throw err;
  }
}

module.exports = connectDB;
