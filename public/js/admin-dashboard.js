// admin-dashboard.js — Overview for clinic admins.

import { initAdmin } from '/js/admin-common.js';
import { api } from '/js/api.js';

async function init() {
  const user = await initAdmin('dashboard');
  if (!user) return;

  try {
    const res = await api.get('/api/admin/stats');
    renderStats(res.stats);
    document.getElementById('loading').classList.add('hidden');
    document.getElementById('content').classList.remove('hidden');
  } catch (err) {
    document.getElementById('loading').innerHTML = `<h2 class="text-danger">Error loading dashboard</h2><p class="text-muted">Please try again later.</p>`;
  }
}

function renderStats(stats) {
  document.getElementById('stat-today').textContent = stats.counts.today;
  document.getElementById('stat-week').textContent = stats.counts.thisWeek;
  document.getElementById('stat-upcoming').textContent = stats.counts.upcoming;
  document.getElementById('stat-doctors').textContent = stats.doctors.active;

  const container = document.getElementById('next-appt-container');
  const appt = stats.nextAppointment;

  if (!appt) {
    container.innerHTML = `
      <div class="card text-center" style="padding: var(--sp-8);">
        <p class="text-muted">No upcoming appointments scheduled.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: var(--sp-4);">
        <div>
          <h3 style="font-size: var(--fs-lg); margin-bottom: var(--sp-1);">${appt.patient.fullName}</h3>
          <p class="text-muted text-sm">with ${appt.doctor.fullName}</p>
        </div>
        <span class="badge badge--success">Confirmed</span>
      </div>
      <div style="background: var(--bg-subtle); border-radius: var(--radius-md); padding: var(--sp-4); display: flex; gap: var(--sp-4); flex-wrap: wrap;">
        <div>
          <span class="text-xs text-subtle block mb-1">Date</span>
          <strong class="text-sm">${appt.startAt.split('T')[0]}</strong>
        </div>
        <div>
          <span class="text-xs text-subtle block mb-1">Time</span>
          <strong class="text-sm">${appt.startAt.split('T')[1].slice(0, 5)}</strong>
        </div>
        <div>
          <span class="text-xs text-subtle block mb-1">Reference</span>
          <strong class="text-sm">${appt.reference}</strong>
        </div>
      </div>
    </div>
  `;
}

init();
