// format.js — display helpers.
// The backend already returns display strings for appointments
// (displayStart, displayEnd, displayDate). These helpers cover cases where
// the frontend needs to format something the API doesn't.
//
// All date formatting uses WAT (Africa/Lagos, UTC+1, no DST) to match the
// backend's presentation.

const WAT_OFFSET_MS = 60 * 60 * 1000;
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function formatWATTime(dateLike) {
  const d = toDate(dateLike);
  const wat = new Date(d.getTime() + WAT_OFFSET_MS);
  const h = String(wat.getUTCHours()).padStart(2, '0');
  const m = String(wat.getUTCMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatWATFriendlyDate(dateLike) {
  const d = toDate(dateLike);
  const wat = new Date(d.getTime() + WAT_OFFSET_MS);
  return `${WEEKDAYS_LONG[wat.getUTCDay()]}, ${wat.getUTCDate()} ${MONTHS_LONG[wat.getUTCMonth()]} ${wat.getUTCFullYear()}`;
}

// "in 3 days" / "in 2 hours" / "starting soon" — for countdown badges.
export function formatRelative(startAt) {
  const d = toDate(startAt);
  const diffMs = d.getTime() - Date.now();
  if (diffMs < 0) return 'Past';
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 5) return 'Starting soon';
  if (minutes < 60) return `In ${minutes} minutes`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `In ${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `In ${days} ${days === 1 ? 'day' : 'days'}`;
  return formatWATFriendlyDate(d);
}

export function formatTimeAgo(dateLike) {
  const d = toDate(dateLike);
  const diffMs = Date.now() - d.getTime();
  if (diffMs < 60000) return 'Just now';
  if (diffMs < 3600000) return `${Math.floor(diffMs / 60000)}m ago`;
  if (diffMs < 86400000) return `${Math.floor(diffMs / 3600000)}h ago`;
  return formatWATFriendlyDate(d);
}

function toDate(v) {
  return v instanceof Date ? v : new Date(v);
}
