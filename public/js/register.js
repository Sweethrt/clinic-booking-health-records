// register.js — form logic for /register.html.
//
// Behaviour:
//   • If already signed in, redirects away.
//   • Password visibility toggle.
//   • Live password strength meter.
//   • Client-side validation before submit.
//   • Server errors mapped to field-level (422), general banner (409/429).

import { getCurrentUser, register, redirectAfterAuth } from '/js/auth.js';
import { isEmail, isPhone } from '/js/validate.js';
import { toast } from '/js/toast.js';
import { ApiError } from '/js/api.js';

const els = {
  form: document.getElementById('register-form'),
  fullName: document.getElementById('fullName'),
  email: document.getElementById('email'),
  phone: document.getElementById('phone'),
  password: document.getElementById('password'),
  submit: document.getElementById('submit-btn'),
  errorBox: document.getElementById('auth-error'),
  strengthFill: document.getElementById('pwd-strength-fill'),
  strengthLabel: document.getElementById('pwd-strength-label')
};

const nextRaw = new URLSearchParams(window.location.search).get('next') || '';

async function init() {
  const existing = await getCurrentUser({ force: true });
  if (existing) {
    redirectAfterAuth(existing, nextRaw);
    return;
  }

  attachPasswordToggle();
  attachStrengthMeter();
  els.form.addEventListener('submit', handleSubmit);

  ['fullName', 'email', 'phone', 'password'].forEach((id) => {
    document.getElementById(id).addEventListener('input', () => clearError(id));
  });
}

function attachPasswordToggle() {
  document.querySelectorAll('.password-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      if (!target) return;
      const isPassword = target.type === 'password';
      target.type = isPassword ? 'text' : 'password';
      btn.setAttribute('aria-pressed', String(isPassword));
      btn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
    });
  });
}

function attachStrengthMeter() {
  els.password.addEventListener('input', () => {
    const { level, label } = scorePassword(els.password.value);
    els.strengthFill.setAttribute('data-level', level);
    els.strengthLabel.setAttribute('data-level', level);
    els.strengthLabel.textContent = label;
  });
}

// Returns { level: 'weak'|'fair'|'good'|'strong', label: string, score: number }
function scorePassword(pwd) {
  if (!pwd) return { level: 'weak', label: 'At least 8 characters', score: 0 };
  if (pwd.length < 8) return { level: 'weak', label: 'Too short', score: 0 };

  let score = 1; // ≥8 chars
  if (pwd.length >= 12) score += 1;
  if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score += 1;
  if (/\d/.test(pwd)) score += 1;
  if (/[^a-zA-Z0-9]/.test(pwd)) score += 1;

  if (score <= 1) return { level: 'weak', label: 'Weak', score };
  if (score === 2) return { level: 'fair', label: 'Fair', score };
  if (score === 3) return { level: 'good', label: 'Good', score };
  return { level: 'strong', label: 'Strong', score };
}

function showError(message) {
  els.errorBox.textContent = message;
  els.errorBox.classList.add('is-visible');
}
function hideError() {
  els.errorBox.textContent = '';
  els.errorBox.classList.remove('is-visible');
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
  input.setAttribute('aria-describedby', `${input.id}-error`);
}
function clearError(fieldId) {
  const input = document.getElementById(fieldId);
  if (!input) return;
  input.removeAttribute('aria-invalid');
  input.removeAttribute('aria-describedby');
  const error = document.getElementById(`${fieldId}-error`);
  if (error) error.remove();
}

function setLoading(loading) {
  els.submit.disabled = loading;
  els.submit.classList.toggle('is-loading', loading);
}

async function handleSubmit(e) {
  e.preventDefault();
  hideError();

  const payload = {
    fullName: els.fullName.value.trim(),
    email: els.email.value.trim(),
    phone: els.phone.value.trim(),
    password: els.password.value
  };

  let valid = true;
  if (payload.fullName.length < 2) { setFieldError(els.fullName, 'Please enter your full name.'); valid = false; }
  if (!isEmail(payload.email))      { setFieldError(els.email, 'Please enter a valid email.');    valid = false; }
  if (!isPhone(payload.phone))      { setFieldError(els.phone, 'Please enter a valid phone number.'); valid = false; }
  if (payload.password.length < 8)  { setFieldError(els.password, 'Password must be at least 8 characters.'); valid = false; }
  if (!valid) return;

  setLoading(true);
  try {
    const user = await register(payload);
    toast.success(`Welcome to ClearSlot, ${firstName(user.fullName)}.`);
    setTimeout(() => redirectAfterAuth(user, nextRaw), 350);
  } catch (err) {
    setLoading(false);
    if (err instanceof ApiError) {
      if (err.isValidation && Array.isArray(err.details)) {
        err.details.forEach((d) => {
          const field = document.getElementById(d.field);
          if (field) setFieldError(field, d.message);
        });
        showError('Please fix the highlighted fields.');
      } else if (err.status === 409) {
        // Duplicate email — map to the email field specifically.
        setFieldError(els.email, err.message);
        showError(err.message);
        els.email.focus();
      } else if (err.status === 429) {
        showError(err.message);
      } else if (err.isOffline) {
        showError('You appear to be offline. Please reconnect and try again.');
      } else {
        showError(err.message || 'Something went wrong. Please try again.');
      }
    } else {
      showError('Something went wrong. Please try again.');
    }
  }
}

function firstName(fullName) {
  return (fullName || '').trim().split(/\s+/)[0] || 'there';
}

init();
