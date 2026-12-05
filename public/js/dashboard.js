// dashboard.js — Patient dashboard logic.
// Fetches the one-call dashboard payload, renders sections, handles tabs,
// and manages cancel/reschedule modals.

import { requireRole, getCurrentUser } from '/js/auth.js';
import { api, ApiError } from '/js/api.js';
import { toast } from '/js/toast.js';
import { confirmDialog } from '/js/modal.js';
import { formatWATFriendlyDate } from '/js/format.js';

// Global state
let state = {
  data: null,
  activeTab: 'upcoming',
  rescheduleAppt: null,
  rescheduleSlot: null,
  availabilityDays: []
};

const els = {
  loading: document.getElementById('dashboard-loading'),
  content: document.getElementById('dashboard-content'),
  
  // Header
  greeting: document.getElementById('greeting-text'),
  today: document.getElementById('today-text'),
  avatar: document.getElementById('profile-avatar'),
  
  // Hero card
  nextContainer: document.getElementById('next-appointment-container'),
  nextDoc: document.getElementById('next-doc-name'),
  nextClinic: document.getElementById('next-clinic-name'),
  nextDate: document.getElementById('next-date'),
  nextTime: document.getElementById('next-time'),
  nextCountdown: document.getElementById('next-countdown'),
  nextCountdownLabel: document.getElementById('next-countdown-label'),
  
  // Counts
  countUpcoming: document.getElementById('count-upcoming'),
  countHistory: document.getElementById('count-history'),
  countCancelled: document.getElementById('count-cancelled'),
  
  // Lists
  listUpcoming: document.getElementById('tab-upcoming'),
  listHistory: document.getElementById('tab-history'),
  listCancelled: document.getElementById('tab-cancelled')
};

// Modals (created dynamically to keep HTML clean)
let rescheduleModalEl = null;

async function init() {
  // 1. Verify auth
  const user = await requireRole('patient');
  if (!user) return;

  try {
    // 2. Fetch dashboard data
    const { dashboard } = await api.get('/api/dashboard');
    state.data = dashboard;
    
    // 3. Render
    renderHeader(dashboard.welcome);
    renderNextAppointment(dashboard.nextAppointment);
    renderCounts(dashboard.counts);
    renderAllTabs(dashboard);
    
    // Show content
    els.loading.classList.add('hidden');
    els.content.classList.remove('hidden');
    
    attachEventListeners();
    
  } catch (err) {
    els.loading.innerHTML = `<div class="container section text-center"><h2 class="text-danger">Could not load dashboard</h2><p>Please refresh the page or try again later.</p></div>`;
  }
}

// ==========================================
// RENDERING
// ==========================================

function renderHeader(welcome) {
  els.greeting.textContent = `${welcome.greeting}, ${welcome.firstName}`;
  els.today.textContent = `Today is ${formatWATFriendlyDate(new Date())}.`;
  els.avatar.textContent = getInitials(welcome.fullName);
}

function renderNextAppointment(appt) {
  if (!appt) {
    els.nextContainer.classList.add('hidden');
    return;
  }

  els.nextDoc.textContent = appt.doctor.fullName;
  els.nextClinic.textContent = `${appt.clinic.name} · ${appt.clinic.area}`;
  els.nextDate.textContent = appt.displayDate;
  els.nextTime.textContent = `${appt.displayStart} - ${appt.displayEnd}`;

  const cd = appt.countdown;
  if (cd.isToday) {
    els.nextCountdown.textContent = 'Today';
    els.nextCountdownLabel.textContent = 'Starts at ' + appt.displayStart;
  } else if (cd.isTomorrow) {
    els.nextCountdown.textContent = '1';
    els.nextCountdownLabel.textContent = 'Day away';
  } else {
    els.nextCountdown.textContent = cd.daysUntil;
    els.nextCountdownLabel.textContent = cd.daysUntil === 1 ? 'Day away' : 'Days away';
  }

  els.nextContainer.classList.remove('hidden');

  // Wire up buttons
  document.getElementById('next-reschedule-btn').onclick = () => openRescheduleModal(appt);
  document.getElementById('next-cancel-btn').onclick = () => handleCancel(appt);
}

function renderCounts(counts) {
  els.countUpcoming.textContent = counts.upcoming;
  els.countHistory.textContent = counts.completed; // History tab is completed only
  els.countCancelled.textContent = counts.cancelled;
}

function renderAllTabs(data) {
  renderList(els.listUpcoming, data.upcoming, 'upcoming');
  
  // Filter out completed from recentHistory for the History tab
  const completedOnly = data.recentHistory.filter(a => a.status === 'completed');
  renderList(els.listHistory, completedOnly, 'completed');
  
  const cancelledOnly = data.recentHistory.filter(a => a.status === 'cancelled');
  renderList(els.listCancelled, cancelledOnly, 'cancelled');
}

function renderList(container, appointments, type) {
  if (appointments.length === 0) {
    container.innerHTML = `
      <div class="empty-tab">
        <h3 class="empty-tab__title">No ${type} appointments</h3>
        <p>${type === 'upcoming' ? "You don't have any upcoming visits." : `You have no ${type} appointments.`}</p>
        ${type === 'upcoming' ? '<a href="/clinics.html" class="btn btn--primary mt-2">Book an appointment</a>' : ''}
      </div>
    `;
    return;
  }

  container.innerHTML = appointments.map(appt => {
    const d = new Date(appt.startAt);
    const month = d.toLocaleDateString('en-NG', { month: 'short' });
    const day = d.getDate();
    
    // Build actions based on type
    let actions = '';
    if (type === 'upcoming') {
      actions = `
        <button class="btn btn--secondary btn--sm" data-reschedule="${appt._id}">Reschedule</button>
        <button class="btn btn--ghost btn--sm" data-cancel="${appt._id}">Cancel</button>
      `;
    } else if (type === 'completed') {
      actions = `<a href="/clinic-details.html?id=${appt.clinic._id}" class="btn btn--secondary btn--sm">Book again</a>`;
    } else if (type === 'cancelled') {
      actions = `<a href="/clinic-details.html?id=${appt.clinic._id}" class="btn btn--secondary btn--sm">Rebook</a>`;
    }

    return `
      <div class="appointment-row">
        <div class="appointment-row__main">
          <div class="appointment-row__date-badge">
            <span class="appointment-row__date-month">${month}</span>
            <span class="appointment-row__date-day">${day}</span>
          </div>
          <div class="appointment-row__info">
            <h3 class="appointment-row__doctor">${escapeHtml(appt.doctor.fullName)}</h3>
            <p class="appointment-row__meta">${appt.displayStart} · ${escapeHtml(appt.clinic.name)}</p>
            <p class="appointment-row__meta text-xs text-subtle mt-1">Ref: ${appt.reference}</p>
          </div>
        </div>
        <div class="appointment-row__actions">
          ${actions}
        </div>
      </div>
    `;
  }).join('');

  // Attach events for buttons in this list
  if (type === 'upcoming') {
    container.querySelectorAll('[data-cancel]').forEach(btn => {
      btn.onclick = () => {
        const appt = appointments.find(a => a._id === btn.dataset.cancel);
        if (appt) handleCancel(appt);
      };
    });
    container.querySelectorAll('[data-reschedule]').forEach(btn => {
      btn.onclick = () => {
        const appt = appointments.find(a => a._id === btn.dataset.reschedule);
        if (appt) openRescheduleModal(appt);
      };
    });
  }
}

// ==========================================
// ACTIONS: CANCEL
// ==========================================

async function handleCancel(appt) {
  const confirmed = await confirmDialog({
    title: 'Cancel appointment?',
    body: `Are you sure you want to cancel your appointment with ${appt.doctor.fullName} on ${appt.displayDate}? This action cannot be undone.`,
    confirmLabel: 'Yes, cancel',
    danger: true
  });

  if (!confirmed) return;

  try {
    await api.patch(`/api/appointments/${appt._id}/cancel`, {});
    toast.success('Appointment cancelled.');
    // Reload the dashboard
    window.location.reload();
  } catch (err) {
    if (err instanceof ApiError) {
      toast.error(err.message || 'Could not cancel appointment.');
    } else {
      toast.error('An unexpected error occurred.');
    }
  }
}

// ==========================================
// ACTIONS: RESCHEDULE
// ==========================================

async function openRescheduleModal(appt) {
  state.rescheduleAppt = appt;
  state.rescheduleSlot = null;
  state.availabilityDays = [];

  // Build modal DOM if it doesn't exist
  if (!rescheduleModalEl) {
    rescheduleModalEl = document.createElement('div');
    rescheduleModalEl.className = 'modal-backdrop';
    rescheduleModalEl.innerHTML = `
      <div class="modal" style="max-width: 540px;">
        <div class="reschedule-modal__header">
          <h2>Reschedule</h2>
          <p>Pick a new date and time for your appointment with ${appt.doctor.fullName}.</p>
        </div>
        
        <div id="reschedule-loading" class="text-center py-6">
          <p class="text-muted">Loading available slots...</p>
        </div>
        
        <div id="reschedule-content" class="hidden">
          <div class="reschedule-days" id="reschedule-days-container"></div>
          <div class="reschedule-slots-grid" id="reschedule-slots-container"></div>
        </div>

        <div class="modal__actions mt-6">
          <button type="button" class="btn btn--ghost" id="reschedule-cancel-btn">Cancel</button>
          <button type="button" class="btn btn--primary" id="reschedule-confirm-btn" disabled>Confirm new time</button>
        </div>
      </div>
    `;
    document.body.appendChild(rescheduleModalEl);
    
    // Close on backdrop click
    rescheduleModalEl.addEventListener('click', (e) => {
      if (e.target === rescheduleModalEl) closeRescheduleModal();
    });
    
    document.getElementById('reschedule-cancel-btn').onclick = closeRescheduleModal;
    document.getElementById('reschedule-confirm-btn').onclick = handleRescheduleSubmit;
  }

  // Reset modal state
  document.getElementById('reschedule-loading').classList.remove('hidden');
  document.getElementById('reschedule-content').classList.add('hidden');
  document.getElementById('reschedule-confirm-btn').disabled = true;
  
  // Show modal
  rescheduleModalEl.style.display = 'grid';
  document.body.style.overflow = 'hidden';

  // Fetch availability for the doctor
  try {
    const today = new Date().toISOString().split('T')[0];
    const res = await api.get(`/api/doctors/${appt.doctor._id}/availability?from=${today}&days=14`);
    
    // Filter days that have slots
    state.availabilityDays = res.availability.days.filter(d => d.slots.length > 0);
    
    document.getElementById('reschedule-loading').classList.add('hidden');
    document.getElementById('reschedule-content').classList.remove('hidden');
    
    if (state.availabilityDays.length === 0) {
      document.getElementById('reschedule-content').innerHTML = '<p class="text-muted text-center">No availability found in the next 14 days.</p>';
      return;
    }
    
    renderRescheduleDays();
    
  } catch (err) {
    document.getElementById('reschedule-loading').innerHTML = '<p class="text-danger text-center">Could not load availability. Please try again.</p>';
  }
}

function closeRescheduleModal() {
  if (rescheduleModalEl) {
    rescheduleModalEl.style.display = 'none';
    document.body.style.overflow = '';
  }
}

function renderRescheduleDays() {
  const container = document.getElementById('reschedule-days-container');
  container.innerHTML = state.availabilityDays.map((day, i) => {
    const d = new Date(day.date + 'T12:00:00Z');
    const dow = d.toLocaleDateString('en-NG', { weekday: 'short' });
    const date = d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
    
    return `
      <button type="button" class="reschedule-day-btn ${i === 0 ? 'is-selected' : ''}" data-index="${i}">
        <span class="reschedule-day-btn__dow">${dow}</span>
        <span class="reschedule-day-btn__date">${date}</span>
      </button>
    `;
  }).join('');

  container.querySelectorAll('.reschedule-day-btn').forEach(btn => {
    btn.onclick = () => {
      container.querySelectorAll('.reschedule-day-btn').forEach(b => b.classList.remove('is-selected'));
      btn.classList.add('is-selected');
      renderRescheduleSlots(parseInt(btn.dataset.index, 10));
    };
  });

  // Render slots for the first day
  renderRescheduleSlots(0);
}

function renderRescheduleSlots(dayIndex) {
  const day = state.availabilityDays[dayIndex];
  const container = document.getElementById('reschedule-slots-container');
  
  container.innerHTML = day.slots.map(slot => `
    <button type="button" class="reschedule-slot-btn" data-start="${slot.startAt}" data-display="${slot.display}">
      ${slot.display}
    </button>
  `).join('');

  container.querySelectorAll('.reschedule-slot-btn').forEach(btn => {
    btn.onclick = () => {
      container.querySelectorAll('.reschedule-slot-btn').forEach(b => b.classList.remove('is-selected'));
      btn.classList.add('is-selected');
      state.rescheduleSlot = btn.dataset.start;
      document.getElementById('reschedule-confirm-btn').disabled = false;
    };
  });
  
  // Reset selection
  state.rescheduleSlot = null;
  document.getElementById('reschedule-confirm-btn').disabled = true;
}

async function handleRescheduleSubmit() {
  if (!state.rescheduleSlot || !state.rescheduleAppt) return;
  
  const btn = document.getElementById('reschedule-confirm-btn');
  btn.disabled = true;
  btn.classList.add('is-loading');
  
  try {
    await api.patch(`/api/appointments/${state.rescheduleAppt._id}/reschedule`, {
      startAt: state.rescheduleSlot
    });
    
    toast.success('Appointment rescheduled.');
    closeRescheduleModal();
    window.location.reload();
    
  } catch (err) {
    btn.disabled = false;
    btn.classList.remove('is-loading');
    
    if (err instanceof ApiError) {
      if (err.status === 409) {
        toast.error('That slot was just taken. Please pick another.');
        // Refresh slots
        openRescheduleModal(state.rescheduleAppt);
      } else {
        toast.error(err.message || 'Could not reschedule.');
      }
    } else {
      toast.error('An unexpected error occurred.');
    }
  }
}

// ==========================================
// EVENTS & UTILITIES
// ==========================================

function attachEventListeners() {
  // Tab switching
  document.querySelectorAll('.dashboard-tab').forEach(tab => {
    tab.onclick = () => {
      // Update active tab button
      document.querySelectorAll('.dashboard-tab').forEach(t => {
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');

      // Show correct list
      const target = tab.dataset.tab;
      state.activeTab = target;
      
      els.listUpcoming.classList.add('hidden');
      els.listHistory.classList.add('hidden');
      els.listCancelled.classList.add('hidden');
      
      document.getElementById(`tab-${target}`).classList.remove('hidden');
    };
  });
}

function getInitials(name) {
  return (name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

init();
