// auth.js — session helpers.
// Never stores anything in localStorage/sessionStorage. The session cookie
// is httpOnly, sent by the browser on every API call. This file only
// provides read helpers, login/register helpers, and redirect logic.

import { api, ApiError } from '/js/api.js';

let cachedUser = undefined; // undefined = not fetched, null = not signed in

export async function getCurrentUser({ force = false } = {}) {
  if (!force && cachedUser !== undefined) return cachedUser;
  try {
    const { user } = await api.get('/api/auth/me');
    cachedUser = user;
    return user;
  } catch (err) {
    if (err instanceof ApiError && err.isUnauthenticated) {
      cachedUser = null;
      return null;
    }
    // Any other error (offline, 500) — treat as "we don't know"; do not cache
    // so a retry is possible.
    return null;
  }
}

export async function login(email, password) {
  const { user } = await api.post('/api/auth/login', { email, password });
  cachedUser = user;
  return user;
}

export async function register({ fullName, email, phone, password }) {
  const { user } = await api.post('/api/auth/register', { fullName, email, phone, password });
  cachedUser = user;
  return user;
}

export async function logout() {
  try {
    await api.post('/api/auth/logout');
  } catch (_) {
    // Ignore — the cookie is cleared on the server regardless.
  }
  cachedUser = null;
}

export function invalidateUserCache() {
  cachedUser = undefined;
}

export function redirectTo(path) {
  window.location.assign(path);
}

// Sanitize a `?next=` value — accept only same-origin relative paths to
// prevent open-redirect attacks. Anything weird (//evil.com, http://, or
// control characters) returns the fallback.
export function safeRedirectTarget(raw, fallback = null) {
  if (typeof raw !== 'string' || raw.length === 0) return fallback;
  if (raw[0] !== '/') return fallback;         // must be a relative path
  if (raw[1] === '/') return fallback;          // reject protocol-relative
  if (/[\x00-\x1f\\]/.test(raw)) return fallback; // reject control chars and backslashes
  return raw;
}

// Redirect to the ?next= target if safe, otherwise role-appropriate dashboard.
export function redirectAfterAuth(user, nextRaw) {
  const next = safeRedirectTarget(nextRaw, null);
  if (next) {
    redirectTo(next);
    return;
  }
  if (user && (user.role === 'clinic_admin' || user.role === 'super_admin')) {
    redirectTo('/admin/dashboard.html');
  } else {
    redirectTo('/dashboard.html');
  }
}

// Common require pattern used by Phase 13 pages.
export async function requireAuth({ redirectTo: dest = '/login.html' } = {}) {
  const user = await getCurrentUser({ force: true });
  if (!user) {
    const target = `${dest}?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
    redirectTo(target);
    return null;
  }
  return user;
}

export async function requireRole(role, { redirectTo: dest = '/login.html' } = {}) {
  const user = await requireAuth({ redirectTo: dest });
  if (!user) return null;
  const roles = Array.isArray(role) ? role : [role];
  if (!roles.includes(user.role)) {
    redirectTo('/');
    return null;
  }
  return user;
}

