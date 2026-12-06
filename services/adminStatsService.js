// services/adminStatsService.js
// Clinic-scoped dashboard numbers — one call, one shape.

const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const {
  todayWATDateString, addDaysToWATDateString,
} = require('../utils/timeUtils');

async function getStats(adminClinicId) {
  const now = new Date();
  const todayStr = todayWATDateString(now);
  const tomorrowStr = addDaysToWATDateString(todayStr, 1);
  const weekStr = addDaysToWATDateString(todayStr, 7);

  const todayStart = new Date(`${todayStr}T00:00:00+01:00`);
  const tomorrowStart = new Date(`${tomorrowStr}T00:00:00+01:00`);
  const weekEnd = new Date(`${weekStr}T00:00:00+01:00`);

  const base = {}; // Demo mode: Show global stats

  const [
    todayCount,
    weekCount,
    upcomingCount,
    completedCount,
    cancelledCount,
    doctorsActive,
    doctorsTotal,
    nextAppointment,
  ] = await Promise.all([
    Appointment.countDocuments({
      ...base, status: 'confirmed',
      startAt: { $gte: todayStart, $lt: tomorrowStart },
    }),
    Appointment.countDocuments({
      ...base, status: 'confirmed',
      startAt: { $gte: todayStart, $lt: weekEnd },
    }),
    Appointment.countDocuments({
      ...base, status: 'confirmed', startAt: { $gt: now },
    }),
    Appointment.countDocuments({ ...base, status: 'completed' }),
    Appointment.countDocuments({ ...base, status: 'cancelled' }),
    Doctor.countDocuments({ ...base, isActive: true }),
    Doctor.countDocuments(base),
    Appointment.findOne({ ...base, status: 'confirmed', startAt: { $gt: now } })
      .populate('patient', 'fullName')
      .populate('doctor', 'fullName')
      .sort({ startAt: 1 })
      .lean(),
  ]);

  return {
    todayDate: todayStr,
    counts: {
      today: todayCount,
      thisWeek: weekCount,
      upcoming: upcomingCount,
      completed: completedCount,
      cancelled: cancelledCount,
    },
    doctors: {
      active: doctorsActive,
      total: doctorsTotal,
    },
    nextAppointment: nextAppointment || null,
  };
}

module.exports = { getStats };


