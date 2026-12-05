// services/adminScheduleService.js
// Clinic-scoped schedule management. Reuses the Phase 5 overlap check.

const mongoose = require('mongoose');
const Schedule = require('../models/Schedule');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const ApiError = require('../utils/apiError');
const scheduleService = require('./scheduleService');
const {
  todayWATDateString, weekdayForDateString, formatWATTime,
} = require('../utils/timeUtils');

async function assertDoctorInClinic(adminClinicId, doctorId) {
  if (!mongoose.isValidObjectId(doctorId)) throw new ApiError(404, 'Doctor not found.');
  const doctor = await Doctor.findOne({ _id: doctorId, clinic: adminClinicId }).lean();
  if (!doctor) throw new ApiError(404, 'Doctor not found.');
  return doctor;
}

async function listSchedules(adminClinicId, doctorId) {
  await assertDoctorInClinic(adminClinicId, doctorId);
  return Schedule.find({ doctor: doctorId, isActive: true })
    .sort({ weekday: 1, startTime: 1 })
    .lean();
}

async function createSchedule(adminClinicId, doctorId, { weekday, startTime, endTime }) {
  const doctor = await assertDoctorInClinic(adminClinicId, doctorId);
  // Reuse Phase 5's createSchedule — it handles HH:MM validation and
  // overlap prevention within the same doctor + weekday.
  return scheduleService.createSchedule({
    doctor: doctor._id,
    clinic: doctor.clinic,
    weekday,
    startTime,
    endTime,
  });
}

async function deactivateSchedule(adminClinicId, scheduleId) {
  if (!mongoose.isValidObjectId(scheduleId)) throw new ApiError(404, 'Schedule not found.');
  const schedule = await Schedule.findById(scheduleId);
  if (!schedule || !schedule.isActive) throw new ApiError(404, 'Schedule not found.');

  // Cross-clinic: return 404, not 403.
  if (String(schedule.clinic) !== String(adminClinicId)) {
    throw new ApiError(404, 'Schedule not found.');
  }

  // BLOCK deletion if any upcoming confirmed appointment falls within this
  // schedule block's weekday + time range. This is the brief's explicit
  // requirement: "If an availability slot already has a booking, the
  // system must block deletion or provide a clear warning."
  const now = new Date();
  const futureAppts = await Appointment.find({
    doctor: schedule.doctor,
    status: 'confirmed',
    startAt: { $gt: now },
  }).select('startAt reference').lean();

  const conflicting = futureAppts.filter((a) => {
    const startDate = new Date(a.startAt);
    const watDate = todayWATDateString(startDate);
    if (weekdayForDateString(watDate) !== schedule.weekday) return false;
    const time = formatWATTime(startDate);
    return time >= schedule.startTime && time < schedule.endTime;
  });

  if (conflicting.length > 0) {
    throw new ApiError(
      409,
      `Cannot remove this schedule block: ${conflicting.length} upcoming confirmed appointment(s) fall within it. Cancel or reschedule them first.`,
      { conflictingReferences: conflicting.slice(0, 5).map((a) => a.reference) }
    );
  }

  schedule.isActive = false;
  await schedule.save();
  return schedule.toObject();
}

module.exports = {
  listSchedules,
  createSchedule,
  deactivateSchedule,
};
