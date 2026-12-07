// doctor.js — renders doctor profile and availability with a visual calendar.

import { api } from '/js/api.js';
import { getCurrentUser } from '/js/auth.js';
import { toast } from '/js/toast.js';


const els = {
  loading: document.getElementById('loading-doctor'),
  content: document.getElementById('doctor-content'),
  name: document.getElementById('doc-name'),
  avatar: document.getElementById('doc-avatar'),
  specialty: document.getElementById('doc-specialty'),
  clinic: document.getElementById('doc-clinic'),
  bio: document.getElementById('doc-bio'),
  availability: document.getElementById('availability-container'),
  srAnnouncements: document.getElementById('sr-announcements')
};

let currentDoctorId = null;
let isLoggedIn = false;
let availableDays = [];
let selectedDayIndex = 0;

async function init() {
  const params = new URLSearchParams(window.location.search);
  const doctorId = params.get('id');
  currentDoctorId = doctorId;
  
  if (!doctorId) {
    window.location.href = '/clinics.html';
    return;
  }

  try {
    const [docRes, user] = await Promise.all([
      api.get(`/api/doctors/${doctorId}`),
      getCurrentUser()
    ]);

    isLoggedIn = !!user;
    renderProfile(docRes.doctor);
    
    // Pass the WAT date string to avoid UTC timezone bugs
    await loadAvailability(doctorId, new Date().toISOString().split('T')[0]);
    
    connectSSE();
  } catch (err) {
    console.error(err);
    els.loading.innerHTML = `<h2 class="text-danger">Doctor not found.</h2><a href="/clinics.html" class="btn btn--secondary mt-4">Back to directory</a>`;
  }
}

function connectSSE() {
  try {
    const eventSource = new EventSource('/api/events/stream');

    eventSource.addEventListener('slot_booked', (e) => {
      const data = JSON.parse(e.data);
      if (data.doctorId === currentDoctorId) {
        removeSlotFromUI(data.startAt);
      }
    });

    eventSource.addEventListener('slot_freed', (e) => {
      const data = JSON.parse(e.data);
      if (data.doctorId === currentDoctorId) {
        refreshAvailabilitySilently();
      }
    });
  } catch (e) {
    console.warn('SSE not supported', e);
  }
}

function removeSlotFromUI(startAtStr) {
  const btn = document.querySelector(`.slot-btn[data-startat="${startAtStr}"]`);
  if (btn) {
    btn.style.opacity = '0.3';
    btn.style.textDecoration = 'line-through';
    btn.style.pointerEvents = 'none';
    btn.title = "Just booked by someone else";
    btn.innerText = "Taken";
    if (els.srAnnouncements) els.srAnnouncements.textContent = 'An appointment slot was just booked by another patient. The availability has been updated.';
    toast.info("Someone just booked a slot. Availability updated.");
  }
}

function renderProfile(doctor) {
  document.title = `${doctor.fullName} — ClearSlot`;
  els.avatar.textContent = getInitials(doctor.fullName);
  
  els.name.innerHTML = `${escapeHtml(doctor.fullName)} 
    <span class="verified-badge" title="Verified Doctor" style="display: ${doctor.isVerified ? "inline-flex" : "none"};">
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path fill-rule="evenodd" clip-rule="evenodd" d="M8.603 3.799A4.49 4.49 0 0112 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 013.498 1.307 4.491 4.491 0 011.307 3.497A4.49 4.49 0 0121.75 12a4.49 4.49 0 01-1.549 3.397 4.491 4.491 0 01-1.307 3.497 4.491 4.491 0 01-3.497 1.307A4.49 4.49 0 0112 21.75a4.49 4.49 0 01-3.397-1.549 4.49 4.49 0 01-3.498-1.306 4.491 4.491 0 01-1.307-3.498A4.49 4.49 0 012.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.49 0 011.307-3.497 4.49 4.49 0 013.497-1.307zm7.007 6.387a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" />
      </svg>
    </span>`;

  els.specialty.textContent = doctor.specialty;
  els.bio.textContent = doctor.bio || 'No biography available.';
  
  if (doctor.clinic) {
    els.clinic.innerHTML = `at <a href="/clinic-details.html?id=${doctor.clinic._id}" class="text-brand">${escapeHtml(doctor.clinic.name)}</a>`;
  }

  els.loading.classList.add('hidden');
  els.content.classList.remove('hidden');
  els.content.classList.add('fade-in');
}

async function loadAvailability(doctorId, todayStr) {
  els.availability.innerHTML = `
    <div class="skeleton-days">
      <div class="skeleton-day"></div><div class="skeleton-day"></div><div class="skeleton-day"></div>
    </div>
  `;

  try {
    const res = await api.get(`/api/doctors/${doctorId}/availability?from=${todayStr}&days=14`);
    availableDays = (res.availability.days || []).filter(d => d.slots && d.slots.length > 0);
    
    if (availableDays.length === 0) {
      els.availability.innerHTML = `
        <div class="empty-state">
          <div class="empty-state__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 16l6-6M9 10l6 6"/></svg>
          </div>
          <h3 class="empty-state__title">Fully booked</h3>
          <p class="empty-state__text">This doctor does not have any open slots in the next 14 days. Please check back later or choose another doctor.</p>
          <a href="/clinics.html" class="btn btn--secondary">Browse other clinics</a>
        </div>
      `;
      return;
    }

    selectedDayIndex = 0;
    renderCalendar();
  } catch (err) {
    els.availability.innerHTML = `<p class="text-danger text-center py-4">Could not load availability. Please try again later.</p>`;
  }
}

async function refreshAvailabilitySilently() {
  try {
    const res = await api.get(`/api/doctors/${currentDoctorId}/availability?from=${new Date().toISOString().split('T')[0]}&days=14`);
    availableDays = (res.availability.days || []).filter(d => d.slots && d.slots.length > 0);
    
    if (availableDays.length > 0 && (!availableDays[selectedDayIndex] || availableDays[selectedDayIndex].slots.length === 0)) {
      selectedDayIndex = 0;
    }
    
    if (availableDays.length === 0) {
       els.availability.innerHTML = `<p class="text-muted text-center py-4">No slots available.</p>`;
    } else {
       renderCalendar();
    }
  } catch { /* ignore */ }
}

function renderCalendar() {
  const calendarHtml = availableDays.map((day, index) => {
    const dateObj = new Date(day.date + 'T12:00:00Z');
    const dow = dateObj.toLocaleDateString('en-NG', { weekday: 'short', timeZone: 'Africa/Lagos' });
    const dateNum = dateObj.getDate();
    const isActive = index === selectedDayIndex ? 'is-active' : '';
    
    return `
      <button type="button" class="calendar-day ${isActive}" data-index="${index}">
        <span class="calendar-day__dow">${dow}</span>
        <span class="calendar-day__date">${dateNum}</span>
      </button>
    `;
  }).join('');

  els.availability.innerHTML = `
    <div class="calendar-strip" id="calendar-strip">
      ${calendarHtml}
    </div>
    <div class="slots-container" id="slots-container"></div>
  `;

  document.querySelectorAll('.calendar-day').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.calendar-day').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      selectedDayIndex = parseInt(btn.dataset.index, 10);
      renderSlots();
    });
  });

  renderSlots();
}

function renderSlots() {
  const container = document.getElementById('slots-container');
  const day = availableDays[selectedDayIndex];
  
  if (!day || !day.slots || day.slots.length === 0) {
    container.innerHTML = `<p class="text-muted text-sm text-center py-4">No slots available on this day.</p>`;
    return;
  }

  const dateObj = new Date(day.date + 'T12:00:00Z');
  const friendlyDate = dateObj.toLocaleDateString('en-NG', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'Africa/Lagos' });

  container.innerHTML = `
    <div class="slots-title">Available times for ${friendlyDate}</div>
    <div class="availability-slots">
      ${day.slots.map(s => {
        const bookingUrl = `/booking.html?doctorId=${currentDoctorId}&startAt=${encodeURIComponent(s.startAt)}`;
        const href = isLoggedIn ? bookingUrl : `/login.html?next=${encodeURIComponent(bookingUrl)}`;
        return `<a href="${href}" class="slot-btn" data-startat="${s.startAt}" title="Book at ${s.display}">${s.display}</a>`;
      }).join('')}
    </div>
  `;
}

function getInitials(name) {
  return (name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

init();


