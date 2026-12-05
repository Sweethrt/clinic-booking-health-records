// admin-appointments.js

import { initAdmin, escapeHtml } from '/js/admin-common.js';
import { api, ApiError } from '/js/api.js';
import { toast } from '/js/toast.js';
import { confirmDialog } from '/js/modal.js';

const els = {
  loading: document.getElementById('loading'),
  table: document.getElementById('table-container'),
  tbody: document.getElementById('appts-tbody'),
  fStatus: document.getElementById('filter-status'),
  fDate: document.getElementById('filter-date'),
  fQ: document.getElementById('filter-q')
};

async function init() {
  const user = await initAdmin('appointments');
  if (!user) return;

  attachFilters();
  fetchData();
}

function attachFilters() {
  let timeout;
  const debounceFetch = () => {
    clearTimeout(timeout);
    timeout = setTimeout(fetchData, 300);
  };

  els.fStatus.onchange = fetchData;
  els.fDate.onchange = fetchData;
  els.fQ.oninput = debounceFetch;
}

async function fetchData() {
  els.loading.classList.remove('hidden');
  els.table.classList.add('hidden');

  const params = new URLSearchParams();
  if (els.fStatus.value) params.set('status', els.fStatus.value);
  if (els.fDate.value) params.set('date', els.fDate.value);
  if (els.fQ.value) params.set('q', els.fQ.value);

  try {
    const { data } = await api.get(`/api/admin/appointments?${params.toString()}`);
    renderTable(data);
    els.loading.classList.add('hidden');
    els.table.classList.remove('hidden');
  } catch (err) {
    els.loading.innerHTML = `<p class="text-danger">Failed to load appointments.</p>`;
  }
}

function renderTable(appointments) {
  if (appointments.length === 0) {
    els.tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-6">No appointments found matching your filters.</td></tr>`;
    return;
  }

  els.tbody.innerHTML = appointments.map(appt => {
    // Date formatting from enriched payload
    const dateStr = appt.displayDate;
    const timeStr = `${appt.displayStart} - ${appt.displayEnd}`;
    
    let statusClass = 'badge--neutral';
    if (appt.status === 'confirmed') statusClass = 'badge--success';
    if (appt.status === 'completed') statusClass = 'badge--info';
    if (appt.status === 'cancelled') statusClass = 'badge--danger';

    const canAction = appt.status === 'confirmed';

    return `
      <tr>
        <td data-label="Date & Time">
          <div class="text-sm font-semibold">${dateStr}</div>
          <div class="text-xs text-muted mt-1">${timeStr}</div>
        </td>
        <td data-label="Patient">
          <div class="text-sm font-semibold">${escapeHtml(appt.patient.fullName)}</div>
          <div class="text-xs text-muted mt-1">${escapeHtml(appt.patient.phone)}</div>
        </td>
        <td data-label="Doctor">${escapeHtml(appt.doctor.fullName)}</td>
        <td data-label="Ref"><span class="font-mono text-xs">${appt.reference}</span></td>
        <td data-label="Status"><span class="badge ${statusClass}">${appt.status}</span></td>
        <td data-label="Actions">
          ${canAction ? `
            <div class="table-actions">
              <button class="btn btn--primary btn--sm" onclick="completeAppt('${appt._id}')">Complete</button>
              <button class="btn btn--ghost btn--sm text-danger" onclick="cancelAppt('${appt._id}')">Cancel</button>
            </div>
          ` : '<span class="text-xs text-subtle text-right block w-full">No actions</span>'}
        </td>
      </tr>
    `;
  }).join('');
}

// Global actions exposed for inline onclick
window.completeAppt = async (id) => {
  if (!(await confirmDialog({ title: 'Complete Appointment?', body: 'Mark this visit as completed?', confirmLabel: 'Yes, complete' }))) return;
  try {
    await api.patch(`/api/admin/appointments/${id}/complete`);
    toast.success('Appointment completed.');
    fetchData();
  } catch (err) { toast.error(err.message || 'Failed.'); }
};

window.cancelAppt = async (id) => {
  if (!(await confirmDialog({ title: 'Cancel Appointment?', body: 'Are you sure? This will free the slot for other patients.', danger: true, confirmLabel: 'Yes, cancel' }))) return;
  try {
    await api.patch(`/api/admin/appointments/${id}/cancel`, { reason: 'Cancelled by clinic' });
    toast.success('Appointment cancelled.');
    fetchData();
  } catch (err) { toast.error(err.message || 'Failed.'); }
};

init();
