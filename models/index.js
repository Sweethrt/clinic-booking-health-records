// models/index.js
// Barrel export — later phases can do `const { User, Clinic } = require('../models')`
// instead of requiring each file individually.

const User = require('./User');
const Clinic = require('./Clinic');

module.exports = { User, Clinic };
