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

let allClinics = [];

async function init() {
  const user = await initAdmin('doctors');
  if (!user) return;

  // Fetch clinics for the dropdown
  try {
    const res = await api.get('/api/clinics?limit=100');
    allClinics = res.data;
  } catch (e) {
    console.warn('Failed to load clinics', e);
  }

  els.addBtn.onclick = () => openDoctorModal();
  
  if (els.filterActive) {
    els.filterActive.onchange = fetchDoctors;
  }

  els.tbody.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.action === 'edit') editDoc(id);
    else if (btn.dataset.action === 'deactivate') deactivateDoc(id);
    else if (btn.dataset.action === 'verify') verifyDoc(id);
  });
  
  fetchDoctors();
}

async function fetchDoctors() {
  els.loading.classList.remove('hidden');
  els.table.classList.add('hidden');

  const activeFilter = els.filterActive ? els.filterActive.value : 'true';
  const query = activeFilter === 'all' ? '' : '?active=true';

  try {
    const { data } = await api.get(`/api/admin/doctors${query}`);
    renderTable(data);
    els.loading.classList.add('hidden');
    els.table.classList.remove('hidden');
    els.table.classList.add('fade-in');
  } catch (err) {
    els.loading.innerHTML = `<p class="text-danger">Failed to load doctors.</p>`;
  }
}

function renderTable(doctors) {
  if (doctors.length === 0) {
    els.tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-6">No doctors found.</td></tr>`;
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
        ${d.isActive ? '<span class="badge badge--success">Active</span>' : '<span class="badge badge--danger">Inactive</span>'}
      </td>
      <td data-label="Actions">
        <div class="table-actions">
          <button class="btn btn--secondary btn--sm" data-action="edit" data-id="${d._id}">Edit</button>
          <button class="btn btn--ghost btn--sm" data-action="verify" data-id="${d._id}">${d.isVerified ? 'Unverify' : 'Verify'}</button>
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

async function deactivateDoc(id) {
  if (!(await confirmDialog({ title: 'Deactivate Doctor?', body: 'This will hide them from the public directory.', danger: true, confirmLabel: 'Deactivate' }))) return;
  try {
    await api.del(`/api/admin/doctors/${id}`);
    toast.success('Doctor deactivated.');
    fetchDoctors();
  } catch (err) { toast.error(err.message || 'Failed to deactivate.'); }
}

async function reactivateDoc(id) {
  try {
    await api.patch(`/api/admin/doctors/${id}/reactivate`);
    toast.success('Doctor reactivated.');
    fetchDoctors();
  } catch (err) { toast.error('Failed to reactivate.'); }
}

function openDoctorModal(doctor = null) {
  const isEdit = !!doctor;
  const title = isEdit ? 'Edit Doctor' : 'Add Doctor';
  
  // Find current clinic ID (handle populated object or string)
  const currentClinicId = isEdit && doctor.clinic ? (doctor.clinic._id || doctor.clinic) : '';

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
          <label class="form-label">Clinic</label>
          <select name="clinic" class="form-control" required>
            ${allClinics.map(c => `<option value="${c._id}" ${currentClinicId === c._id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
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
          <textarea name="bio" class="form-control" rows="3" maxlength="1000">${isEdit ? escapeHtml(doctor.bio || '') : ''}</textarea>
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

    let success = false;
    try {
      if (isEdit) {
        await api.patch(`/api/admin/doctors/${doctor._id}`, payload);
      } else {
        await api.post('/api/admin/doctors', payload);
      }
      success = true;
    } catch (err) {
      btn.disabled = false; btn.classList.remove('is-loading');
      toast.error(err.message || 'Failed to save doctor.');
    }

    if (success) {
      toast.success(isEdit ? 'Doctor updated.' : 'Doctor added.');
      backdrop.remove();
      fetchDoctors(); // Moved outside try/catch to prevent false failures
    }
  };
}

init();
