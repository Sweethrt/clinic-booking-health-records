// admin-doctors.js

import { initAdmin, escapeHtml } from '/js/admin-common.js';
import { api } from '/js/api.js';
import { toast } from '/js/toast.js';
import { confirmDialog } from '/js/modal.js';

const els = {
  loading: document.getElementById('loading'),
  table: document.getElementById('table-container'),
  tbody: document.getElementById('doctors-tbody'),
  addBtn: document.getElementById('add-doc-btn'),
  filterActive: document.getElementById('filter-active')
};

const SPECIALTIES = [
  'General Practice', 'Pediatrics', 'Internal Medicine',
  'Obstetrics & Gynaecology', 'Dermatology', 'Cardiology'
];

async function init() {
  const user = await initAdmin('doctors');
  if (!user) return;

  els.addBtn.onclick = () => openDoctorModal();
  els.filterActive.onchange = fetchDoctors;
  els.tbody.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.action === 'edit') editDoc(id);
    else if (btn.dataset.action === 'deactivate') deactivateDoc(id);
    else if (btn.dataset.action === 'reactivate') reactivateDoc(id);
    else if (btn.dataset.action === 'verify') verifyDoc(id);
  });
  fetchDoctors();
}

async function fetchDoctors() {
  els.loading.classList.remove('hidden');
  loading.classList.add('fade-in');
  els.table.classList.add('hidden');

  try {
    const { data } = await api.get('/api/admin/doctors?active=true');
    renderTable(data);
    els.loading.classList.add('hidden');
    els.table.classList.remove('hidden');
    els.table.classList.add('fade-in');
  table.classList.add('fade-in');
  } catch (err) {
    els.loading.innerHTML = `<p class="text-danger">Failed to load doctors.</p>`;
  }
}

function renderTable(doctors) {
  if (doctors.length === 0) {
    els.tbody.innerHTML = `
      <tr>
        <td colspan="5" style="padding: 0;">
          <div class="empty-state" style="border: none; background: transparent;">
            <div class="empty-state__icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
            </div>
            <h3 class="empty-state__title">No doctors yet</h3>
            <p class="empty-state__text">Add your first doctor to start accepting appointments.</p>
            <button class="btn btn--primary mt-2" onclick="document.getElementById('add-doc-btn').click()">+ Add Doctor</button>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  els.tbody.innerHTML = doctors.map(d => `
    <tr>
      <td data-label="Name">
        <div class="text-sm font-semibold">${escapeHtml(d.fullName)}</div>
        <div class="text-xs text-muted mt-1">${escapeHtml(d.email || 'No email')}</div>
      </td>
      <td data-label="Specialty"><span class="badge badge--neutral">${d.specialty}</span></td>
      <td data-label="Duration">${d.consultationDurationMinutes} mins</td>
      <td data-label="Status">
        ${d.isActive 
          ? '<span class="badge badge--success">Active</span>' 
          : '<span class="badge badge--danger">Inactive</span>'}
      </td>
      <td data-label="Actions">
        <div class="table-actions">
          <button class="btn btn--secondary btn--sm" data-action="edit" data-id="${d._id}">Edit</button>
          <button class="btn btn--ghost btn--sm" data-action="verify" data-id="${d._id}">${d.isVerified ? "Unverify" : "Verify"}</button>
          ${d.isActive 
            ? `<button class="btn btn--ghost btn--sm text-danger" data-action="deactivate" data-id="${d._id}">Deactivate</button>`
            : `<button class="btn btn--secondary btn--sm" data-action="reactivate" data-id="${d._id}">Reactivate</button>`}
        </div>
      </td>
    </tr>
  `).join('');
}

async function editDoc(id) {
  try {
    const { doctor } = await api.get(`/api/admin/doctors/${id}`);
    openDoctorModal(doctor);
  } catch (err) { toast.error('Failed to load doctor details.'); }
}

async function verifyDoc(id) {
  try {
    await api.patch(`/api/admin/doctors/${id}/verify`);
    toast.success('Doctor verification status updated.');
    fetchDoctors();
  } catch (err) { toast.error('Failed to verify.'); }
}

async function reactivateDoc(id) {
  try {
    await api.patch(`/api/admin/doctors/${id}/reactivate`);
    toast.success('Doctor reactivated.');
    fetchDoctors();
  } catch (err) { toast.error('Failed to reactivate.'); }
}

async function deactivateDoc(id) {
  if (!(await confirmDialog({ title: 'Deactivate Doctor?', body: 'This will hide them from the public directory. You cannot deactivate if they have upcoming appointments.', danger: true, confirmLabel: 'Deactivate' }))) return;
  try {
    await api.del(`/api/admin/doctors/${id}`);
    toast.success('Doctor deactivated.');
    fetchDoctors();
  } catch (err) {
    toast.error(err.message || 'Failed to deactivate.');
  }
}

function openDoctorModal(doctor = null) {
  const isEdit = !!doctor;
  const title = isEdit ? 'Edit Doctor' : 'Add Doctor';

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal" style="max-width: 500px;">
      <h2>${title}</h2>
      <form id="doc-form" class="mt-4">
        <div class="form-group">
          <label class="form-label">Full Name</label>
          <input type="text" name="fullName" class="form-control" required value="${isEdit ? escapeHtml(doctor.fullName) : ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Specialty</label>
          <select name="specialty" class="form-control" required>
            ${SPECIALTIES.map(s => `<option value="${s}" ${isEdit && doctor.specialty === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Email (optional)</label>
          <input type="email" name="email" class="form-control" value="${isEdit ? escapeHtml(doctor.email || '') : ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Phone (optional)</label>
          <input type="tel" name="phone" class="form-control" value="${isEdit ? escapeHtml(doctor.phone || '') : ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Biography (optional)</label>
          <textarea name="bio" class="form-control" rows="3" maxlength="1000" placeholder="Short professional bio (max 1000 chars)">${isEdit ? escapeHtml(doctor.bio || '') : ''}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label">Consultation Duration (mins)</label>
          <input type="number" name="consultationDurationMinutes" class="form-control" min="10" max="120" required value="${isEdit ? doctor.consultationDurationMinutes : 30}">
        </div>
        <div class="modal__actions mt-6">
          <button type="button" class="btn btn--ghost" id="doc-cancel">Cancel</button>
          <button type="submit" class="btn btn--primary" id="doc-submit">${isEdit ? 'Save Changes' : 'Add Doctor'}</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(backdrop);

  const form = backdrop.querySelector('#doc-form');
  backdrop.querySelector('#doc-cancel').onclick = () => backdrop.remove();
  backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.remove(); };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = backdrop.querySelector('#doc-submit');
    btn.disabled = true; btn.classList.add('is-loading');

    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    payload.consultationDurationMinutes = Number(payload.consultationDurationMinutes);

    try {
      if (isEdit) {
        await api.patch(`/api/admin/doctors/${doctor._id}`, payload);
        toast.success('Doctor updated.');
      } else {
        await api.post('/api/admin/doctors', payload);
        toast.success('Doctor added.');
      }
      backdrop.remove();
      fetchDoctors();
    } catch (err) {
      btn.disabled = false; btn.classList.remove('is-loading');
      toast.error(err.message || 'Failed to save.');
    }
  };
}

init();





