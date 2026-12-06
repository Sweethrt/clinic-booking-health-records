// services/dashboardService.js
// Assembles the entire patient dashboard payload in one call.

const User = require('../models/User');
const Appointment = require('../models/Appointment');
const Review = require('../models/Review');
const ApiError = require('../utils/apiError');
const { getWatGreeting, todayWATDateString } = require('../utils/timeUtils');
const { enrich } = require('./bookingService');

const UPCOMING_LIMIT = 20;
const HISTORY_LIMIT = 20;

async function getDashboard(userId) {
  const now = new Date();

  const user = await User.findById(userId).lean();
  if (!user || !user.isActive) {
    throw new ApiError(404, 'Patient not found.');
  }

  const base = { patient: user._id };

  // Run independent queries in parallel.
  // The order of variables here MUST match the order in Promise.all below.
  const [
    upcomingAppts,
    completedAppts,
    cancelledAppts,
    myReviews,
    upcomingCount,
    completedCount,
    cancelledCount,
  ] = await Promise.all([
    // 1. Upcoming
    Appointment.find({ ...base, status: 'confirmed', startAt: { $gt: now } })
      .populate('doctor', 'fullName specialty')
      .populate('clinic', 'name area city address phone')
      .sort({ startAt: 1 })
      .limit(UPCOMING_LIMIT)
      .lean(),

    // 2. Completed
    Appointment.find({ ...base, status: 'completed' })
      .populate('doctor', 'fullName specialty')
      .populate('clinic', 'name area city address')
      .sort({ startAt: -1 })
      .limit(HISTORY_LIMIT)
      .lean(),

    // 3. Cancelled
    Appointment.find({ ...base, status: 'cancelled' })
      .populate('doctor', 'fullName specialty')
      .populate('clinic', 'name area city address')
      .sort({ startAt: -1 })
      .limit(HISTORY_LIMIT)
      .lean(),

    // 4. My Reviews
    Review.find({ patient: user._id }).select('appointment').lean(),

    // 5. Upcoming Count
    Appointment.countDocuments({ ...base, status: 'confirmed', startAt: { $gt: now } }),
    
    // 6. Completed Count
    Appointment.countDocuments({ ...base, status: 'completed' }),
    
    // 7. Cancelled Count
    Appointment.countDocuments({ ...base, status: 'cancelled' }),
  ]);

  const upcoming = upcomingAppts.map((a) => enrich(a, now));
  const completed = completedAppts.map((a) => enrich(a, now));
  const cancelled = cancelledAppts.map((a) => enrich(a, now));

  // History = completed + cancelled, interleaved by startAt descending.
  const recentHistory = [...completed, ...cancelled]
    .sort((a, b) => new Date(b.startAt).getTime() - new Date(a.startAt).getTime())
    .slice(0, HISTORY_LIMIT);

  const firstName = (user.fullName || '').split(' ')[0] || 'there';

  return {
    welcome: {
      firstName,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      memberSince: user.createdAt,
      greeting: getWatGreeting(now),
      todayDate: todayWATDateString(now),
      hasUpcoming: upcoming.length > 0,
      hasHistory: recentHistory.length > 0,
    },
    nextAppointment: upcoming[0] || null,
    upcoming,
    recentHistory,
    reviewedAppointmentIds: myReviews.map(r => r.appointment.toString()),
    counts: {
      upcoming: upcomingCount,
      completed: completedCount,
      cancelled: cancelledCount,
      total: upcomingCount + completedCount + cancelledCount,
    },
  };
}

module.exports = { getDashboard };
