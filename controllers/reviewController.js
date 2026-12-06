const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/apiError');
const reviewService = require('../services/reviewService');

const create = asyncHandler(async (req, res) => {
  const { appointmentId, rating, text } = req.body || {};
  if (!appointmentId || !rating || !text) throw new ApiError(422, 'appointmentId, rating, and text are required.');
  
  const review = await reviewService.createReview({
    patientId: req.user._id,
    appointmentId,
    rating: Number(rating),
    text: text.trim()
  });

  res.status(201).json({ status: 'ok', message: 'Review submitted successfully. It will appear once approved.', review });
});

const listMine = asyncHandler(async (req, res) => {
  const data = await reviewService.getPatientReviews(req.user._id);
  res.status(200).json({ status: 'ok', data });
});

module.exports = { create, listMine };
