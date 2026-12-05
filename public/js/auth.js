// auth.js — session helpers.
// Never stores anything in localStorage/sessionStorage. The session cookie
// is httpOnly, sent by the browser on every API call. This file only
// provides read helpers and redirect logic.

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

// Common require pattern used by Phase 13 pages.
export async function requireAuth({ redirectTo: dest = '/login.html' } = {}) {
  const user = await getCurrentUser({ force: true });
  if (!user) {
    redirectTo(`${dest}?next=${encodeURIComponent(window.location.pathname)}`);
    return null;
  }
  return user;
}

export async function requireRole(role, { redirectTo: dest = '/login.html' } = {}) {
  const user = await requireAuth({ redirectTo: dest });
  if (!user) return null;
  if (user.role !== role) {
    redirectTo('/');
    return null;
  }
  return user;
}
