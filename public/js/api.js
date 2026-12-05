// api.js — single fetch wrapper for every API call.
//
// Design notes:
//   • `credentials: 'include'` sends the httpOnly session cookie on every
//     request. Without it, /api/auth/me would always 401 even when signed in.
//   • Every call goes through here. No page writes a raw fetch — this is how
//     we guarantee Phase 16's "no auth in localStorage, no cached PII" rules
//     stay true across future phases.
//   • Errors carry HTTP status, message, and optional details — matching the
//     shape the server returns.

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details || null;
  }
  get isUnauthenticated() { return this.status === 401; }
  get isForbidden()       { return this.status === 403; }
  get isNotFound()        { return this.status === 404; }
  get isValidation()      { return this.status === 422; }
  get isConflict()        { return this.status === 409; }
  get isOffline()         { return this.status === 0; }
}

export async function apiFetch(url, options = {}) {
  // If the browser is offline, fail fast with a friendly status 0.
  // The whole offline story (Phase 15) starts here.
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new ApiError(0, 'You are offline. This action needs a connection.');
  }

  let response;
  try {
    response = await fetch(url, {
      credentials: 'include',
      headers: {
        'Accept': 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch (networkErr) {
    throw new ApiError(0, 'Network error. Please check your connection.');
  }

  // Parse the response body as JSON, tolerate empty responses.
  let data = null;
  const text = await response.text();
  if (text) {
    try { data = JSON.parse(text); }
    catch { data = null; }
  }

  if (!response.ok) {
    const message = (data && data.message) || 'Request failed.';
    throw new ApiError(response.status, message, data && data.details);
  }

  return data;
}

// Convenience helpers — most code will use these.
export const api = {
  get:    (url)        => apiFetch(url),
  post:   (url, body)  => apiFetch(url, { method: 'POST',   body: JSON.stringify(body || {}) }),
  patch:  (url, body)  => apiFetch(url, { method: 'PATCH',  body: JSON.stringify(body || {}) }),
  del:    (url)        => apiFetch(url, { method: 'DELETE' }),
};
