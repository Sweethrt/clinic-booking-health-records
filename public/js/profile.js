// profile.js — patient profile page.
//
// Loads /api/patients/me, renders form, PATCHes updates on save.
// Patient-only — requireRole('patient') redirects admins away.

import { requireRole, invalidateUserCache, getCurrentUser } from '/js/auth.js';
import { api, ApiError } from '/js/api.js';
import { isPhone } from '/js/validate.js';
import { toast } from '/js/toast.js';

const els = {
  loading: document.getElementById('profile-loading'),
  content: document.getElementById('profile-content'),
  avatar: document.getElementById('profile-avatar'),
  name: document.getElementById('profile-name'),
  email: document.getElementById('profile-email'),
  memberSince: document.getElementById('profile-member-since'),
  form: document.getElementById('profile-form'),
  fullName: document.getElementById('fullName'),
  phone: document.getElementById('phone'),
  dateOfBirth: document.getElementById('dateOfBirth'),
  submit: document.getElementById('submit-btn'),
  reset: document.getElementById('reset-btn')
};

let original = null;

async function init() {
  const user = await requireRole('patient');
  if (!user) return;

  try {
    const { user: fresh } = await api.get('/api/patients/me');
    original = fresh;
    render(fresh);
    els.loading.classList.add('hidden');
    els.content.classList.remove('hidden');
  } catch (err) {
    els.loading.innerHTML = '<p class="text-danger text-center">Could not load your profile. Please refresh the page.</p>';
  }

  els.form.addEventListener('submit', handleSubmit);
  els.reset.addEventListener('click', (e) => {
    e.preventDefault();
    if (original) populateForm(original);
  });
}

function render(user) {
  els.avatar.textContent = initials(user.fullName);
  els.name.textContent = user.fullName;
  els.email.textContent = user.email;
  els.memberSince.textContent = `Member since ${formatMonthYear(user.createdAt)}`;
  populateForm(user);
}

function populateForm(user) {
  els.fullName.value = user.fullName || '';
  els.phone.value = user.phone || '';
  els.dateOfBirth.value = user.dateOfBirth ? String(user.dateOfBirth).slice(0, 10) : '';
  ['fullName', 'phone', 'dateOfBirth'].forEach((id) => clearError(id));
}

function setFieldError(input, message) {
  input.setAttribute('aria-invalid', 'true');
  let error = document.getElementById(`${input.id}-error`);
  if (!error) {
    error = document.createElement('p');
    error.id = `${input.id}-error`;
    error.className = 'form-error';
    input.insertAdjacentElement('afterend', error);
  }
  error.textContent = message;
}
function clearError(fieldId) {
  const input = document.getElementById(fieldId);
  if (!input) return;
  input.removeAttribute('aria-invalid');
  const error = document.getElementById(`${fieldId}-error`);
  if (error) error.remove();
}
function setLoading(loading) {
  els.submit.disabled = loading;
  els.submit.classList.toggle('is-loading', loading);
}

async function handleSubmit(e) {
  e.preventDefault();
  ['fullName', 'phone', 'dateOfBirth'].forEach(clearError);

  const payload = {};
  const name = els.fullName.value.trim();
  const phone = els.phone.value.trim();
  const dob = els.dateOfBirth.value.trim();

  let valid = true;
  if (name.length < 2) { setFieldError(els.fullName, 'Please enter your full name.'); valid = false; }
  if (!isPhone(phone)) { setFieldError(els.phone, 'Please enter a valid phone number.'); valid = false; }
  if (dob) {
    const d = new Date(dob);
    if (Number.isNaN(d.getTime())) {
      setFieldError(els.dateOfBirth, 'Please enter a valid date.');
      valid = false;
    } else if (d > new Date()) {
      setFieldError(els.dateOfBirth, 'Date of birth cannot be in the future.');
      valid = false;
    }
  }
  if (!valid) return;

  // Only send fields that changed.
  if (original && name !== original.fullName) payload.fullName = name;
  if (original && phone !== (original.phone || '')) payload.phone = phone;
  const originalDob = original && original.dateOfBirth ? String(original.dateOfBirth).slice(0, 10) : '';
  if (dob !== originalDob) payload.dateOfBirth = dob || null;

  if (Object.keys(payload).length === 0) {
    toast.info('No changes to save.');
    return;
  }

  setLoading(true);
  try {
    const { user: updated } = await api.patch('/api/patients/me', payload);
    original = updated;
    invalidateUserCache();
    // Refresh the nav greeting
    await getCurrentUser({ force: true });
    if (window.refreshNavAuth) window.refreshNavAuth();
    render(updated);
    toast.success('Profile updated.');
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.isValidation && Array.isArray(err.details)) {
        err.details.forEach((d) => {
          const field = document.getElementById(d.field);
          if (field) setFieldError(field, d.message);
        });
        toast.error('Please fix the highlighted fields.');
      } else if (err.isOffline) {
        toast.error('You are offline. Please reconnect and try again.');
      } else {
        toast.error(err.message || 'Could not save your profile.');
      }
    } else {
      toast.error('Could not save your profile.');
    }
  } finally {
    setLoading(false);
  }
}

function initials(name) {
  return (name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

function formatMonthYear(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-NG', { month: 'long', year: 'numeric' });
}

init();
