// utils/timeUtils.js
// Timezone-safe helpers for West Africa Time (WAT, UTC+1, no DST).
//
// Two distinct primitives, and the distinction matters:
//
//   1. `parseDateLabel("YYYY-MM-DD")` → a Date at 00:00 UTC on that day.
//      This is a PURE CALENDAR LABEL, not a moment in time. Use it for
//      weekday lookup and date arithmetic. Dec 7 always maps to Monday.
//
//   2. `new Date(`${dateStr}T${hhmm}:00+01:00`)` → the actual UTC moment
//      of that time on that day in WAT. Use it to build slot timestamps.

const WAT_OFFSET_MS = 60 * 60 * 1000; // UTC+1 in milliseconds
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function parseDateLabel(str) {
  if (typeof str !== 'string' || !DATE_RE.test(str)) {
    throw new Error('Date must be YYYY-MM-DD.');
  }
  const [y, m, d] = str.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== m - 1 ||
    date.getUTCDate() !== d
  ) {
    throw new Error('Invalid calendar date.');
  }
  return date;
}

function todayWATDateString(nowUtc = new Date()) {
  const wat = new Date(nowUtc.getTime() + WAT_OFFSET_MS);
  const y = wat.getUTCFullYear();
  const m = String(wat.getUTCMonth() + 1).padStart(2, '0');
  const d = String(wat.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function weekdayForDateString(dateStr) {
  const d = parseDateLabel(dateStr);
  return WEEKDAYS[d.getUTCDay()];
}

function addDaysToWATDateString(dateStr, days) {
  const d = parseDateLabel(dateStr);
  const next = new Date(d.getTime() + days * 24 * 60 * 60 * 1000);
  const y = next.getUTCFullYear();
  const m = String(next.getUTCMonth() + 1).padStart(2, '0');
  const day = String(next.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatWATTime(date) {
  const wat = new Date(date.getTime() + WAT_OFFSET_MS);
  const h = String(wat.getUTCHours()).padStart(2, '0');
  const m = String(wat.getUTCMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function generateSlotsForBlock(dateStr, startTime, endTime, durationMinutes) {
  if (!HHMM_RE.test(startTime) || !HHMM_RE.test(endTime)) {
    throw new Error('startTime and endTime must be HH:MM (24h).');
  }
  if (!Number.isInteger(durationMinutes) || durationMinutes < 5) {
    throw new Error('durationMinutes must be an integer >= 5.');
  }
  const blockStart = new Date(`${dateStr}T${startTime}:00+01:00`);
  const blockEnd = new Date(`${dateStr}T${endTime}:00+01:00`);
  if (blockEnd <= blockStart) {
    throw new Error('endTime must be after startTime.');
  }
  const durMs = durationMinutes * 60 * 1000;
  const blockEndMs = blockEnd.getTime();
  const slots = [];
  let cur = blockStart.getTime();
  while (cur + durMs <= blockEndMs) {
    const startAt = new Date(cur);
    const endAt = new Date(cur + durMs);
    slots.push({ startAt, endAt, display: formatWATTime(startAt) });
    cur += durMs;
  }
  return slots;
}

// ---- Phase 7 additions ----

// "Sunday, 14 December 2026" — a WAT-friendly human date for UI display.
function formatWATFriendlyDate(dateUtc) {
  const wat = new Date(dateUtc.getTime() + WAT_OFFSET_MS);
  const dow = WEEKDAYS_LONG[wat.getUTCDay()];
  const day = wat.getUTCDate();
  const month = MONTHS_LONG[wat.getUTCMonth()];
  const year = wat.getUTCFullYear();
  return `${dow}, ${day} ${month} ${year}`;
}

// Greeting based on the current WAT hour.
function getWatGreeting(nowUtc = new Date()) {
  const wat = new Date(nowUtc.getTime() + WAT_OFFSET_MS);
  const h = wat.getUTCHours();
  if (h >= 5 && h < 12) return 'Good morning';
  if (h >= 12 && h < 17) return 'Good afternoon';
  if (h >= 17 && h < 21) return 'Good evening';
  return 'Hello';
}

// Countdown metadata for a single appointment.
// All fields are safe for the frontend to display without further math.
function computeCountdown(startAtUtc, nowUtc = new Date()) {
  const startMs = startAtUtc.getTime();
  const nowMs = nowUtc.getTime();
  const diffMs = startMs - nowMs;
  const isPast = diffMs < 0;

  const apptDate = todayWATDateString(startAtUtc);
  const todayDate = todayWATDateString(nowUtc);
  const tomorrowDate = addDaysToWATDateString(todayDate, 1);

  return {
    startsInMinutes: isPast ? 0 : Math.floor(diffMs / 60000),
    hoursUntil: Math.floor(diffMs / 3600000),
    daysUntil: Math.floor(diffMs / 86400000),
    isPast,
    isToday: apptDate === todayDate,
    isTomorrow: apptDate === tomorrowDate,
    isWithin24h: !isPast && diffMs <= 86400000,
    isWithinHour: !isPast && diffMs <= 3600000,
  };
}

module.exports = {
  WAT_OFFSET_MS,
  WEEKDAYS,
  DATE_RE,
  HHMM_RE,
  parseDateLabel,
  todayWATDateString,
  weekdayForDateString,
  addDaysToWATDateString,
  formatWATTime,
  formatWATFriendlyDate,
  getWatGreeting,
  computeCountdown,
  generateSlotsForBlock,
};
