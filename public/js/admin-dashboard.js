// admin-dashboard.js — Overview for clinic admins with pure CSS analytics.

import { initAdmin } from '/js/admin-common.js';
import { api } from '/js/api.js';

async function init() {
  const user = await initAdmin('dashboard');
  if (!user) return;

  try {
    const res = await api.get('/api/admin/stats');
    renderStats(res.stats);
    renderChart();
    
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
      <div class="card text-center" style="padding: var(--sp-6);">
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

function renderChart() {
  const container = document.getElementById('chart-container');
  
  // Mock data for the demo. In v2, this would fetch from an endpoint.
  const data = [
    { label: 'Week 1', value: 12 },
    { label: 'Week 2', value: 19 },
    { label: 'Week 3', value: 15 },
    { label: 'Week 4', value: 25 }
  ];

  // Find the max value to calculate percentage heights
  const max = Math.max(...data.map(d => d.value));

  container.innerHTML = `
    <div style="display: flex; align-items: flex-end; justify-content: space-around; height: 200px; padding-top: var(--sp-6); border-bottom: 2px solid var(--border-default);">
      ${data.map(d => {
        const heightPct = (d.value / max) * 100;
        return `
          <div style="display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%; width: 40px;">
            <span style="font-size: var(--fs-xs); font-weight: 600; color: var(--fg-muted); margin-bottom: 4px;">${d.value}</span>
            <div style="height: ${heightPct}%; width: 100%; background: var(--gradient-brand); border-radius: 4px 4px 0 0; transition: height 1s ease-out;"></div>
          </div>
        `;
      }).join('')}
    </div>
    <div style="display: flex; justify-content: space-around; padding-top: var(--sp-2);">
      ${data.map(d => `
        <div style="width: 40px; text-align: center; font-size: var(--fs-xs); color: var(--fg-subtle);">${d.label}</span>
      `).join('')}
    </div>
  `;
}

init();
