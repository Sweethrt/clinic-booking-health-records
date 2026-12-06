const mongoose = require('mongoose');
const Message = require('../models/Message');
const Review = require('../models/Review');
const Doctor = require('../models/Doctor');
const Clinic = require('../models/Clinic');
const ApiError = require('../utils/apiError');

// --- MESSAGES ---
async function getMessages() {
  return Message.find().sort({ createdAt: -1 }).lean();
}
async function markMessageRead(id) {
  return Message.findByIdAndUpdate(id, { isRead: true }, { new: true });
}
async function deleteMessage(id) {
  return Message.findByIdAndDelete(id);
}

// --- REVIEWS ---
async function getReviews() {
  return Review.find().populate('patient', 'fullName').populate('doctor', 'fullName').populate('clinic', 'name').sort({ createdAt: -1 }).lean();
}
async function approveReview(id) {
  const review = await Review.findByIdAndUpdate(id, { isApproved: true }, { new: true });
  if (!review) throw new ApiError(404, 'Review not found');

  // Recalculate Doctor Rating
  const docStats = await Review.aggregate([
    { $match: { doctor: review.doctor, isApproved: true } },
    { $group: { _id: '$doctor', avg: { $avg: '$rating' }, count: { $sum: 1 } } }
  ]);
  if (docStats.length > 0) {
    await Doctor.findByIdAndUpdate(review.doctor, { rating: Math.round(docStats[0].avg * 10) / 10, ratingCount: docStats[0].count });
  }

  // Recalculate Clinic Rating
  const clinicStats = await Review.aggregate([
    { $match: { clinic: review.clinic, isApproved: true } },
    { $group: { _id: '$clinic', avg: { $avg: '$rating' }, count: { $sum: 1 } } }
  ]);
  if (clinicStats.length > 0) {
    await Clinic.findByIdAndUpdate(review.clinic, { rating: Math.round(clinicStats[0].avg * 10) / 10, ratingCount: clinicStats[0].count });
  }

  return review;
}
async function deleteReview(id) {
  return Review.findByIdAndDelete(id);
}

// --- DOCTOR VERIFICATION ---
async function toggleDoctorVerification(adminClinicId, doctorId) {
  const doctor = await Doctor.findOne({ _id: doctorId, clinic: adminClinicId });
  if (!doctor) throw new ApiError(404, 'Doctor not found');
  doctor.isVerified = !doctor.isVerified;
  await doctor.save();
  return doctor;
}

module.exports = { getMessages, markMessageRead, deleteMessage, getReviews, approveReview, deleteReview, toggleDoctorVerification };
