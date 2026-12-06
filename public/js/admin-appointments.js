// admin-appointments.js — with Epic 6 admin notes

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
};

async function init() {
  const user = await initAdmin('appointments');
  if (!user) return;
  attachFilters();
  attachDelegatedActions();
  fetchData();
}

function attachFilters() {
  let timeout;
  const debounce = () => { clearTimeout(timeout); timeout = setTimeout(fetchData, 300); };
  els.fStatus.onchange = fetchData;
  els.fDate.onchange = fetchData;
  els.fQ.oninput = debounce;
}

function attachDelegatedActions() {
  els.tbody.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === 'complete') completeAppt(id);
    else if (action === 'cancel') cancelAppt(id);
    else if (action === 'note') openNotesModal(id, btn.dataset.ref, btn.dataset.notes);
  });
}

async function fetchData() {
  els.loading.classList.remove('hidden');
  loading.classList.add('fade-in');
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
    els.table.classList.add('fade-in');
  table.classList.add('fade-in');
  } catch {
    els.loading.innerHTML = `<p class="text-danger">Failed to load appointments.</p>`;
  }
}

function renderTable(appointments) {
  if (appointments.length === 0) {
    els.tbody.innerHTML = `
      <tr>
        <td colspan="6" style="padding: 0;">
          <div class="empty-state" style="border: none; background: transparent;">
            <div class="empty-state__icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            </div>
            <h3 class="empty-state__title">No appointments found</h3>
            <p class="empty-state__text">Try adjusting your filters or search query.</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  els.tbody.innerHTML = appointments.map((appt) => {
    let statusClass = 'badge--neutral';
    if (appt.status === 'confirmed') statusClass = 'badge--success';
    if (appt.status === 'completed') statusClass = 'badge--info';
    if (appt.status === 'cancelled') statusClass = 'badge--danger';

    const canAction = appt.status === 'confirmed';
    const hasNotes = appt.adminNotes && appt.adminNotes.text;
    const noteIcon = hasNotes ? '<span class="badge badge--violet" style="margin-left: 6px;">Note</span>' : '';

    return `
      <tr>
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
            <button class="btn btn--ghost btn--sm" data-action="note" data-id="${appt._id}" data-ref="${appt.reference}" data-notes="${escapeHtml(appt.adminNotes?.text || '')}" title="Add/edit non-clinical note">${hasNotes ? 'Edit note' : 'Add note'}</button>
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

async function completeAppt(id) {
  if (!(await confirmDialog({ title: 'Complete Appointment?', body: 'Mark this visit as completed?', confirmLabel: 'Yes, complete' }))) return;
  try { await api.patch(`/api/admin/appointments/${id}/complete`); toast.success('Appointment completed.'); fetchData(); }
  catch (err) { toast.error(err.message || 'Failed.'); }
}

async function cancelAppt(id) {
  if (!(await confirmDialog({ title: 'Cancel Appointment?', body: 'Are you sure? This will free the slot for other patients.', danger: true, confirmLabel: 'Yes, cancel' }))) return;
  try { await api.patch(`/api/admin/appointments/${id}/cancel`, { reason: 'Cancelled by clinic' }); toast.success('Appointment cancelled.'); fetchData(); }
  catch (err) { toast.error(err.message || 'Failed.'); }
}

function openNotesModal(id, reference, existingText) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal" style="max-width: 560px;">
      <h2>Non-clinical note</h2>
      <p class="text-sm text-muted" style="margin-bottom: var(--sp-2);">Appointment ${escapeHtml(reference)}</p>
      <div class="badge badge--amber" style="margin-bottom: var(--sp-4); display: inline-block;">Logistics only — no diagnoses, prescriptions, or results</div>
      <form id="notes-form">
        <div class="form-group">
          <label for="notes-text" class="form-label">Note to patient</label>
          <textarea id="notes-text" name="text" class="form-control" rows="4" maxlength="1000" placeholder="e.g., Please bring your insurance card next time."></textarea>
          <p class="form-hint">Non-clinical only. Max 1000 characters. The patient will see this on their dashboard.</p>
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
      toast.success('Note saved. The patient will see it on their dashboard.');
      backdrop.remove();
      fetchData();
    } catch (err) {
      btn.disabled = false; btn.classList.remove('is-loading');
      toast.error(err.message || 'Failed to save note.');
    }
  };
}

init();


