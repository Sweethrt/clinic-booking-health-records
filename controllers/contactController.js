// controllers/contactController.js

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/apiError');

const submit = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;

  if (!name || !email || !message) {
    throw new ApiError(422, 'Name, email, and message are required.');
  }

  // In a real app, you would send an email here (e.g., using SendGrid or Nodemailer).
  // For this demo, we will just log it to the server console.
  console.log('\n--- NEW CONTACT MESSAGE ---');
  console.log(`From: ${name} <${email}>`);
  console.log(`Subject: ${subject || 'No subject'}`);
  console.log(`Message: ${message}`);
  console.log('---------------------------\n');

  res.status(200).json({ 
    status: 'ok', 
    message: 'Your message has been received. We will get back to you shortly.' 
  });
});

module.exports = { submit };
