// app.js — boot script loaded on every page.
// Responsibilities:
//   1. Initialize navigation.
//   2. Set footer year.
//   3. Show/hide the offline banner based on network state.
//   4. Inject and wire the scroll-progress bar and back-to-top button.
//   5. Run scroll reveal + counters (progressive enhancement).
//   6. Load the featured clinics preview on the homepage (if present).

import { initNav } from '/js/nav.js';
import {
  initScrollReveal,
  initCounters,
  initScrollProgress,
  initBackToTop,
  initStickyHeader,
  injectChrome,
} from '/js/animations.js';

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

  // Show 3 skeleton placeholders while loading.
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

    // Newly injected elements need observation by the reveal observer.
    initScrollReveal();
  } catch (_) {
    grid.innerHTML = '<p class="text-muted" style="grid-column: 1 / -1; padding: var(--sp-6); text-align:center;">Could not load featured clinics right now.</p>';
  }
}

function initials(name) {
  return (name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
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
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
