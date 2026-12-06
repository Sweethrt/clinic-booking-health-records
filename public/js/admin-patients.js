// admin-patients.js

import { initAdmin, escapeHtml } from '/js/admin-common.js';
import { api } from '/js/api.js';

const els = {
  loading: document.getElementById('loading'),
  table: document.getElementById('table-container'),
  tbody: document.getElementById('patients-tbody'),
  fQ: document.getElementById('filter-q')
};

async function init() {
  const user = await initAdmin('patients');
  if (!user) return;

  let timeout;
  els.fQ.oninput = () => {
    clearTimeout(timeout);
    timeout = setTimeout(fetchData, 300);
  };

  fetchData();
}

async function fetchData() {
  els.loading.classList.remove('hidden');
  loading.classList.add('fade-in');
  els.table.classList.add('hidden');

  const params = new URLSearchParams();
  if (els.fQ.value) params.set('q', els.fQ.value);

  try {
    const { data } = await api.get(`/api/admin/patients?${params.toString()}`);
    renderTable(data);
    els.loading.classList.add('hidden');
    els.table.classList.remove('hidden');
    els.table.classList.add('fade-in');
  table.classList.add('fade-in');
  } catch (err) {
    els.loading.innerHTML = `<p class="text-danger">Failed to load patients.</p>`;
  }
}

function renderTable(patients) {
  if (patients.length === 0) {
    els.tbody.innerHTML = `
      <tr>
        <td colspan="4" style="padding: 0;">
          <div class="empty-state" style="border: none; background: transparent;">
            <div class="empty-state__icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            </div>
            <h3 class="empty-state__title">No patients found</h3>
            <p class="empty-state__text">You haven't had any patients book with your clinic yet.</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  els.tbody.innerHTML = patients.map(p => {
    const lastVisit = new Date(p.lastVisit).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
    
    return `
      <tr>
        <td data-label="Patient Name">
          <div class="text-sm font-semibold">${escapeHtml(p.fullName)}</div>
        </td>
        <td data-label="Contact">
          <div class="text-xs text-muted">${escapeHtml(p.email)}</div>
          <div class="text-xs text-muted mt-1">${escapeHtml(p.phone)}</div>
        </td>
        <td data-label="Total Visits">
          <span class="badge badge--neutral">${p.totalVisits}</span>
        </td>
        <td data-label="Last Visit">${lastVisit}</td>
      </tr>
    `;
  }).join('');
}

init();


