// doctor.js — renders doctor profile and fetches 7-day availability.
// Generates direct booking links if logged in, or login redirect links if not.

import { api } from '/js/api.js';
import { getCurrentUser } from '/js/auth.js';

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

async function init() {
  const params = new URLSearchParams(window.location.search);
  const doctorId = params.get('id');
  
  if (!doctorId) {
    window.location.href = '/clinics.html';
    return;
  }

  try {
    // 1. Fetch Doctor Data and Auth State in parallel
    const [docRes, user] = await Promise.all([
      api.get(`/api/doctors/${doctorId}`),
      getCurrentUser()
    ]);

    renderProfile(docRes.doctor);

    // 2. Fetch Availability (passing auth state so links are generated correctly)
    await loadAvailability(doctorId, user);
  } catch (err) {
    console.error(err);
    els.loading.innerHTML = `<h2 class="text-danger">Doctor not found.</h2><a href="/clinics.html" class="btn btn--secondary mt-4">Back to directory</a>`;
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
    // Fetch next 7 days
    const today = new Date().toISOString().split('T')[0];
    const res = await api.get(`/api/doctors/${doctorId}/availability?from=${today}&days=7`);
    renderAvailability(doctorId, res.availability.days, user);
  } catch (err) {
    els.availability.innerHTML = `<p class="text-danger">Could not load availability. Please try again later.</p>`;
  }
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
            // Build the booking URL using the parent-level doctorId
            const bookingUrl = `/booking.html?doctorId=${doctorId}&startAt=${encodeURIComponent(s.startAt)}`;
            
            // If logged in, go straight to booking. If not, go to login and pass the full booking URL as ?next=
            const href = isLoggedIn ? bookingUrl : `/login.html?next=${encodeURIComponent(bookingUrl)}`;
            
            return `<a href="${href}" class="slot-btn" title="Book at ${s.display}">${s.display}</a>`;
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
