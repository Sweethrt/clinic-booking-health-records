// booking-confirmation.js — fetches the appointment by ID and renders the receipt.

import { requireAuth } from '/js/auth.js';
import { api, ApiError } from '/js/api.js';

const els = {
  loading: document.getElementById('loading-state'),
  error: document.getElementById('error-state'),
  success: document.getElementById('success-state'),
  
  ref: document.getElementById('ref-code'),
  doc: document.getElementById('r-doctor'),
  clinic: document.getElementById('r-clinic'),
  address: document.getElementById('r-address'),
  date: document.getElementById('r-date'),
  time: document.getElementById('r-time'),
  duration: document.getElementById('r-duration')
};

async function init() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');

  if (!id) {
    showErrorState();
    return;
  }

  // Ensure user is logged in
  const user = await requireAuth();
  if (!user) return; // Redirecting...

  try {
    const { appointment } = await api.get(`/api/appointments/${id}`);
    
    if (appointment.status !== 'confirmed') {
      // If they try to view an already cancelled appointment's confirmation page
      // we can still show it, but maybe add a badge? For simplicity, just render.
    }

    render(appointment);
    
    els.loading.classList.add('hidden');
    els.success.classList.remove('hidden');
    
  } catch (err) {
    // 404 if they don't own it or it doesn't exist
    showErrorState();
  }
}

function render(appt) {
  // Set page title
  document.title = `Booking ${appt.reference} — ClearSlot`;
  
  // Set values
  els.ref.textContent = appt.reference;
  els.doc.textContent = appt.doctor.fullName;
  els.clinic.textContent = appt.clinic.name;
  els.address.textContent = `${appt.clinic.address}, ${appt.clinic.city}`;
  
  // The backend enrichment provides display strings
  els.date.textContent = appt.displayDate;
  els.time.textContent = `${appt.displayStart} - ${appt.displayEnd}`;
  els.duration.textContent = `${appt.durationMinutes} minutes`;
}

function showErrorState() {
  els.loading.classList.add('hidden');
  els.error.classList.remove('hidden');
}

init();
