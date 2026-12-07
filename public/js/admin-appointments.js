import { initAdmin, escapeHtml } from '/js/admin-common.js';
import { api } from '/js/api.js';
import { toast } from '/js/toast.js';
import { confirmDialog } from '/js/modal.js';

const els = {
  loading: document.getElementById('loading'),
  table: document.getElementById('table-container'),
  tbody: document.getElementById('appts-tbody'),
  fStatus: document.getElementById('filter-status'),
  fDate: document.getElementById('filter-date'),
  fQ: document.getElementById('filter-q'),
  exportBtn: document.getElementById('export-csv-btn'),
  selectAllBtn: document.getElementById('select-all'),
  bulkBar: document.getElementById('bulk-action-bar'),
  bulkCount: document.getElementById('bulk-count'),
  bulkComplete: document.getElementById('bulk-complete-btn'),
  bulkCancel: document.getElementById('bulk-cancel-btn')
};

let currentAppointments = [];

async function init() {
  const user = await initAdmin('appointments');
  if (!user) return;

  attachFilters();
  attachEvents();
  fetchData();
}

function attachFilters() {
  let timeout;
  const debounce = () => { clearTimeout(timeout); timeout = setTimeout(fetchData, 300); };
  els.fStatus.onchange = fetchData;
  els.fDate.onchange = fetchData;
  els.fQ.oninput = debounce;
}

function attachEvents() {
  els.tbody.addEventListener('click', handleRowActions);

  // Select All Checkbox
  els.selectAllBtn.addEventListener('change', (e) => {
    const isChecked = e.target.checked;
    document.querySelectorAll('.row-checkbox').forEach(cb => cb.checked = isChecked);
    updateBulkBar();
  });

  // Individual Checkboxes
  els.tbody.addEventListener('change', (e) => {
    if (e.target.classList.contains('row-checkbox')) updateBulkBar();
  });

  // Bulk Buttons
  els.bulkComplete.addEventListener('click', () => handleBulkAction('completed'));
  els.bulkCancel.addEventListener('click', () => handleBulkAction('cancelled'));
  
  // CSV Export
  els.exportBtn.addEventListener('click', exportToCSV);
}

async function fetchData() {
  els.loading.classList.remove('hidden');
  els.table.classList.add('hidden');
  els.selectAllBtn.checked = false;
  updateBulkBar();

  const params = new URLSearchParams();
  if (els.fStatus.value) params.set('status', els.fStatus.value);
  if (els.fDate.value) params.set('date', els.fDate.value);
  if (els.fQ.value) params.set('q', els.fQ.value);

  try {
    const { data } = await api.get(`/api/admin/appointments?${params.toString()}`);
    currentAppointments = data;
    renderTable(data);
    els.loading.classList.add('hidden');
    els.table.classList.remove('hidden');
  } catch {
    els.loading.innerHTML = `<p class="text-danger">Failed to load appointments.</p>`;
  }
}

function renderTable(appointments) {
  if (appointments.length === 0) {
    els.tbody.innerHTML = `<tr><td colspan="7" style="padding:0;"><div class="empty-state" style="border:none;"><h3 class="empty-state__title">No appointments found</h3><p class="empty-state__text">Try adjusting your filters.</p></div></td></tr>`;
    return;
  }

  els.tbody.innerHTML = appointments.map(appt => {
    let statusClass = 'badge--neutral';
    if (appt.status === 'confirmed') statusClass = 'badge--success';
    if (appt.status === 'completed') statusClass = 'badge--info';
    if (appt.status === 'cancelled') statusClass = 'badge--danger';

    const canAction = appt.status === 'confirmed';
    const hasNotes = appt.adminNotes && appt.adminNotes.text;
    const noteIcon = hasNotes ? '<span class="badge badge--violet" style="margin-left: 6px;">Note</span>' : '';

    return `
      <tr>
        <td data-label="Select" style="width: 40px;">
          ${canAction ? `<input type="checkbox" class="row-checkbox" value="${appt._id}">` : ''}
        </td>
        <td data-label="Date & Time">
          <div class="text-sm font-semibold">${appt.displayDate}</div>
          <div class="text-xs text-muted mt-1">${appt.displayStart} - ${appt.displayEnd}</div>
        </td>
        <td data-label="Patient">
          <div class="text-sm font-semibold">${escapeHtml(appt.patient.fullName)}</div>
          <div class="text-xs text-muted mt-1">${escapeHtml(appt.patient.phone)}</div>
        </td>
        <td data-label="Doctor">${escapeHtml(appt.doctor.fullName)}</td>
        <td data-label="Ref"><span class="font-mono text-xs">${appt.reference}${noteIcon}</span></td>
        <td data-label="Status"><span class="badge ${statusClass}">${appt.status}</span></td>
        <td data-label="Actions">
          <div class="table-actions">
            <button class="btn btn--ghost btn--sm" data-action="note" data-id="${appt._id}" data-ref="${appt.reference}" data-notes="${escapeHtml(appt.adminNotes?.text || '')}">${hasNotes ? 'Edit note' : 'Add note'}</button>
            ${canAction ? `
              <button class="btn btn--primary btn--sm" data-action="complete" data-id="${appt._id}">Complete</button>
              <button class="btn btn--ghost btn--sm text-danger" data-action="cancel" data-id="${appt._id}">Cancel</button>
            ` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// --- Bulk Actions Logic ---
function getSelectedIds() {
  return Array.from(document.querySelectorAll('.row-checkbox:checked')).map(cb => cb.value);
}

function updateBulkBar() {
  const selected = getSelectedIds();
  if (selected.length > 0) {
    els.bulkBar.classList.remove('hidden');
    els.bulkCount.textContent = selected.length;
  } else {
    els.bulkBar.classList.add('hidden');
  }
}

async function handleBulkAction(status) {
  const ids = getSelectedIds();
  if (ids.length === 0) return;

  const actionText = status === 'completed' ? 'complete' : 'cancel';
  const ok = await confirmDialog({ 
    title: `Bulk ${actionText}?`, 
    body: `Are you sure you want to ${actionText} ${ids.length} appointments?`, 
    danger: status === 'cancelled',
    confirmLabel: `Yes, ${actionText}`
  });
  
  if (!ok) return;

  try {
    const res = await api.patch('/api/admin/appointments/bulk', { ids, status });
    toast.success(`${res.updatedCount} appointments marked as ${status}.`);
    fetchData();
  } catch (err) {
    toast.error(err.message || 'Failed to update.');
  }
}

// --- CSV Export Logic ---
function exportToCSV() {
  if (currentAppointments.length === 0) {
    toast.info('No data to export.');
    return;
  }

  const headers = ['Reference', 'Date', 'Time', 'Patient Name', 'Patient Phone', 'Doctor', 'Status', 'Notes'];
  const rows = currentAppointments.map(a => [
    a.reference,
    a.displayDate,
    a.displayStart,
    a.patient.fullName,
    a.patient.phone,
    a.doctor.fullName,
    a.status,
    (a.notes || '').replace(/,/g, ';') // Prevent CSV breakage from commas
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `clearslot-appointments-${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// --- Single Row Actions ---
async function handleRowActions(e) {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  
  if (action === 'complete') {
    if (await confirmDialog({ title: 'Complete Appointment?', body: 'Mark this visit as completed?', confirmLabel: 'Yes, complete' })) {
      try { await api.patch(`/api/admin/appointments/${id}/complete`); toast.success('Completed.'); fetchData(); } catch (err) { toast.error(err.message); }
    }
  } else if (action === 'cancel') {
    if (await confirmDialog({ title: 'Cancel Appointment?', body: 'Are you sure?', danger: true, confirmLabel: 'Yes, cancel' })) {
      try { await api.patch(`/api/admin/appointments/${id}/cancel`, { reason: 'Cancelled by clinic' }); toast.success('Cancelled.'); fetchData(); } catch (err) { toast.error(err.message); }
    }
  } else if (action === 'note') {
    openNotesModal(id, btn.dataset.ref, btn.dataset.notes);
  }
}

// --- Notes Modal (Existing) ---
function openNotesModal(id, reference, existingText) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal" style="max-width: 560px;">
      <h2>Non-clinical note</h2>
      <p class="text-sm text-muted" style="margin-bottom: var(--sp-2);">Appointment ${escapeHtml(reference)}</p>
      <div class="badge badge--amber" style="margin-bottom: var(--sp-4); display: inline-block;">Logistics only — no clinical info</div>
      <form id="notes-form">
        <div class="form-group">
          <textarea id="notes-text" name="text" class="form-control" rows="4" maxlength="1000" placeholder="e.g., Please bring your insurance card next time."></textarea>
        </div>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" id="notes-cancel">Cancel</button>
          <button type="submit" class="btn btn--primary" id="notes-save">Save note</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(backdrop);

  const form = backdrop.querySelector('#notes-form');
  const textarea = backdrop.querySelector('#notes-text');
  textarea.value = existingText || '';
  backdrop.querySelector('#notes-cancel').onclick = () => backdrop.remove();
  backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.remove(); };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = backdrop.querySelector('#notes-save');
    btn.disabled = true; btn.classList.add('is-loading');
    try {
      await api.patch(`/api/admin/appointments/${id}/notes`, { text: textarea.value });
      toast.success('Note saved.');
      backdrop.remove();
      fetchData();
    } catch (err) {
      btn.disabled = false; btn.classList.remove('is-loading');
      toast.error(err.message || 'Failed to save note.');
    }
  };
}

init();
