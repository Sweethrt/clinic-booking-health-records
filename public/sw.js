// sw.js — ClearSlot Service Worker
// Caches static assets and public data only. NEVER caches private user data.

const CACHE_NAME = 'clearslot-v2';

// Assets to precache immediately on install
const PRECACHE_ASSETS = [
  '/',
  '/offline.html',
  '/404.html',
  '/manifest.webmanifest',
  '/css/app.css',
  '/css/variables.css',
  '/css/reset.css',
  '/css/base.css',
  '/css/components.css',
  '/css/animations.css',
  '/css/auth.css',
  '/css/booking.css',
  '/css/dashboard.css',
  '/css/admin.css',
  '/css/utilities.css',
  '/js/app.js',
  '/js/api.js',
  '/js/auth.js',
  '/js/nav.js',
  '/js/animations.js',
  '/js/toast.js',
  '/js/modal.js',
  '/js/validate.js',
  '/js/format.js',
  '/js/pwa.js',
  '/js/offline.js',
  '/icons/favicon.svg',
  '/icons/logo-mark.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png'
];

// 1. INSTALL: Precache core assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// 2. ACTIVATE: Clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            console.log('[SW] Deleting old cache:', name);
            return caches.delete(name);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// 3. FETCH: Apply caching strategies
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Skip non-GET requests (POST, PATCH, etc.) — let them hit the network.
  if (event.request.method !== 'GET') return;

  // A. PRIVATE APIs: Never cache. Let the browser fail naturally when offline.
  // This ensures private patient data is never saved to disk.
  if (
    url.pathname.startsWith('/api/auth/') ||
    url.pathname.startsWith('/api/patients/') ||
    url.pathname.startsWith('/api/appointments') ||
    url.pathname.startsWith('/api/admin/') ||
    url.pathname.startsWith('/api/dashboard')
  ) {
    return;
  }

  // B. PUBLIC APIs: Stale-While-Revalidate (fast reads, background updates).
  if (url.pathname.startsWith('/api/clinics') || url.pathname.startsWith('/api/doctors')) {
    event.respondWith(staleWhileRevalidate(event.request));
    return;
  }

  // C. NAVIGATION (HTML Pages): Network First, fallback to offline.html.
  if (event.request.mode === 'navigate') {
    event.respondWith(networkFirst(event.request, '/offline.html'));
    return;
  }

  // D. STATIC ASSETS (CSS, JS, Images): Stale-While-Revalidate.
  event.respondWith(staleWhileRevalidate(event.request));
});

// --- Helper Strategies ---

async function networkFirst(request, fallbackUrl) {
  try {
    const networkRes = await fetch(request);
    const cache = await caches.open(CACHE_NAME);
    // Cache the successful response for future offline use
    cache.put(request, networkRes.clone());
    return networkRes;
  } catch (err) {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (fallbackUrl) return caches.match(fallbackUrl);
    throw err;
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  
  const fetchPromise = fetch(request).then((networkRes) => {
    // Update cache in the background
    cache.put(request, networkRes.clone());
    return networkRes;
  }).catch(() => {
    // Ignore network errors here, we'll fallback to cache below
    return null;
  });

  // Return cached response immediately, or wait for network if not cached
  return cached || fetchPromise;
}
