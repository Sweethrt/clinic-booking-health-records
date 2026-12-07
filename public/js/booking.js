// booking.js — handles the confirmation step of the booking flow.
// Reads ?doctorId= and ?startAt= from the URL, fetches doctor details,
// and submits the booking to the API.

import { requireAuth } from '/js/auth.js';
import { api, ApiError } from '/js/api.js';
import { toast } from '/js/toast.js';
import { formatWATFriendlyDate, formatWATTime } from '/js/format.js';

const els = {
  loading: document.getElementById('booking-loading'),
  error: document.getElementById('booking-error'),
  content: document.getElementById('booking-content'),
  form: document.getElementById('booking-form'),
  notes: document.getElementById('notes'),
  submit: document.getElementById('submit-btn'),
  errMsg: document.getElementById('booking-error-msg'),
  // Summary fields
  doc: document.getElementById('sum-doctor'),
  clinic: document.getElementById('sum-clinic'),
  date: document.getElementById('sum-date'),
  time: document.getElementById('sum-time'),
  duration: document.getElementById('sum-duration')
};

const params = new URLSearchParams(window.location.search);
const doctorId = params.get('doctorId');
const startAt = params.get('startAt');

async function init() {
  // 1. Validate URL params
  if (!doctorId || !startAt) {
    showErrorState();
    return;
  }

  // 2. Require login (this will redirect to /login.html if not authenticated,
  // preserving the full URL as the ?next= parameter).
  const user = await requireAuth();
  if (!user) return; // Redirecting...

  // 3. Fetch doctor details to render the summary
  try {
    const { doctor } = await api.get(`/api/doctors/${doctorId}`);
    renderSummary(doctor);
    
    // Show content
    els.loading.classList.add('hidden');
    els.content.classList.remove('hidden');
    
    // Attach form listener
    els.form.addEventListener('submit', handleSubmit);
    
    // Update cancel button to go back to doctor profile
    document.getElementById('cancel-btn').href = `/doctor.html?id=${doctorId}`;
    
  } catch (err) {
    // Doctor not found or network error
    showErrorState();
  }
}

function renderSummary(doctor) {
  const startObj = new Date(startAt);
  const endObj = new Date(startObj.getTime() + doctor.consultationDurationMinutes * 60000);
  
  // Format date and time using the backend's known rules (or JS fallback)
  // The backend returns WAT strings when it enriches appointments, but here
  // we only have the raw startAt. We'll format it locally using format.js.
  const watDate = formatWATFriendlyDate(startObj);
  const watTime = formatWATTime(startObj);
  const endTime = formatWATTime(endObj);

  els.doc.textContent = doctor.fullName;
  els.clinic.textContent = doctor.clinic ? doctor.clinic.name : 'Clinic';
  els.date.textContent = watDate;
  els.time.textContent = `${watTime} - ${endTime}`;
  els.duration.textContent = `${doctor.consultationDurationMinutes} mins`;
}

function showErrorState() {
  els.loading.classList.add('hidden');
  els.error.classList.remove('hidden');
}

function showError(message) {
  els.errMsg.textContent = message;
  els.errMsg.classList.add('is-visible');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setLoading(loading) {
  els.submit.disabled = loading;
  els.submit.classList.toggle('is-loading', loading);
}

async function handleSubmit(e) {
  e.preventDefault();
  
  const notes = els.notes.value.trim();
  setLoading(true);
  els.errMsg.classList.remove('is-visible');

  try {
    const payload = { doctorId, startAt, notes };
    const { appointment } = await api.post('/api/appointments', payload);
    
    // Success! Redirect to confirmation page.
    window.location.href = `/booking-confirmation.html?id=${appointment._id}`;
    
  } catch (err) {
    setLoading(false);
    
    if (err instanceof ApiError) {
      if (err.status === 409) {
        // Slot taken (either by this patient or someone else)
        showError(err.message);
        // Disable submit button to prevent further attempts
        els.submit.disabled = true;
        els.submit.textContent = 'Slot no longer available';
        // Add a button to go back
        const backBtn = document.createElement('a');
        backBtn.href = `/doctor.html?id=${doctorId}`;
        backBtn.className = 'btn btn--primary mt-4';
        backBtn.textContent = 'Choose another slot';
        els.errMsg.insertAdjacentElement('afterend', backBtn);
      } else if (err.status === 422) {
        showError(err.message);
      } else if (err.isOffline) {
        showError('You appear to be offline. Please reconnect and try again.');
      } else if (err.isUnauthenticated) {
        window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
      } else {
        showError(err.message || 'Something went wrong. Please try again.');
      }
    } else {
      showError('Something went wrong. Please try again.');
    }
  }
}

init();

