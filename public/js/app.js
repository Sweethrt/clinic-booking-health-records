// app.js — boot script loaded on every page.



import './pwa.js'; // Register Service Worker and handle install prompt
import { initNav } from '/js/nav.js';
import {
  initScrollReveal,
  initCounters,
  initScrollProgress,
  initBackToTop,
  initStickyHeader,
  injectChrome,
  initHeroAnimations,
  initTypewriter,
} from '/js/animations.js';

// ---- Session Expiry Handler ----
import { openModal } from '/js/modal.js';
import { redirectTo } from '/js/auth.js';

let hasShownSessionExpired = false;
window.addEventListener('session-expired', async () => {
  if (hasShownSessionExpired) return;
  hasShownSessionExpired = true;

  await openModal({
    title: 'Session Expired',
    body: 'Your secure session has timed out. Please log in again to continue where you left off.',
    confirmLabel: 'Log in again',
    cancelLabel: 'Cancel'
  });
  
  const next = encodeURIComponent(window.location.pathname + window.location.search);
  redirectTo(`/login.html?next=${next}`);
});

function initOfflineBanner() {
  const banner = document.getElementById('offline-banner');
  if (!banner) return;
  const update = () => { banner.hidden = navigator.onLine !== false; };
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  update();
}

function initFooterYear() {
  const el = document.getElementById('current-year');
  if (el) el.textContent = String(new Date().getFullYear());
}

// ---- Homepage featured-clinics preview ----
async function initFeaturedClinics() {
  const grid = document.getElementById('featured-clinics');
  if (!grid) return;

  grid.innerHTML = Array.from({ length: 3 }).map(() =>
    '<div class="clinic-card clinic-card--skeleton" aria-hidden="true">' +
    '<div class="clinic-card__media"><span class="clinic-card__monogram"></span></div>' +
    '<div class="clinic-card__body">' +
    '<div class="clinic-card__name"></div>' +
    '<div class="clinic-card__location"></div>' +
    '<div class="clinic-card__footer"><span></span><span></span></div>' +
    '</div></div>'
  ).join('');

  try {
    const res = await fetch('/api/clinics?limit=3');
    if (!res.ok) throw new Error('status ' + res.status);
    const payload = await res.json();
    const clinics = payload.data || [];

    if (clinics.length === 0) {
      grid.innerHTML = '<p class="text-muted" style="grid-column: 1 / -1; padding: var(--sp-6); text-align:center;">No clinics available right now.</p>';
      return;
    }

    grid.innerHTML = clinics.map((c) => `
      <a class="clinic-card reveal" href="/clinic-details.html?id=${encodeURIComponent(c._id)}">
        <div class="clinic-card__media">
          <span class="clinic-card__monogram">${escapeHtml(initials(c.name))}</span>
        </div>
        <div class="clinic-card__body">
          <h3 class="clinic-card__name">${escapeHtml(c.name)}</h3>
          <p class="clinic-card__location">${escapeHtml(c.area)} · ${escapeHtml(c.city)}</p>
          <div class="clinic-card__chips">
            ${(c.specialties || []).slice(0, 2).map((s) =>
              `<span class="badge badge--neutral">${escapeHtml(s)}</span>`
            ).join('')}
          </div>
          <div class="clinic-card__footer">
            <span class="clinic-card__rating">★ ${Number(c.rating || 0).toFixed(1)}</span>
            <span class="clinic-card__reviews">${Number(c.ratingCount || 0)} reviews</span>
          </div>
        </div>
      </a>
    `).join('');

    initScrollReveal();
  } catch (_) {
    grid.innerHTML = '<p class="text-muted" style="grid-column: 1 / -1; padding: var(--sp-6); text-align:center;">Could not load featured clinics right now.</p>';
  }
}

function initials(name) {
  return (name || '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function init() {
  injectChrome();
  initNav();
  initStickyHeader();
  initOfflineBanner();
  initFooterYear();
  initScrollProgress();
  initBackToTop();
  initScrollReveal();
  initCounters();
  initFeaturedClinics();
  initHeroAnimations();
  initTypewriter();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}



