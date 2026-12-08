import { initAdmin, escapeHtml } from '/js/admin-common.js';
import { api } from '/js/api.js';
import { toast } from '/js/toast.js';
import { confirmDialog } from '/js/modal.js';

const els = {
  loading: document.getElementById('loading'),
  table: document.getElementById('table-container'),
  tbody: document.getElementById('clinics-tbody'),
  addBtn: document.getElementById('add-clinic-btn')
};

const SPECIALTIES = [
  'General Practice', 'Pediatrics', 'Internal Medicine',
  'Obstetrics & Gynaecology', 'Dermatology', 'Cardiology'
];

async function init() {
  const user = await initAdmin('clinics');
  if (!user) return;

  els.addBtn.onclick = () => openClinicModal();
  
  els.tbody.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.action === 'edit') editClinic(id);
    else if (btn.dataset.action === 'suspend') suspendClinic(id);
    else if (btn.dataset.action === 'delete') deleteClinic(id);
  });

  fetchClinics();
}

async function fetchClinics() {
  els.loading.classList.remove('hidden');
  els.table.classList.add('hidden');

  try {
    const { data } = await api.get('/api/admin/clinics');
    renderTable(data);
    els.loading.classList.add('hidden');
    els.table.classList.remove('hidden');
  } catch (err) {
    els.loading.innerHTML = `<p class="text-danger">Failed to load clinics.</p>`;
  }
}

function renderTable(clinics) {
  if (clinics.length === 0) {
    els.tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted py-6">No clinics found.</td></tr>`;
    return;
  }

  els.tbody.innerHTML = clinics.map(c => `
    <tr>
      <td data-label="Clinic Name">
        <div class="text-sm font-semibold">${escapeHtml(c.name)}</div>
      </td>
      <td data-label="Location">${escapeHtml(c.area)}, ${escapeHtml(c.city)}</td>
      <td data-label="Specialties">
        <div style="display: flex; gap: 4px; flex-wrap: wrap;">
          ${c.specialties.slice(0, 2).map(s => `<span class="badge badge--neutral">${s}</span>`).join('')}
          ${c.specialties.length > 2 ? `<span class="badge badge--neutral">+${c.specialties.length - 2}</span>` : ''}
        </div>
      </td>
      <td data-label="Status">
        ${c.isActive ? '<span class="badge badge--success">Active</span>' : '<span class="badge badge--danger">Suspended</span>'}
      </td>
      <td data-label="Actions">
        <div class="table-actions">
          <button class="btn btn--secondary btn--sm" data-action="edit" data-id="${c._id}">Edit</button>
          ${c.isActive 
            ? `<button class="btn btn--ghost btn--sm text-danger" data-action="suspend" data-id="${c._id}">Suspend</button>`
            : `<button class="btn btn--ghost btn--sm text-brand" data-action="suspend" data-id="${c._id}">Activate</button>`}
          <button class="btn btn--ghost btn--sm text-danger" data-action="delete" data-id="${c._id}">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');
}

async function editClinic(id) {
  try {
    const { data } = await api.get('/api/clinics'); // Public list returns full data
    const clinic = data.find(c => c._id === id);
    if (clinic) openClinicModal(clinic);
  } catch (err) { toast.error('Failed to load clinic details.'); }
}

async function suspendClinic(id) {
  const action = await confirmDialog({ title: 'Toggle Status?', body: 'This will hide or show the clinic on the public directory.', confirmLabel: 'Yes, toggle' });
  if (!action) return;
  try {
    await api.patch(`/api/admin/clinics/${id}/suspend`);
    toast.success('Clinic status updated.');
    fetchClinics();
  } catch (err) { toast.error('Failed to update status.'); }
}

async function deleteClinic(id) {
  const action = await confirmDialog({ title: 'Delete Clinic?', body: 'Are you sure? This cannot be undone.', danger: true, confirmLabel: 'Delete' });
  if (!action) return;
  try {
    await api.del(`/api/admin/clinics/${id}`);
    toast.success('Clinic deleted.');
    fetchClinics();
  } catch (err) { toast.error(err.message || 'Failed to delete. (Does it still have doctors?)'); }
}

function openClinicModal(clinic = null) {
  const isEdit = !!clinic;
  const title = isEdit ? 'Edit Clinic' : 'Add Clinic';

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal" style="max-width: 600px;">
      <h2>${title}</h2>
      <form id="clinic-form" class="mt-4">
        <div class="profile-form__row">
          <div class="form-group">
            <label class="form-label">Clinic Name</label>
            <input type="text" name="name" class="form-control" required value="${isEdit ? escapeHtml(clinic.name) : ''}">
          </div>
          <div class="form-group">
            <label class="form-label">Phone</label>
            <input type="tel" name="phone" class="form-control" required value="${isEdit ? escapeHtml(clinic.phone) : ''}">
          </div>
        </div>
        
        <div class="profile-form__row">
          <div class="form-group">
            <label class="form-label">Email</label>
            <input type="email" name="email" class="form-control" required value="${isEdit ? escapeHtml(clinic.email) : ''}">
          </div>
          <div class="form-group">
            <label class="form-label">City</label>
            <input type="text" name="city" class="form-control" required value="${isEdit ? escapeHtml(clinic.city) : ''}">
          </div>
        </div>

        <div class="profile-form__row">
          <div class="form-group">
            <label class="form-label">Area</label>
            <input type="text" name="area" class="form-control" required value="${isEdit ? escapeHtml(clinic.area) : ''}">
          </div>
          <div class="form-group">
            <label class="form-label">Street Address</label>
            <input type="text" name="address" class="form-control" required value="${isEdit ? escapeHtml(clinic.address) : ''}">
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Description</label>
          <textarea name="description" class="form-control" rows="2" required maxlength="800">${isEdit ? escapeHtml(clinic.description) : ''}</textarea>
        </div>

        <div class="form-group">
          <label class="form-label">Specialties</label>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            ${SPECIALTIES.map(s => `
              <label style="display: flex; align-items: center; gap: 8px; font-size: var(--fs-sm);">
                <input type="checkbox" name="specialties" value="${s}" ${isEdit && clinic.specialties.includes(s) ? 'checked' : ''}>
                ${s}
              </label>
            `).join('')}
          </div>
        </div>

        <div class="modal__actions mt-6">
          <button type="button" class="btn btn--ghost" id="clinic-cancel">Cancel</button>
          <button type="submit" class="btn btn--primary" id="clinic-submit">${isEdit ? 'Save Changes' : 'Add Clinic'}</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(backdrop);

  const form = backdrop.querySelector('#clinic-form');
  backdrop.querySelector('#clinic-cancel').onclick = () => backdrop.remove();
  backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.remove(); };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = backdrop.querySelector('#clinic-submit');
    btn.disabled = true; btn.classList.add('is-loading');

    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    
    // Extract specialties array manually
    payload.specialties = Array.from(form.querySelectorAll('input[name="specialties"]:checked')).map(cb => cb.value);
    
    if (payload.specialties.length === 0) {
      toast.error('Select at least one specialty.');
      btn.disabled = false; btn.classList.remove('is-loading');
      return;
    }

    try {
      if (isEdit) {
        await api.patch(`/api/admin/clinics/${clinic._id}`, payload);
      } else {
        await api.post('/api/admin/clinics', payload);
      }
      toast.success(isEdit ? 'Clinic updated.' : 'Clinic added.');
      backdrop.remove();
      fetchClinics();
    } catch (err) {
      btn.disabled = false; btn.classList.remove('is-loading');
      toast.error(err.message || 'Failed to save clinic.');
    }
  };
}

init();
