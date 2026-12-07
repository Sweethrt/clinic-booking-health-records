// sw.js — ClearSlot Service Worker
// Caches static assets and public data only. NEVER caches private user data.

const CACHE_NAME = 'clearslot-v39';

// Assets to precache immediately on install
const PRECACHE_ASSETS = [
  '/',
  '/offline.html',
  '/track.html',
  '/404.html',
  '/about.html',
  '/contact.html',
  '/privacy.html',
  '/terms.html',
  '/faq.html',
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
  '/js/chart.min.js',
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
  '/js/track.js',
  '/js/home-track.js',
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

  // Skip external images (Unsplash). Let the browser handle them directly.
  // This avoids CORS/opaque response errors in the service worker.
  if (url.hostname === 'images.unsplash.com') return;

  // A. PRIVATE APIs: Never cache. Let the browser fail naturally when offline.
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
    event.respondWith(
      staleWhileRevalidate(event.request).catch(() => {
        return new Response(JSON.stringify({ status: 'error', message: 'Offline' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' }
        });
      })
    );
    return;
  }

  // C. NAVIGATION (HTML Pages): Network First, fallback to offline.html.
  if (event.request.mode === 'navigate') {
    event.respondWith(
      networkFirst(event.request, '/offline.html').catch(() => {
        return caches.match('/offline.html').then((res) => res || new Response('Offline', { status: 503 }));
      })
    );
    return;
  }

  // D. STATIC ASSETS (CSS, JS, Images): Stale-While-Revalidate.
  event.respondWith(
    staleWhileRevalidate(event.request).catch(() => {
      return new Response('Offline', { status: 503 });
    })
  );
});

// --- Helper Strategies ---

async function networkFirst(request, fallbackUrl) {
  try {
    const networkRes = await fetch(request);
    const cache = await caches.open(CACHE_NAME);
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
    cache.put(request, networkRes.clone());
    return networkRes;
  }).catch(() => {
    return cached; // Fallback to cache on network failure
  });

  return cached || fetchPromise;
}
