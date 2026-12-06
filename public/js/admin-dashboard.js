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
  const ctx = document.getElementById('appointments-chart');
  if (!ctx) return;

  // Create a beautiful gradient for the area chart fill
  const gradient = ctx.getContext('2d').createLinearGradient(0, 0, 0, 300);
  gradient.addColorStop(0, 'rgba(31, 164, 142, 0.35)'); // teal-400
  gradient.addColorStop(1, 'rgba(31, 164, 142, 0.0)');

  new Chart(ctx, {
    type: 'line',
    data: {
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      datasets: [{
        label: 'Appointments',
        data: [12, 19, 15, 25, 22, 30, 18], // Mock data for the demo
        borderColor: '#0b6d5a', // teal-600
        backgroundColor: gradient,
        borderWidth: 3,
        pointBackgroundColor: '#ffffff',
        pointBorderColor: '#0b6d5a',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
        fill: true,
        tension: 0.4 // This gives the smooth, curved line effect
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: { display: false }, // We don't need a legend for a single dataset
        tooltip: {
          backgroundColor: '#0f1a17',
          padding: 12,
          titleFont: { size: 14, family: 'system-ui', weight: '600' },
          bodyFont: { size: 14, family: 'system-ui' },
          displayColors: false,
          callbacks: {
            label: function(context) {
              return context.parsed.y + ' appointments';
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: { 
            color: 'rgba(15, 26, 23, 0.06)', 
            drawBorder: false 
          },
          ticks: { 
            color: '#6a8b83',
            font: { size: 12 }
          }
        },
        x: {
          grid: { display: false },
          ticks: { 
            color: '#6a8b83',
            font: { size: 12 }
          }
        }
      }
    }
  });
}

init();

