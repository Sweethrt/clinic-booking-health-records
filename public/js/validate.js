// validate.js — client-side validators mirroring the server rules.
// Server-side validation is authoritative; this is UX only — catch obvious
// mistakes before a network round-trip.

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;

export function isEmail(v) { return typeof v === 'string' && EMAIL_RE.test(v.trim()); }
export function isPhone(v) { return typeof v === 'string' && PHONE_RE.test(v.trim()); }
export function isNonEmpty(v) { return typeof v === 'string' && v.trim().length > 0; }
export function isPassword(v) { return typeof v === 'string' && v.length >= 8 && v.length <= 128; }

// Field-level error helpers used by form setup in Phase 11.
export function setFieldError(input, message) {
  if (!input) return;
  const id = input.id || input.name;
  input.setAttribute('aria-invalid', 'true');
  let error = document.getElementById(`${id}-error`);
  if (!error) {
    error = document.createElement('p');
    error.id = `${id}-error`;
    error.className = 'form-error';
    input.insertAdjacentElement('afterend', error);
  }
  error.textContent = message;
  input.setAttribute('aria-describedby', `${id}-error`);
}

export function clearFieldError(input) {
  if (!input) return;
  const id = input.id || input.name;
  input.removeAttribute('aria-invalid');
  input.removeAttribute('aria-describedby');
  const error = document.getElementById(`${id}-error`);
  if (error) error.remove();
}

// Simple form-level validator. Rules look like:
//   validateFields(form, {
//     email:    [isEmail, 'Please enter a valid email.'],
//     password: [isPassword, 'Password must be at least 8 characters.'],
//     fullName: [(v) => v.trim().length >= 2, 'Name is too short.'],
//   });
// Returns true if valid, otherwise false and sets field-level errors.
export function validateFields(form, rules) {
  let allValid = true;
  for (const [fieldName, [checker, message]] of Object.entries(rules)) {
    const input = form.elements[fieldName];
    if (!input) continue;
    const value = input.value;
    if (!checker(value)) {
      setFieldError(input, message);
      allValid = false;
    } else {
      clearFieldError(input);
    }
  }
  return allValid;
}
