// home-track.js — Handles the inline booking tracker on the homepage.

import { api, ApiError } from '/js/api.js';
import { toast } from '/js/toast.js';

const toggleBtn = document.getElementById('toggle-track-btn');
const form = document.getElementById('home-track-form');
const input = document.getElementById('home-track-ref');

if (toggleBtn && form) {
  // Toggle form visibility
  toggleBtn.addEventListener('click', () => {
    form.classList.toggle('hidden');
    if (!form.classList.contains('hidden')) {
      input.focus();
    }
  });

  // Handle tracking submission
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ref = input.value.trim().toUpperCase();
    if (!ref) return;

    const submitBtn = form.querySelector('button');
    submitBtn.disabled = true;
    submitBtn.classList.add('is-loading');

    try {
      const { appointment } = await api.get(`/api/appointments/track/${ref}`);
      showReceiptModal(appointment);
      input.value = ''; // clear input
      form.classList.add('hidden'); // hide form
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to track booking.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.classList.remove('is-loading');
    }
  });
}

function showReceiptModal(appt) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  
  let statusClass = 'badge--neutral';
  let statusText = appt.status.charAt(0).toUpperCase() + appt.status.slice(1);
  if (appt.status === 'confirmed') statusClass = 'badge--success';
  if (appt.status === 'completed') statusClass = 'badge--info';
  if (appt.status === 'cancelled') statusClass = 'badge--danger';

  backdrop.innerHTML = `
    <div class="modal" style="max-width: 440px; padding: 0; overflow: hidden;">
      <div class="receipt" style="border: none; box-shadow: none;">
        <div class="receipt__header" style="background: var(--bg-surface); border-bottom: 1px solid var(--border-default); padding: var(--sp-5);">
          <h2 style="color: var(--fg-default); font-size: var(--fs-xl);">Booking Status</h2>
          <div class="receipt__ref" style="background: var(--bg-subtle); color: var(--fg-brand);">${appt.reference}</div>
          <div class="mt-2"><span class="badge ${statusClass}">${statusText}</span></div>
        </div>
        
        <div class="receipt__body" style="padding: var(--sp-5);">
          <dl style="margin: 0;">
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
        
        <div class="receipt__footer" style="padding: var(--sp-4) var(--sp-5); text-align: center;">
          <button type="button" class="btn btn--primary btn--block" id="close-receipt">Close</button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);
  document.body.style.overflow = 'hidden';

  const close = () => {
    backdrop.remove();
    document.body.style.overflow = '';
  };

  backdrop.querySelector('#close-receipt').onclick = close;
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
