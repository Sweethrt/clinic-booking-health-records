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
    els.doctors.innerHTML = `<p class="text-muted">No doctors listed at this clinic yet.</p>`;
  } else {
    els.doctors.innerHTML = clinic.doctors.map(d => `
      <a class="doctor-card reveal" href="/doctor.html?id=${d._id}">
        <div class="doctor-card__avatar">${getInitials(d.fullName)}</div>
        <div class="doctor-card__info">
          <h3 class="doctor-card__name">${escapeHtml(d.fullName)}</h3>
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

  initScrollReveal();
}

function getInitials(name) {
  return (name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

init();
