// models/index.js
// Barrel export.

const User = require('./User');
const Clinic = require('./Clinic');
const Doctor = require('./Doctor');
const Schedule = require('./Schedule');

module.exports = { User, Clinic, Doctor, Schedule };
