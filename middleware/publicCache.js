// middleware/publicCache.js
// Marks a route as cacheable by browsers and by Phase 15's service worker.
//
// The app-wide middleware in app.js sets `Cache-Control: no-store` on every
// /api/* response. This middleware OVERRIDES that for public directory
// routes only, and cleans up the legacy Pragma/Expires headers so there is
// no ambiguity for the browser.
//
// Apply ONLY to endpoints that return non-user-specific, non-PII data.
// Today that is: /api/clinics/* and /api/doctors/*. Never auth, patients,
// appointments, or admin routes.

function publicCache(req, res, next) {
  // 60s fresh, 5min stale-while-revalidate — matches the Phase 15 plan.
  res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  // Remove the legacy headers set by the /api no-store middleware so the
  // browser does not see a contradiction.
  res.removeHeader('Pragma');
  res.removeHeader('Expires');
  next();
}

module.exports = publicCache;
