// utils/dbState.js
// Small helper used by the /api/health endpoint to report the current
// Mongoose connection state in plain English.

const mongoose = require('mongoose');

const STATE_NAMES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

function getDbState() {
  return STATE_NAMES[mongoose.connection.readyState] || 'unknown';
}

function getDbInfo() {
  const conn = mongoose.connection;
  return {
    state: getDbState(),
    name: conn.name || null,
    host: conn.host || null,
  };
}

module.exports = { getDbState, getDbInfo };
