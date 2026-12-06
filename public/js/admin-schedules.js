// admin-schedules.js

import { initAdmin } from '/js/admin-common.js';
import { api } from '/js/api.js';
import { toast } from '/js/toast.js';
import { confirmDialog } from '/js/modal.js';

const els = {
  select: document.getElementById('doctor-select'),
  addBtn: document.getElementById('add-schedule-btn'),
  loading: document.getElementById('loading'),
  content: document.getElementById('schedules-content'),
  empty: document.getElementById('empty-state')
};

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
let currentDoctorId = null;

async function init() {
  const user = await initAdmin('schedules');
  if (!user) return;

  await loadDoctors();

  els.select.onchange = () => {
    if (els.select.value) {
      currentDoctorId = els.select.value;
      els.addBtn.disabled = false;
      loadSchedules();
    } else {
      currentDoctorId = null;
      els.addBtn.disabled = true;
      els.content.classList.add('hidden');
      els.empty.classList.remove('hidden');
  empty.classList.add('fade-in');
    }
  };

  els.addBtn.onclick = () => openScheduleModal();

  // CSP-safe removal via delegated listener
  els.content.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="remove-block"]');
    if (!btn) return;
    removeBlock(btn.dataset.id);
  });
}

async function loadDoctors() {
  try {
    const { data } = await api.get('/api/admin/doctors?active=true');
    data.forEach(d => {
      const opt = document.createElement('option');
      opt.value = d._id;
      opt.textContent = `${d.fullName} (${d.specialty})`;
      els.select.appendChild(opt);
    });
  } catch (err) {
    toast.error('Failed to load doctors.');
  }
}

async function loadSchedules() {
  els.empty.classList.add('hidden');
  els.content.classList.add('hidden');
  els.loading.classList.remove('hidden');
  loading.classList.add('fade-in');

  try {
    const { data } = await api.get(`/api/admin/doctors/${currentDoctorId}/schedules`);
    renderSchedules(data);
    els.loading.classList.add('hidden');
    els.content.classList.remove('hidden');
  content.classList.add('fade-in');
  } catch (err) {
    toast.error('Failed to load schedules.');
    els.loading.classList.add('hidden');
    els.empty.classList.remove('hidden');
  empty.classList.add('fade-in');
  }
}

function renderSchedules(blocks) {
  const container = els.content;

  if (blocks.length === 0) {
    container.innerHTML = `<div class="text-center py-8 text-muted">No schedule blocks defined for this doctor.</div>`;
    return;
  }

  const grouped = {};
  blocks.forEach(b => {
    if (!grouped[b.weekday]) grouped[b.weekday] = [];
    grouped[b.weekday].push(b);
  });

  container.innerHTML = DAYS.map(day => {
    if (!grouped[day]) return '';

    const blocksHtml = grouped[day].map(b => `
      <div class="schedule-block">
        <span>${b.startTime} - ${b.endTime}</span>
        <button class="schedule-block__remove" type="button" data-action="remove-block" data-id="${b._id}" title="Remove block">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>
    `).join('');

    return `
      <div class="schedule-day">
        <h3>${day}</h3>
        <div class="schedule-blocks">${blocksHtml}</div>
      </div>
    `;
  }).join('');
}

async function removeBlock(id) {
  if (!(await confirmDialog({ title: 'Remove this block?', body: 'This will remove the block from the schedule. If there are upcoming appointments, deletion will be blocked.', danger: true, confirmLabel: 'Remove' }))) return;
  try {
    await api.del(`/api/admin/schedules/${id}`);
    toast.success('Schedule block removed.');
    loadSchedules();
  } catch (err) {
    if (err.status === 409) {
      const refs = err.details?.conflictingReferences?.join(', ') || 'some appointments';
      toast.error(`Cannot remove: ${err.message} (${refs})`);
    } else {
      toast.error(err.message || 'Failed to remove block.');
    }
  }
}

function openScheduleModal() {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal" style="max-width: 400px;">
      <h2>Add Schedule Block</h2>
      <form id="sched-form" class="mt-4">
        <div class="form-group">
          <label class="form-label">Day of Week</label>
          <select name="weekday" class="form-control" required>
            ${DAYS.map(d => `<option value="${d}">${d.charAt(0).toUpperCase() + d.slice(1)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Start Time (24h)</label>
          <input type="time" name="startTime" class="form-control" required>
        </div>
        <div class="form-group">
          <label class="form-label">End Time (24h)</label>
          <input type="time" name="endTime" class="form-control" required>
        </div>
        <div class="modal__actions mt-6">
          <button type="button" class="btn btn--ghost" id="sched-cancel">Cancel</button>
          <button type="submit" class="btn btn--primary" id="sched-submit">Add Block</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(backdrop);

  const form = backdrop.querySelector('#sched-form');
  backdrop.querySelector('#sched-cancel').onclick = () => backdrop.remove();
  backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.remove(); };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = backdrop.querySelector('#sched-submit');
    btn.disabled = true; btn.classList.add('is-loading');

    const payload = Object.fromEntries(new FormData(form).entries());

    try {
      await api.post(`/api/admin/doctors/${currentDoctorId}/schedules`, payload);
      toast.success('Block added.');
      backdrop.remove();
      loadSchedules();
    } catch (err) {
      btn.disabled = false; btn.classList.remove('is-loading');
      toast.error(err.message || 'Failed to add block (check for overlaps).');
    }
  };
}

init();

