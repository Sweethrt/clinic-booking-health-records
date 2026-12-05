// toast.js — non-blocking notifications.
//
// Usage:
//   import { toast } from '/js/toast.js';
//   toast.success('Booking created.');
//   toast.error('This slot was just taken.');

const container = (() => {
  let el = null;
  return () => {
    if (el) return el;
    el = document.createElement('div');
    el.className = 'toast-stack';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'Notifications');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
    return el;
  };
})();

const DEFAULT_DURATION = 5000;

function show(message, { type = 'info', duration = DEFAULT_DURATION } = {}) {
  const stack = container();
  const node = document.createElement('div');
  node.className = `toast toast--${type}`;
  node.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const body = document.createElement('div');
  body.className = 'toast__body';
  body.textContent = String(message);

  const close = document.createElement('button');
  close.className = 'toast__close';
  close.type = 'button';
  close.setAttribute('aria-label', 'Dismiss');
  close.textContent = '×';
  close.addEventListener('click', () => dismiss(node));

  node.append(body, close);
  stack.appendChild(node);

  if (duration > 0) {
    setTimeout(() => dismiss(node), duration);
  }
  return node;
}

function dismiss(node) {
  if (!node || !node.parentElement) return;
  node.style.transition = 'opacity 160ms ease-out, transform 160ms ease-out';
  node.style.opacity = '0';
  node.style.transform = 'translateY(8px)';
  setTimeout(() => node.remove(), 180);
}

export const toast = {
  info:    (msg, opts) => show(msg, { ...opts, type: 'info' }),
  success: (msg, opts) => show(msg, { ...opts, type: 'success' }),
  error:   (msg, opts) => show(msg, { ...opts, type: 'error' }),
  warn:    (msg, opts) => show(msg, { ...opts, type: 'warn' }),
};
