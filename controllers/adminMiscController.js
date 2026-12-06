const asyncHandler = require('../utils/asyncHandler');
const adminMiscService = require('../services/adminMiscService');

const getMessages = asyncHandler(async (req, res) => {
  const data = await adminMiscService.getMessages();
  res.status(200).json({ status: 'ok', data });
});
const markMessageRead = asyncHandler(async (req, res) => {
  await adminMiscService.markMessageRead(req.params.id);
  res.status(200).json({ status: 'ok' });
});
const deleteMessage = asyncHandler(async (req, res) => {
  await adminMiscService.deleteMessage(req.params.id);
  res.status(200).json({ status: 'ok' });
});

const getReviews = asyncHandler(async (req, res) => {
  const data = await adminMiscService.getReviews();
  res.status(200).json({ status: 'ok', data });
});
const approveReview = asyncHandler(async (req, res) => {
  await adminMiscService.approveReview(req.params.id);
  res.status(200).json({ status: 'ok' });
});
const deleteReview = asyncHandler(async (req, res) => {
  await adminMiscService.deleteReview(req.params.id);
  res.status(200).json({ status: 'ok' });
});

const toggleVerify = asyncHandler(async (req, res) => {
  const doctor = await adminMiscService.toggleDoctorVerification(req.adminClinicId, req.params.id);
  res.status(200).json({ status: 'ok', doctor });
});

module.exports = { getMessages, markMessageRead, deleteMessage, getReviews, approveReview, deleteReview, toggleVerify };
