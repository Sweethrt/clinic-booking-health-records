// api.js — single fetch wrapper for every API call.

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

  let data = null;
  const text = await response.text();
  if (text) {
    try { data = JSON.parse(text); }
    catch { data = null; }
  }

  if (!response.ok) {
    // Handle 401 globally ONLY if we aren't on an auth page or an auth route.
    const isAuthRoute = url.includes('/api/auth/login') || url.includes('/api/auth/register') || url.includes('/api/auth/me');
    const isAuthPage = window.location.pathname.includes('login.html') || window.location.pathname.includes('register.html');
    
    if (response.status === 401 && !isAuthRoute && !isAuthPage) {
      window.dispatchEvent(new CustomEvent('session-expired'));
    }
    
    const message = (data && data.message) || 'Request failed.';
    throw new ApiError(response.status, message, data && data.details);
  }

  return data;
}

export const api = {
  get:    (url)        => apiFetch(url),
  post:   (url, body)  => apiFetch(url, { method: 'POST',   body: JSON.stringify(body || {}) }),
  patch:  (url, body)  => apiFetch(url, { method: 'PATCH',  body: JSON.stringify(body || {}) }),
  del:    (url)        => apiFetch(url, { method: 'DELETE' }),
};
