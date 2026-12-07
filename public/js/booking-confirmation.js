// booking-confirmation.js — fetches the appointment by ID and renders the receipt.

import { requireAuth } from '/js/auth.js';
import { api, ApiError } from '/js/api.js';
import { fireConfetti } from '/js/confetti.js';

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
  duration: document.getElementById('r-duration'),
  
  printBtn: document.getElementById('print-btn')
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

  // CSP-safe print handler
  if (els.printBtn) {
    els.printBtn.addEventListener('click', () => window.print());
  }

  try {
    const { appointment } = await api.get(`/api/appointments/${id}`);
    render(appointment);
    
    els.loading.classList.add('hidden');
    els.error.classList.add('hidden');
    els.success.classList.remove('hidden');
    els.success.classList.add('fade-in');
    fireConfetti();
    
  } catch (err) {
    console.error('Failed to load appointment:', err);
    showErrorState();
  }
}

function render(appt) {
  document.title = `Booking ${appt.reference} — ClearSlot`;
  
  els.ref.textContent = appt.reference;
  els.doc.textContent = appt.doctor.fullName;
  els.clinic.textContent = appt.clinic.name;
  els.address.textContent = `${appt.clinic.address}, ${appt.clinic.city}`;
  
  els.date.textContent = appt.displayDate;
  els.time.textContent = `${appt.displayStart} - ${appt.displayEnd}`;
  els.duration.textContent = `${appt.durationMinutes} minutes`;
}

function showErrorState() {
  els.loading.classList.add('hidden');
  els.success.classList.add('hidden'); // Hide success if we are showing an error
  els.error.classList.remove('hidden');
  els.error.classList.add('fade-in');
}

init();

