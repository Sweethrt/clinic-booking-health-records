// modal.js — accessible dialog helper.
//
// Usage:
//   import { confirmDialog } from '/js/modal.js';
//   const ok = await confirmDialog({
//     title: 'Cancel this appointment?',
//     body: 'This will free the slot for other patients.',
//     confirmLabel: 'Yes, cancel',
//     danger: true,
//   });
//
// Guarantees:
//   • Focus trap inside the modal while open
//   • Esc key closes (returns false)
//   • Click on backdrop closes (returns false)
//   • Focus returns to the previously focused element on close
//   • Body scroll is locked while the modal is open

let currentModal = null;

function lockBodyScroll(lock) {
  document.body.style.overflow = lock ? 'hidden' : '';
}

function buildModal({ title, body, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false }) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';

  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'modal-title');

  const titleEl = document.createElement('h2');
  titleEl.id = 'modal-title';
  titleEl.textContent = title || 'Confirm';

  const bodyEl = document.createElement('p');
  bodyEl.textContent = body || '';

  const actions = document.createElement('div');
  actions.className = 'modal__actions';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn btn--secondary';
  cancelBtn.textContent = cancelLabel;

  const confirmBtn = document.createElement('button');
  confirmBtn.type = 'button';
  confirmBtn.className = danger ? 'btn btn--danger' : 'btn btn--primary';
  confirmBtn.textContent = confirmLabel;

  actions.append(cancelBtn, confirmBtn);
  modal.append(titleEl, bodyEl, actions);
  backdrop.appendChild(modal);

  return { backdrop, modal, cancelBtn, confirmBtn };
}

export function openModal(config) {
  if (currentModal) currentModal.close(false);

  const previousFocus = document.activeElement;
  const { backdrop, modal, cancelBtn, confirmBtn } = buildModal(config);

  return new Promise((resolve) => {
    let resolved = false;
    const finish = (value) => {
      if (resolved) return;
      resolved = true;
      document.removeEventListener('keydown', onKeyDown);
      backdrop.remove();
      lockBodyScroll(false);
      if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
      resolve(value);
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); finish(false); }
      if (e.key === 'Tab') {
        // Focus trap
        const focusables = modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };

    cancelBtn.addEventListener('click', () => finish(false));
    confirmBtn.addEventListener('click', () => finish(true));
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) finish(false); });
    document.addEventListener('keydown', onKeyDown);

    currentModal = { close: finish };
    document.body.appendChild(backdrop);
    lockBodyScroll(true);
    confirmBtn.focus();
  });
}

export function confirmDialog({ title, body, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false }) {
  return openModal({ title, body, confirmLabel, cancelLabel, danger });
}

export function alertDialog({ title, body, confirmLabel = 'OK' }) {
  return openModal({ title, body, confirmLabel, cancelLabel: 'Cancel', danger: false });
}
