// doctor.js — renders doctor profile and availability, with Live SSE updates.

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
  availability: document.getElementById('availability-container')
};

let currentDoctorId = null;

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

    renderProfile(docRes.doctor);
    await loadAvailability(doctorId, user);
    connectSSE();
  } catch (err) {
    console.error(err);
    els.loading.innerHTML = `<h2 class="text-danger">Doctor not found.</h2><a href="/clinics.html" class="btn btn--secondary mt-4">Back to directory</a>`;
  }
}

function connectSSE() {
  const eventSource = new EventSource('/api/events/stream');

  eventSource.addEventListener('slot_booked', (e) => {
    const data = JSON.parse(e.data);
    // If the event is for the doctor currently being viewed
    if (data.doctorId === currentDoctorId) {
      removeSlotFromUI(data.startAt);
    }
  });

  eventSource.addEventListener('slot_freed', (e) => {
    const data = JSON.parse(e.data);
    if (data.doctorId === currentDoctorId) {
      // To keep the UI clean, we just reload availability for the day.
      // A more complex app would re-inject the specific slot.
      refreshAvailabilitySilently();
    }
  });

  eventSource.onerror = () => {
    // If the connection drops, the browser will automatically try to reconnect.
  };
}

function removeSlotFromUI(startAtStr) {
  const btn = document.querySelector(`.slot-btn[data-startat="${startAtStr}"]`);
  if (btn) {
    // Visually disable and remove link
    btn.style.opacity = '0.3';
    btn.style.textDecoration = 'line-through';
    btn.style.pointerEvents = 'none';
    btn.title = "Just booked by someone else";
    btn.innerText = "Taken";
    
    toast.info("Someone just booked a slot. Availability updated.");
  }
}

function renderProfile(doctor) {
  document.title = `${doctor.fullName} — ClearSlot`;
  els.avatar.textContent = getInitials(doctor.fullName);
  els.name.textContent = doctor.fullName;
  els.specialty.textContent = doctor.specialty;
  els.bio.textContent = doctor.bio || 'No biography available.';
  
  if (doctor.clinic) {
    els.clinic.innerHTML = `at <a href="/clinic-details.html?id=${doctor.clinic._id}" class="text-brand">${escapeHtml(doctor.clinic.name)}</a>`;
  }

  els.loading.classList.add('hidden');
  els.content.classList.remove('hidden');
}

async function loadAvailability(doctorId, user) {
  els.availability.innerHTML = `
    <div class="skeleton-days">
      <div class="skeleton-day"></div><div class="skeleton-day"></div><div class="skeleton-day"></div>
    </div>
  `;

  try {
    const today = new Date().toISOString().split('T')[0];
    const res = await api.get(`/api/doctors/${doctorId}/availability?from=${today}&days=7`);
    renderAvailability(doctorId, res.availability.days, user);
  } catch (err) {
    els.availability.innerHTML = `<p class="text-danger">Could not load availability. Please try again later.</p>`;
  }
}

async function refreshAvailabilitySilently() {
  // Fetch fresh slots without showing the skeletons
  const user = await getCurrentUser();
  const today = new Date().toISOString().split('T')[0];
  try {
    const res = await api.get(`/api/doctors/${currentDoctorId}/availability?from=${today}&days=7`);
    renderAvailability(currentDoctorId, res.availability.days, user);
  } catch { /* ignore */ }
}

function renderAvailability(doctorId, days, user) {
  const daysWithSlots = days.filter(d => d.slots.length > 0);
  const isLoggedIn = !!user;

  if (daysWithSlots.length === 0) {
    els.availability.innerHTML = `
      <div class="empty-state">
        <h3 class="empty-state__title">No availability right now</h3>
        <p class="empty-state__text">This doctor does not have any open slots in the next 7 days.</p>
      </div>
    `;
    return;
  }

  els.availability.innerHTML = daysWithSlots.map(day => {
    const dateObj = new Date(day.date + 'T12:00:00Z');
    const dayName = dateObj.toLocaleDateString('en-NG', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'Africa/Lagos' });

    return `
      <div class="availability-day">
        <div class="availability-day__header">
          <h3>${dayName}</h3>
        </div>
        <div class="availability-slots">
          ${day.slots.map(s => {
            const bookingUrl = `/booking.html?doctorId=${doctorId}&startAt=${encodeURIComponent(s.startAt)}`;
            const href = isLoggedIn ? bookingUrl : `/login.html?next=${encodeURIComponent(bookingUrl)}`;
            // Add data-startat so SSE can target this exact button
            return `<a href="${href}" class="slot-btn" data-startat="${s.startAt}" title="Book at ${s.display}">${s.display}</a>`;
          }).join('')}
        </div>
      </div>
    `;
  }).join('');
}

function getInitials(name) {
  return (name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

init();
