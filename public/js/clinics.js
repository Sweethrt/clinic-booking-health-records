// clinics.js — powers the public clinic directory.
// Reads URL query params (?q=&city=&specialty=&page=), fetches clinics,
// populates filters, and renders results with pagination.

import { api } from '/js/api.js';
import { initScrollReveal } from '/js/animations.js';

const state = {
  q: '',
  city: '',
  specialty: '',
  page: 1,
  limit: 6,
  total: 0,
  pages: 1
};

const els = {
  form: document.getElementById('filter-form'),
  q: document.getElementById('q'),
  city: document.getElementById('city'),
  specialty: document.getElementById('specialty'),
  grid: document.getElementById('clinics-grid'),
  count: document.getElementById('results-count'),
  pagination: document.getElementById('pagination')
};

// -- Initialization --
async function init() {
  readURLParams();
  syncFormState();
  await loadFilterOptions();
  await fetchClinics();
  attachListeners();
}

// -- URL Params --
function readURLParams() {
  const params = new URLSearchParams(window.location.search);
  state.q = params.get('q') || '';
  state.city = params.get('city') || '';
  state.specialty = params.get('specialty') || '';
  state.page = parseInt(params.get('page') || '1', 10);
  if (isNaN(state.page) || state.page < 1) state.page = 1;
}

function syncFormState() {
  els.q.value = state.q;
  els.city.value = state.city;
  els.specialty.value = state.specialty;
}

function updateURL() {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.city) params.set('city', state.city);
  if (state.specialty) params.set('specialty', state.specialty);
  if (state.page > 1) params.set('page', state.page.toString());
  
  const newURL = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}`;
  window.history.pushState({ path: newURL }, '', newURL);
}

// -- Load Filters --
async function loadFilterOptions() {
  try {
    const data = await api.get('/api/clinics/meta/filters');
    
    data.cities.forEach(city => {
      const opt = document.createElement('option');
      opt.value = city;
      opt.textContent = city;
      els.city.appendChild(opt);
    });

    data.specialties.forEach(spec => {
      const opt = document.createElement('option');
      opt.value = spec;
      opt.textContent = spec;
      els.specialty.appendChild(opt);
    });

    syncFormState();
  } catch (err) {
    console.error('Failed to load filter options', err);
  }
}

// -- Fetch Data --
async function fetchClinics() {
  showSkeletons();
  els.count.textContent = 'Searching...';

  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.city) params.set('city', state.city);
  if (state.specialty) params.set('specialty', state.specialty);
  params.set('page', state.page.toString());
  params.set('limit', state.limit.toString());

  try {
    const res = await api.get(`/api/clinics?${params.toString()}`);
    state.total = res.pagination.total;
    state.pages = res.pagination.pages;
    
    renderClinics(res.data);
    renderPagination();
    updateCountText();
  } catch (err) {
    els.grid.innerHTML = `<p class="text-center text-danger" style="grid-column: 1 / -1;">Could not load clinics. Please try again.</p>`;
    els.count.textContent = 'Error loading results';
    els.pagination.innerHTML = '';
  }
}

// -- Renderers --
function showSkeletons() {
  els.grid.innerHTML = Array.from({ length: state.limit }).map(() => `
    <div class="clinic-card clinic-card--skeleton" aria-hidden="true">
      <div class="clinic-card__media"><span class="clinic-card__monogram"></span></div>
      <div class="clinic-card__body">
        <div class="clinic-card__name"></div>
        <div class="clinic-card__location"></div>
        <div class="clinic-card__footer"><span></span><span></span></div>
      </div>
    </div>
  `).join('');
}

function renderClinics(clinics) {
  if (clinics.length === 0) {
    els.grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1; border: none; background: transparent;">
        <div class="empty-state__icon" style="background: var(--bg-subtle); color: var(--fg-muted);">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        </div>
        <h3 class="empty-state__title">No clinics found</h3>
        <p class="empty-state__text">We couldn't find any clinics matching your search. Try adjusting your keywords or filters.</p>
        <button class="btn btn--secondary" onclick="window.location.href='/clinics.html'">Clear all filters</button>
      </div>
    `;
    return;
  }

  els.grid.innerHTML = clinics.map((c, i) => `
    <a class="clinic-card reveal" href="/clinic-details.html?id=${encodeURIComponent(c._id)}" style="transition-delay: ${i * 50}ms;">
      <div class="clinic-card__media">
        <span class="clinic-card__monogram">${escapeHtml(initials(c.name))}</span>
      </div>
      <div class="clinic-card__body">
        <h3 class="clinic-card__name">${escapeHtml(c.name)}</h3>
        <p class="clinic-card__location">${escapeHtml(c.area)} · ${escapeHtml(c.city)}</p>
        <div class="clinic-card__chips">
          ${(c.specialties || []).slice(0, 2).map(s => `<span class="badge badge--neutral">${escapeHtml(s)}</span>`).join('')}
          ${(c.specialties || []).length > 2 ? `<span class="badge badge--neutral">+${c.specialties.length - 2}</span>` : ''}
        </div>
        <div class="clinic-card__footer">
          <span class="clinic-card__rating">★ ${Number(c.rating || 0).toFixed(1)}</span>
          <span class="clinic-card__reviews">${Number(c.ratingCount || 0)} reviews</span>
        </div>
      </div>
    </a>
  `).join('');

  initScrollReveal();
}

function renderPagination() {
  if (state.pages <= 1) {
    els.pagination.innerHTML = '';
    return;
  }

  let html = '';
  
  // Prev button
  html += `<button class="pagination__btn" ${state.page === 1 ? 'disabled' : ''} data-page="${state.page - 1}">Previous</button>`;
  
  // Page numbers
  for (let i = 1; i <= state.pages; i++) {
    html += `<button class="pagination__btn ${i === state.page ? 'is-active' : ''}" data-page="${i}">${i}</button>`;
  }
  
  // Next button
  html += `<button class="pagination__btn" ${state.page === state.pages ? 'disabled' : ''} data-page="${state.page + 1}">Next</button>`;

  els.pagination.innerHTML = html;

  // Attach events to new buttons
  els.pagination.querySelectorAll('.pagination__btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const page = parseInt(e.target.dataset.page, 10);
      if (page >= 1 && page <= state.pages) {
        state.page = page;
        updateURL();
        fetchClinics();
        window.scrollTo({ top: els.grid.offsetTop - 100, behavior: 'smooth' });
      }
    });
  });
}

function updateCountText() {
  if (state.total === 0) {
    els.count.textContent = 'No clinics found';
  } else if (state.total === 1) {
    els.count.textContent = 'Showing 1 clinic';
  } else {
    const start = (state.page - 1) * state.limit + 1;
    const end = Math.min(state.page * state.limit, state.total);
    els.count.textContent = `Showing ${start}-${end} of ${state.total} clinics`;
  }
}

// -- Events --
function attachListeners() {
  els.form.addEventListener('submit', (e) => {
    e.preventDefault();
    state.q = els.q.value.trim();
    state.city = els.city.value;
    state.specialty = els.specialty.value;
    state.page = 1; // Reset to page 1 on new search
    updateURL();
    fetchClinics();
  });

  // Handle back/forward browser navigation
  window.addEventListener('popstate', () => {
    readURLParams();
    syncFormState();
    fetchClinics();
  });
}

// -- Utilities --
function initials(name) {
  return (name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

init();

