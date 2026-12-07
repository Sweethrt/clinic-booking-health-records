// login.js — form logic for /login.html.
//
// Behaviour:
//   • If already signed in, immediately redirects to ?next= or dashboard.
//   • Password visibility toggle.
//   • Client-side validation before submit.
//   • Server errors mapped to field-level (422) or general banner (401/429).
//   • ?next= is sanitized — only relative paths accepted.

import { getCurrentUser, login, redirectAfterAuth, safeRedirectTarget } from '/js/auth.js';
import { isEmail } from '/js/validate.js';
import { toast } from '/js/toast.js';
import { ApiError } from '/js/api.js';

const els = {
  form: document.getElementById('login-form'),
  email: document.getElementById('email'),
  password: document.getElementById('password'),
  submit: document.getElementById('submit-btn'),
  errorBox: document.getElementById('auth-error')
};

const nextRaw = new URLSearchParams(window.location.search).get('next') || '';

async function init() {
  // If signed in, skip the login page entirely.
  const existing = await getCurrentUser({ force: true });
  if (existing) {
    redirectAfterAuth(existing, nextRaw);
    return;
  }

  attachPasswordToggle();
  els.form.addEventListener('submit', handleSubmit);

  els.email.addEventListener('input', () => clearError('email'));
  els.password.addEventListener('input', () => clearError('password'));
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

  const email = els.email.value.trim();
  const password = els.password.value;

  let valid = true;
  if (!isEmail(email)) { setFieldError(els.email, 'Please enter a valid email.'); valid = false; }
  if (!password)       { setFieldError(els.password, 'Password is required.');       valid = false; }
  if (!valid) return;

  setLoading(true);
  try {
    const user = await login(email, password);
    toast.success(`Welcome back, ${firstName(user.fullName)}.`);
    // Short delay so the toast is visible before navigation.
    setTimeout(() => {
      const next = safeRedirectTarget(nextRaw, null) || (user.role === 'clinic_admin' || user.role === 'super_admin' ? '/admin/dashboard.html' : '/dashboard.html');
      window.location.replace(next);
    }, 350);
  } catch (err) {
    setLoading(false);
    if (err instanceof ApiError) {
      if (err.isValidation && Array.isArray(err.details)) {
        err.details.forEach((d) => {
          const field = document.getElementById(d.field);
          if (field) setFieldError(field, d.message);
        });
        showError('Please fix the highlighted fields.');
      } else if (err.status === 401) {
        // Same message for wrong email and wrong password — mirrors the API.
        showError(err.message);
        els.password.focus();
        els.password.select();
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

