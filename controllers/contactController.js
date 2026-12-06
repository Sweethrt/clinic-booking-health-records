const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/apiError');
const Message = require('../models/Message');

const submit = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!name || !email || !message) throw new ApiError(422, 'Name, email, and message are required.');

  await Message.create({ name, email, subject, message });

  res.status(200).json({ status: 'ok', message: 'Your message has been received.' });
});

module.exports = { submit };
