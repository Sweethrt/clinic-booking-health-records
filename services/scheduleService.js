// services/scheduleService.js
// Schedule management + availability computation.
// Availability EXCLUDES already-booked slots (confirmed appointments).

const mongoose = require('mongoose');
const Schedule = require('../models/Schedule');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const ApiError = require('../utils/apiError');
const {
  HHMM_RE,
  parseDateLabel,
  weekdayForDateString,
  addDaysToWATDateString,
  generateSlotsForBlock,
  formatWATTime,
} = require('../utils/timeUtils');

function hmToMinutes(hm) {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
}

async function assertNoOverlap({ doctor, weekday, startTime, endTime, excludeId }) {
  const existing = await Schedule.find({
    doctor,
    weekday,
    isActive: true,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  }).select('startTime endTime').lean();

  const newStart = hmToMinutes(startTime);
  const newEnd = hmToMinutes(endTime);

  for (const block of existing) {
    const bStart = hmToMinutes(block.startTime);
    const bEnd = hmToMinutes(block.endTime);
    if (newStart < bEnd && bStart < newEnd) {
      throw new ApiError(
        409,
        `Schedule overlaps an existing block (${block.startTime}-${block.endTime}) on ${weekday}.`,
      );
    }
  }
}

async function createSchedule({ doctor, clinic, weekday, startTime, endTime }) {
  if (!HHMM_RE.test(startTime) || !HHMM_RE.test(endTime)) {
    throw new ApiError(422, 'startTime and endTime must be HH:MM (24h).');
  }
  if (hmToMinutes(endTime) <= hmToMinutes(startTime)) {
    throw new ApiError(422, 'endTime must be after startTime.');
  }
  await assertNoOverlap({ doctor, weekday, startTime, endTime });
  return Schedule.create({ doctor, clinic, weekday, startTime, endTime });
}

async function getDoctorAvailability({ doctorId, fromDateStr, days = 1, nowUtc = new Date() }) {
  if (!mongoose.isValidObjectId(doctorId)) {
    throw new ApiError(404, 'Doctor not found.');
  }
  const doctor = await Doctor.findOne({ _id: doctorId, isActive: true })
    .populate('clinic', 'name')
    .lean();
  if (!doctor) throw new ApiError(404, 'Doctor not found.');

  const clampedDays = Math.min(14, Math.max(1, Math.floor(Number(days)) || 1));
  parseDateLabel(fromDateStr);

  const dates = [];
  for (let i = 0; i < clampedDays; i++) {
    dates.push(addDaysToWATDateString(fromDateStr, i));
  }
  const weekdays = [...new Set(dates.map(weekdayForDateString))];

  // Range in absolute UTC moments — matches the way appointments are stored.
  const rangeStart = new Date(`${dates[0]}T00:00:00+01:00`);
  const rangeEnd   = new Date(`${addDaysToWATDateString(dates[dates.length - 1], 1)}T00:00:00+01:00`);

  const [schedules, bookedAppointments] = await Promise.all([
    Schedule.find({
      doctor: doctor._id,
      isActive: true,
      weekday: { $in: weekdays },
    }).select('weekday startTime endTime').lean(),
    Appointment.find({
      doctor: doctor._id,
      status: 'confirmed',
      startAt: { $gte: rangeStart, $lt: rangeEnd },
    }).select('startAt').lean(),
  ]);

  const bookedSet = new Set(bookedAppointments.map((a) => a.startAt.getTime()));

  const blocksByWeekday = {};
  for (const s of schedules) {
    if (!blocksByWeekday[s.weekday]) blocksByWeekday[s.weekday] = [];
    blocksByWeekday[s.weekday].push(s);
  }

  const durationMinutes = doctor.consultationDurationMinutes || 30;
  const dayResults = [];

  for (const dateStr of dates) {
    const dow = weekdayForDateString(dateStr);
    const blocks = blocksByWeekday[dow] || [];
    const isScheduled = blocks.length > 0;

    const allSlots = [];
    for (const block of blocks) {
      try {
        const slots = generateSlotsForBlock(
          dateStr, block.startTime, block.endTime, durationMinutes
        );
        for (const s of slots) {
          if (s.startAt.getTime() <= nowUtc.getTime()) continue;  // past
          if (bookedSet.has(s.startAt.getTime())) continue;       // booked
          allSlots.push(s);
        }
      } catch (_) {
        // Skip malformed blocks rather than failing the whole day.
      }
    }

    allSlots.sort((a, b) => a.startAt.getTime() - b.startAt.getTime());

    dayResults.push({
      date: dateStr,
      dayOfWeek: dow,
      isScheduled,
      slots: allSlots.map((s) => ({
        startAt: s.startAt.toISOString(),
        endAt: s.endAt.toISOString(),
        display: s.display,
      })),
    });
  }

  return {
    doctorId: doctor._id,
    doctorName: doctor.fullName,
    clinic: doctor.clinic ? { id: doctor.clinic._id, name: doctor.clinic.name } : null,
    timezone: 'Africa/Lagos',
    durationMinutes,
    days: dayResults,
  };
}

async function listSchedulesForDoctor(doctorId) {
  if (!mongoose.isValidObjectId(doctorId)) throw new ApiError(404, 'Doctor not found.');
  return Schedule.find({ doctor: doctorId, isActive: true })
    .sort({ weekday: 1, startTime: 1 }).lean();
}

async function deactivateSchedule(scheduleId) {
  if (!mongoose.isValidObjectId(scheduleId)) throw new ApiError(404, 'Schedule not found.');
  const s = await Schedule.findByIdAndUpdate(
    scheduleId, { isActive: false }, { new: true }
  );
  if (!s) throw new ApiError(404, 'Schedule not found.');
  return s;
}

module.exports = {
  createSchedule,
  assertNoOverlap,
  getDoctorAvailability,
  listSchedulesForDoctor,
  deactivateSchedule,
  _internal: { hmToMinutes, formatWATTime },
};
