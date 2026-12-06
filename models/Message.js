const mongoose = require('mongoose');
const { baseSchemaOptions } = require('../utils/schemaOptions');

const messageSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  subject: { type: String, default: 'No subject' },
  message: { type: String, required: true },
  isRead: { type: Boolean, default: false },
}, baseSchemaOptions('messages'));

module.exports = mongoose.model('Message', messageSchema);
