// controllers/availabilityController.js
// Public HTTP layer for the availability API.
//
// Query params (all optional):
//   date   — YYYY-MM-DD (single day, default = today in WAT)
//   from   — YYYY-MM-DD (start of a range; overrides date)
//   days   — 1..14 (how many days from `from`; default 1)
//
// Both `date` and `from` are WAT. All slot timestamps returned are UTC ISO
// plus a WAT display string.

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/apiError');
const scheduleService = require('../services/scheduleService');
const { DATE_RE, todayWATDateString } = require('../utils/timeUtils');

function pickDateFromQuery(q) {
  if (q.from) {
    if (!DATE_RE.test(String(q.from))) {
      throw new ApiError(422, '`from` must be YYYY-MM-DD.');
    }
    return { fromDateStr: String(q.from), days: q.days };
  }
  if (q.date) {
    if (!DATE_RE.test(String(q.date))) {
      throw new ApiError(422, '`date` must be YYYY-MM-DD.');
    }
    return { fromDateStr: String(q.date), days: 1 };
  }
  return { fromDateStr: todayWATDateString(), days: 1 };
}

const getForDoctor = asyncHandler(async (req, res) => {
  const { fromDateStr, days } = pickDateFromQuery(req.query);

  const result = await scheduleService.getDoctorAvailability({
    doctorId: req.params.id,
    fromDateStr,
    days,
  });

  res.status(200).json({ status: 'ok', availability: result });
});

module.exports = { getForDoctor };
