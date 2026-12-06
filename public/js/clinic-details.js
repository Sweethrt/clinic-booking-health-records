// clinic-details.js — fetches clinic by ID, renders header, doctors, and hours.

import { api } from '/js/api.js';
import { initScrollReveal } from '/js/animations.js';

const els = {
  heroLoading: document.getElementById('loading-hero'),
  heroContent: document.getElementById('clinic-hero-content'),
  name: document.getElementById('clinic-name'),
  address: document.getElementById('clinic-address'),
  monogram: document.getElementById('clinic-monogram'),
  specialties: document.getElementById('clinic-specialties'),
  description: document.getElementById('clinic-description'),
  phone: document.getElementById('clinic-contact-phone'),
  email: document.getElementById('clinic-contact-email'),
  doctors: document.getElementById('doctor-grid'),
  hours: document.getElementById('opening-hours')
};

async function init() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  
  if (!id) {
    window.location.href = '/clinics.html';
    return;
  }

  try {
    const res = await api.get(`/api/clinics/${id}`);
    render(res.clinic);
  } catch (err) {
    console.error(err);
    els.heroLoading.innerHTML = `<h2 class="text-danger">Clinic not found.</h2><a href="/clinics.html" class="btn btn--secondary mt-4">Back to directory</a>`;
  }
}

function render(clinic) {
  // Header
  document.title = `${clinic.name} — ClearSlot`;
  els.monogram.textContent = getInitials(clinic.name);
  els.name.textContent = clinic.name;
  els.address.textContent = `${clinic.address}, ${clinic.area}, ${clinic.city}`;
  els.description.textContent = clinic.description;
  els.phone.textContent = clinic.phone;
  els.email.textContent = clinic.email;
  
  // Specialties
  els.specialties.innerHTML = clinic.specialties.map(s => `<span class="badge badge--success">${escapeHtml(s)}</span>`).join('');
  
  // Hours
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  els.hours.innerHTML = days.map(day => {
    const h = clinic.openingHours[day];
    const label = day.charAt(0).toUpperCase() + day.slice(1);
    if (h.closed) {
      return `<li><span>${label}</span><span class="text-subtle">Closed</span></li>`;
    }
    return `<li><span>${label}</span><span>${h.open} - ${h.close}</span></li>`;
  }).join('');

  // Doctors
  if (!clinic.doctors || clinic.doctors.length === 0) {
    els.doctors.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1; padding: var(--sp-8) var(--sp-4); border: none;">
        <div class="empty-state__icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
        </div>
        <h3 class="empty-state__title">No doctors listed</h3>
        <p class="empty-state__text">This clinic hasn't added any doctors to the directory yet.</p>
      </div>
    `;
  } else {
    els.doctors.innerHTML = clinic.doctors.map(d => `
      <a class="doctor-card reveal" href="/doctor.html?id=${d._id}">
        <div class="doctor-card__avatar">${getInitials(d.fullName)}</div>
        <div class="doctor-card__info">
          <h3 class="doctor-card__name">
            ${escapeHtml(d.fullName)}
            <span class="verified-badge" title="Verified Doctor" style="display: ${d.isVerified ? "inline-flex" : "none"};">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path fill-rule="evenodd" clip-rule="evenodd" d="M8.603 3.799A4.49 4.49 0 0112 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 013.498 1.307 4.491 4.491 0 011.307 3.497A4.49 4.49 0 0121.75 12a4.49 4.49 0 01-1.549 3.397 4.491 4.491 0 01-1.307 3.497 4.491 4.491 0 01-3.497 1.307A4.49 4.49 0 0112 21.75a4.49 4.49 0 01-3.397-1.549 4.49 4.49 0 01-3.498-1.306 4.491 4.491 0 01-1.307-3.498A4.49 4.49 0 012.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.49 0 011.307-3.497 4.49 4.49 0 013.497-1.307zm7.007 6.387a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" />
              </svg>
            </span>
          </h3>
          <span class="badge badge--info">${escapeHtml(d.specialty)}</span>
          <p class="doctor-card__bio">${escapeHtml(d.bio || '')}</p>
        </div>
        <div class="doctor-card__action">
          <span class="btn btn--ghost btn--sm">View Profile &rarr;</span>
        </div>
      </a>
    `).join('');
  }

  // Swap visibility
  els.heroLoading.classList.add('hidden');
  els.heroContent.classList.remove('hidden');
  els.heroContent.classList.add('fade-in');

  initScrollReveal();
}

function getInitials(name) {
  return (name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

init();
