// admin-common.js — Shared logic for all admin pages.

import { requireRole } from '/js/auth.js';

export async function initAdmin(pageId) {
  // 1. Verify user is a clinic admin
  const user = await requireRole(['clinic_admin', 'super_admin']);
  if (!user) return null;

  // 2. Set active sub-nav link
  document.querySelectorAll('.admin-nav__link').forEach(link => {
    link.classList.remove('is-active');
    if (link.dataset.page === pageId) {
      link.classList.add('is-active');
    }
  });

  return user;
}

export function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

