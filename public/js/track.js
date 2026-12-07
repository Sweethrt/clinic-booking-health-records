// track.js — Public booking tracker.

import { api, ApiError } from '/js/api.js';
import { toast } from '/js/toast.js';

const els = {
  form: document.getElementById('track-form'),
  input: document.getElementById('reference'),
  submit: document.getElementById('track-submit'),
  error: document.getElementById('track-error'),
  result: document.getElementById('track-result')
};

els.form.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const ref = els.input.value.trim().toUpperCase();
  if (!ref) return;

  els.submit.disabled = true;
  els.submit.classList.add('is-loading');
  els.error.classList.remove('is-visible');
  els.result.classList.add('hidden');

  try {
    const { appointment } = await api.get(`/api/appointments/track/${ref}`);
    renderResult(appointment);
  } catch (err) {
    if (err instanceof ApiError) {
      els.error.textContent = err.message;
      els.error.classList.add('is-visible');
    } else {
      toast.error('An unexpected error occurred.');
    }
  } finally {
    els.submit.disabled = false;
    els.submit.classList.remove('is-loading');
  }
});

function renderResult(appt) {
  let statusClass = 'badge--neutral';
  let statusText = appt.status.charAt(0).toUpperCase() + appt.status.slice(1);
  
  if (appt.status === 'confirmed') statusClass = 'badge--success';
  if (appt.status === 'completed') statusClass = 'badge--info';
  if (appt.status === 'cancelled') statusClass = 'badge--danger';

  els.result.innerHTML = `
    <div class="receipt" style="animation: none; box-shadow: var(--shadow-md);">
      <div class="receipt__header" style="background: var(--bg-surface); border-bottom: 1px solid var(--border-default); padding-bottom: var(--sp-4);">
        <h2 style="color: var(--fg-default);">Booking Status</h2>
        <div class="receipt__ref" style="background: var(--bg-subtle); color: var(--fg-brand);">${appt.reference}</div>
        <div class="mt-3"><span class="badge ${statusClass}">${statusText}</span></div>
      </div>
      
      <div class="receipt__body">
        <dl>
          <div class="receipt__row">
            <dt>Patient</dt>
            <dd>${escapeHtml(appt.patient.fullName)}</dd>
          </div>
          <div class="receipt__row">
            <dt>Doctor</dt>
            <dd>${escapeHtml(appt.doctor.fullName)}</dd>
          </div>
          <div class="receipt__row">
            <dt>Clinic</dt>
            <dd>${escapeHtml(appt.clinic.name)}</dd>
          </div>
          <div class="receipt__divider"></div>
          <div class="receipt__row">
            <dt>Date</dt>
            <dd>${appt.displayDate}</dd>
          </div>
          <div class="receipt__row">
            <dt>Time</dt>
            <dd>${appt.displayStart} - ${appt.displayEnd}</dd>
          </div>
        </dl>
      </div>
      
      <div class="receipt__footer">
        ${appt.status === 'confirmed' ? 'Please arrive 10 minutes early.' : ''}
        ${appt.status === 'cancelled' ? 'This appointment has been cancelled.' : ''}
        ${appt.status === 'completed' ? 'This visit is complete.' : ''}
      </div>
    </div>
  `;
  
  els.result.classList.remove('hidden');
  els.result.classList.add('fade-in');
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
