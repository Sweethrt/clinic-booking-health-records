const mongoose = require('mongoose');
const Review = require('../models/Review');
const Appointment = require('../models/Appointment');
const ApiError = require('../utils/apiError');

async function createReview({ patientId, appointmentId, rating, text }) {
  if (!mongoose.isValidObjectId(appointmentId)) throw new ApiError(404, 'Appointment not found.');
  
  const appointment = await Appointment.findOne({ _id: appointmentId, patient: patientId });
  if (!appointment) throw new ApiError(404, 'Appointment not found.');
  if (appointment.status !== 'completed') throw new ApiError(400, 'You can only review completed appointments.');

  // Check if review already exists
  const existing = await Review.findOne({ appointment: appointmentId });
  if (existing) throw new ApiError(409, 'You have already reviewed this appointment.');

  const review = await Review.create({
    appointment: appointmentId,
    patient: patientId,
    clinic: appointment.clinic,
    doctor: appointment.doctor,
    rating,
    text
  });

  return review;
}

async function getPatientReviews(patientId) {
  return Review.find({ patient: patientId }).lean();
}

module.exports = { createReview, getPatientReviews };
