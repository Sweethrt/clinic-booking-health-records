// dashboard.js — Patient dashboard. Includes admin notes and reviews.

import { requireRole } from '/js/auth.js';
import { api, ApiError } from '/js/api.js';
import { toast } from '/js/toast.js';
import { confirmDialog } from '/js/modal.js';
import { formatWATFriendlyDate } from '/js/format.js';

let state = {
  data: null,
  activeTab: 'upcoming',
  rescheduleAppt: null,
  rescheduleSlot: null,
  availabilityDays: [],
};

const els = {
  loading: document.getElementById('dashboard-loading'),
  content: document.getElementById('dashboard-content'),
  greeting: document.getElementById('greeting-text'),
  today: document.getElementById('today-text'),
  avatar: document.getElementById('profile-avatar'),
  nextContainer: document.getElementById('next-appointment-container'),
  nextDoc: document.getElementById('next-doc-name'),
  nextClinic: document.getElementById('next-clinic-name'),
  nextDate: document.getElementById('next-date'),
  nextTime: document.getElementById('next-time'),
  nextCountdown: document.getElementById('next-countdown'),
  nextCountdownLabel: document.getElementById('next-countdown-label'),
  countUpcoming: document.getElementById('count-upcoming'),
  countHistory: document.getElementById('count-history'),
  countCancelled: document.getElementById('count-cancelled'),
  listUpcoming: document.getElementById('tab-upcoming'),
  listHistory: document.getElementById('tab-history'),
  listCancelled: document.getElementById('tab-cancelled'),
};

let rescheduleModalEl = null;
let reviewModalEl = null;

async function init() {
  const user = await requireRole('patient');
  if (!user) return;
  try {
    const { dashboard } = await api.get('/api/dashboard');
    state.data = dashboard;
    renderHeader(dashboard.welcome);
    renderNextAppointment(dashboard.nextAppointment);
    renderCounts(dashboard.counts);
    renderAllTabs(dashboard);
    els.loading.classList.add('hidden');
    els.content.classList.remove('hidden');
    els.content.classList.add('fade-in');
    attachEventListeners();
  } catch {
    els.loading.innerHTML = `<div class="container section text-center"><h2 class="text-danger">Could not load dashboard</h2><p>Please refresh the page or try again later.</p></div>`;
  }
}

function renderHeader(w) {
  els.greeting.textContent = `${w.greeting}, ${w.firstName}`;
  els.today.textContent = `Today is ${formatWATFriendlyDate(new Date())}.`;
  els.avatar.textContent = getInitials(w.fullName);
}

function renderNextAppointment(appt) {
  if (!appt) { els.nextContainer.classList.add('hidden'); return; }
  els.nextDoc.textContent = appt.doctor.fullName;
  els.nextClinic.textContent = `${appt.clinic.name} · ${appt.clinic.area}`;
  els.nextDate.textContent = appt.displayDate;
  els.nextTime.textContent = `${appt.displayStart} - ${appt.displayEnd}`;
  const cd = appt.countdown;
  if (cd.isToday) { els.nextCountdown.textContent = 'Today'; els.nextCountdownLabel.textContent = 'Starts at ' + appt.displayStart; }
  else if (cd.isTomorrow) { els.nextCountdown.textContent = '1'; els.nextCountdownLabel.textContent = 'Day away'; }
  else { els.nextCountdown.textContent = cd.daysUntil; els.nextCountdownLabel.textContent = cd.daysUntil === 1 ? 'Day away' : 'Days away'; }
  els.nextContainer.classList.remove('hidden');
  document.getElementById('next-reschedule-btn').onclick = () => openRescheduleModal(appt);
  document.getElementById('next-cancel-btn').onclick = () => handleCancel(appt);
}

function renderCounts(c) {
  els.countUpcoming.textContent = c.upcoming;
  els.countHistory.textContent = c.completed;
  els.countCancelled.textContent = c.cancelled;
}

function renderAllTabs(data) {
  renderList(els.listUpcoming, data.upcoming, 'upcoming');
  const completedOnly = data.recentHistory.filter(a => a.status === 'completed');
  renderList(els.listHistory, completedOnly, 'completed');
  const cancelledOnly = data.recentHistory.filter(a => a.status === 'cancelled');
  renderList(els.listCancelled, cancelledOnly, 'cancelled');
}

function renderAdminNotesBlock(appt) {
  if (!appt.adminNotes || !appt.adminNotes.text) return '';
  const updated = appt.adminNotes.updatedAt ? new Date(appt.adminNotes.updatedAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  return `
    <div style="margin-top: var(--sp-3); padding: var(--sp-3); background: var(--color-teal-50); border-left: 3px solid var(--color-teal-500); border-radius: var(--radius-sm); font-size: var(--fs-sm);">
      <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
        <span style="font-weight: 600; color: var(--color-teal-800);">Note from clinic</span>
        <span class="text-xs text-subtle">${updated}</span>
      </div>
      <div style="color: var(--fg-default); white-space: pre-wrap; line-height: var(--lh-relaxed);">${escapeHtml(appt.adminNotes.text)}</div>
    </div>
  `;
}

function renderList(container, appointments, type) {
  if (appointments.length === 0) {
    let icon = '', title = '', text = '', action = '';
    if (type === 'upcoming') {
      icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M16 16h-6v-4l3 2 3-2v4z"/></svg>';
      title = 'No upcoming visits';
      text = "You don't have any appointments scheduled. Find a clinic to book your next visit.";
      action = '<a href="/clinics.html" class="btn btn--primary">Find a clinic</a>';
    } else if (type === 'completed') {
      icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>';
      title = 'No past visits';
      text = "You haven't completed any appointments yet. Your medical history will appear here.";
    } else if (type === 'cancelled') {
      icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
      title = 'No cancelled visits';
      text = "You don't have any cancelled appointments. That's a good thing!";
    }
    container.innerHTML = `<div class="empty-state"><div class="empty-state__icon">${icon}</div><h3 class="empty-state__title">${title}</h3><p class="empty-state__text">${text}</p>${action}</div>`;
    return;
  }

  container.innerHTML = appointments.map(appt => {
    const d = new Date(appt.startAt);
    const month = d.toLocaleDateString('en-NG', { month: 'short' });
    const day = d.getDate();
    
    let actions = '';
    if (type === 'upcoming') {
      actions = `
        <button class="btn btn--secondary btn--sm" data-reschedule="${appt._id}">Reschedule</button>
        <button class="btn btn--ghost btn--sm" data-cancel="${appt._id}">Cancel</button>`;
    } else if (type === 'completed') {
      const hasReviewed = state.data.reviewedAppointmentIds.includes(appt._id);
      actions = `
        ${!hasReviewed ? `<button class="btn btn--primary btn--sm" data-review="${appt._id}">Leave Review</button>` : `<span class="text-xs text-muted">Reviewed</span>`}
        <a href="/clinic-details.html?id=${appt.clinic._id}" class="btn btn--secondary btn--sm">Book again</a>`;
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
            ${renderAdminNotesBlock(appt)}
          </div>
        </div>
        <div class="appointment-row__actions">${actions}</div>
      </div>`;
  }).join('');

  if (type === 'upcoming') {
    container.querySelectorAll('[data-cancel]').forEach(btn => {
      btn.onclick = () => { const a = appointments.find(x => x._id === btn.dataset.cancel); if (a) handleCancel(a); };
    });
    container.querySelectorAll('[data-reschedule]').forEach(btn => {
      btn.onclick = () => { const a = appointments.find(x => x._id === btn.dataset.reschedule); if (a) openRescheduleModal(a); };
    });
  } else if (type === 'completed') {
    container.querySelectorAll('[data-review]').forEach(btn => {
      btn.onclick = () => { const a = appointments.find(x => x._id === btn.dataset.review); if (a) openReviewModal(a); };
    });
  }
}

// ... [Keep handleCancel and openRescheduleModal functions identical] ...

async function handleCancel(appt) {
  const ok = await confirmDialog({ title: 'Cancel appointment?', body: `Are you sure you want to cancel your appointment with ${appt.doctor.fullName} on ${appt.displayDate}?`, confirmLabel: 'Yes, cancel', danger: true });
  if (!ok) return;
  try { await api.patch(`/api/appointments/${appt._id}/cancel`, {}); toast.success('Appointment cancelled.'); window.location.reload(); }
  catch (err) { toast.error(err instanceof ApiError ? err.message : 'Unexpected error.'); }
}

async function openRescheduleModal(appt) {
  state.rescheduleAppt = appt;
  state.rescheduleSlot = null;
  state.availabilityDays = [];
  if (!rescheduleModalEl) {
    rescheduleModalEl = document.createElement('div');
    rescheduleModalEl.className = 'modal-backdrop';
    rescheduleModalEl.innerHTML = `
      <div class="modal" style="max-width: 540px;">
        <div class="reschedule-modal__header">
          <h2>Reschedule</h2>
          <p>Pick a new date and time for your appointment with ${appt.doctor.fullName}.</p>
        </div>
        <div id="reschedule-loading" class="text-center py-6"><p class="text-muted">Loading available slots...</p></div>
        <div id="reschedule-content" class="hidden">
          <div class="reschedule-days" id="reschedule-days-container"></div>
          <div class="reschedule-slots-grid" id="reschedule-slots-container"></div>
        </div>
        <div class="modal__actions mt-6">
          <button type="button" class="btn btn--ghost" id="reschedule-cancel-btn">Cancel</button>
          <button type="button" class="btn btn--primary" id="reschedule-confirm-btn" disabled>Confirm new time</button>
        </div>
      </div>`;
    document.body.appendChild(rescheduleModalEl);
    rescheduleModalEl.addEventListener('click', e => { if (e.target === rescheduleModalEl) closeRescheduleModal(); });
    document.getElementById('reschedule-cancel-btn').onclick = closeRescheduleModal;
    document.getElementById('reschedule-confirm-btn').onclick = handleRescheduleSubmit;
  }
  document.getElementById('reschedule-loading').classList.remove('hidden');
  document.getElementById('reschedule-content').classList.add('hidden');
  document.getElementById('reschedule-confirm-btn').disabled = true;
  rescheduleModalEl.style.display = 'grid';
  document.body.style.overflow = 'hidden';
  try {
    const today = new Date().toISOString().split('T')[0];
    const res = await api.get(`/api/doctors/${appt.doctor._id}/availability?from=${today}&days=14`);
    state.availabilityDays = res.availability.days.filter(d => d.slots.length > 0);
    document.getElementById('reschedule-loading').classList.add('hidden');
    document.getElementById('reschedule-content').classList.remove('hidden');
    if (state.availabilityDays.length === 0) {
      document.getElementById('reschedule-content').innerHTML = '<p class="text-muted text-center">No availability in the next 14 days.</p>';
      return;
    }
    renderRescheduleDays();
  } catch {
    document.getElementById('reschedule-loading').innerHTML = '<p class="text-danger text-center">Could not load availability.</p>';
  }
}

function closeRescheduleModal() {
  if (rescheduleModalEl) { rescheduleModalEl.style.display = 'none'; document.body.style.overflow = ''; }
}

function renderRescheduleDays() {
  const container = document.getElementById('reschedule-days-container');
  container.innerHTML = state.availabilityDays.map((day, i) => {
    const d = new Date(day.date + 'T12:00:00Z');
    const dow = d.toLocaleDateString('en-NG', { weekday: 'short' });
    const date = d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
    return `<button type="button" class="reschedule-day-btn ${i === 0 ? 'is-selected' : ''}" data-index="${i}"><span class="reschedule-day-btn__dow">${dow}</span><span class="reschedule-day-btn__date">${date}</span></button>`;
  }).join('');
  container.querySelectorAll('.reschedule-day-btn').forEach(btn => {
    btn.onclick = () => {
      container.querySelectorAll('.reschedule-day-btn').forEach(b => b.classList.remove('is-selected'));
      btn.classList.add('is-selected');
      renderRescheduleSlots(parseInt(btn.dataset.index, 10));
    };
  });
  renderRescheduleSlots(0);
}

function renderRescheduleSlots(dayIndex) {
  const day = state.availabilityDays[dayIndex];
  const container = document.getElementById('reschedule-slots-container');
  container.innerHTML = day.slots.map(slot => `<button type="button" class="reschedule-slot-btn" data-start="${slot.startAt}" data-display="${slot.display}">${slot.display}</button>`).join('');
  container.querySelectorAll('.reschedule-slot-btn').forEach(btn => {
    btn.onclick = () => {
      container.querySelectorAll('.reschedule-slot-btn').forEach(b => b.classList.remove('is-selected'));
      btn.classList.add('is-selected');
      state.rescheduleSlot = btn.dataset.start;
      document.getElementById('reschedule-confirm-btn').disabled = false;
    };
  });
  state.rescheduleSlot = null;
  document.getElementById('reschedule-confirm-btn').disabled = true;
}

async function handleRescheduleSubmit() {
  if (!state.rescheduleSlot || !state.rescheduleAppt) return;
  const btn = document.getElementById('reschedule-confirm-btn');
  btn.disabled = true; btn.classList.add('is-loading');
  try {
    await api.patch(`/api/appointments/${state.rescheduleAppt._id}/reschedule`, { startAt: state.rescheduleSlot });
    toast.success('Appointment rescheduled.');
    closeRescheduleModal();
    window.location.reload();
  } catch (err) {
    btn.disabled = false; btn.classList.remove('is-loading');
    if (err instanceof ApiError && err.status === 409) {
      toast.error('That slot was just taken. Please pick another.');
      openRescheduleModal(state.rescheduleAppt);
    } else {
      toast.error(err.message || 'Could not reschedule.');
    }
  }
}

// ==========================================
// REVIEWS MODAL
// ==========================================

function openReviewModal(appt) {
  if (!reviewModalEl) {
    reviewModalEl = document.createElement('div');
    reviewModalEl.className = 'modal-backdrop';
    document.body.appendChild(reviewModalEl);
    reviewModalEl.addEventListener('click', e => { if (e.target === reviewModalEl) closeReviewModal(); });
  }

  reviewModalEl.innerHTML = `
    <div class="modal" style="max-width: 440px;">
      <h2>Leave a Review</h2>
      <p class="text-sm text-muted mb-4">How was your visit with ${escapeHtml(appt.doctor.fullName)}?</p>
      
      <form id="review-form">
        <div style="display: flex; gap: 8px; justify-content: center; margin-bottom: var(--sp-5); font-size: 2.5rem; cursor: pointer;" id="star-container">
          <span data-val="1" class="star">★</span>
          <span data-val="2" class="star">★</span>
          <span data-val="3" class="star">★</span>
          <span data-val="4" class="star">★</span>
          <span data-val="5" class="star">★</span>
        </div>
        <input type="hidden" name="rating" id="review-rating" value="5" required>
        
        <div class="form-group">
          <label class="form-label">Your feedback</label>
          <textarea name="text" class="form-control" rows="4" placeholder="Tell us about your experience..." required maxlength="500"></textarea>
        </div>

        <div class="modal__actions mt-4">
          <button type="button" class="btn btn--ghost" id="review-cancel">Cancel</button>
          <button type="submit" class="btn btn--primary" id="review-submit">Submit Review</button>
        </div>
      </form>
    </div>
  `;

  // Star rating logic
  const stars = reviewModalEl.querySelectorAll('.star');
  const ratingInput = reviewModalEl.querySelector('#review-rating');
  
  function updateStars(val) {
    stars.forEach(s => {
      s.style.color = Number(s.dataset.val) <= val ? 'var(--color-amber-500)' : 'var(--border-default)';
    });
  }
  updateStars(5); // Default to 5

  stars.forEach(star => {
    star.addEventListener('click', () => {
      const val = Number(star.dataset.val);
      ratingInput.value = val;
      updateStars(val);
    });
  });

  reviewModalEl.querySelector('#review-cancel').onclick = closeReviewModal;

  reviewModalEl.querySelector('#review-form').onsubmit = async (e) => {
    e.preventDefault();
    const btn = reviewModalEl.querySelector('#review-submit');
    btn.disabled = true; btn.classList.add('is-loading');

    const formData = new FormData(e.target);
    const payload = {
      appointmentId: appt._id,
      rating: Number(formData.get('rating')),
      text: formData.get('text')
    };

    try {
      await api.post('/api/reviews', payload);
      toast.success('Thank you! Your review has been submitted for approval.');
      closeReviewModal();
      window.location.reload(); // Reload to update the "Reviewed" status
    } catch (err) {
      btn.disabled = false; btn.classList.remove('is-loading');
      toast.error(err.message || 'Failed to submit review.');
    }
  };

  reviewModalEl.style.display = 'grid';
  document.body.style.overflow = 'hidden';
}

function closeReviewModal() {
  if (reviewModalEl) {
    reviewModalEl.style.display = 'none';
    document.body.style.overflow = '';
  }
}

function attachEventListeners() {
  document.querySelectorAll('.dashboard-tab').forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll('.dashboard-tab').forEach(t => { t.classList.remove('is-active'); t.setAttribute('aria-selected', 'false'); });
      tab.classList.add('is-active'); tab.setAttribute('aria-selected', 'true');
      const target = tab.dataset.tab;
      state.activeTab = target;
      els.listUpcoming.classList.add('hidden');
      els.listHistory.classList.add('hidden');
      els.listCancelled.classList.add('hidden');
      document.getElementById(`tab-${target}`).classList.remove('hidden');
    };
  });
}

function getInitials(n) { return (n || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join(''); }
function escapeHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

init();
