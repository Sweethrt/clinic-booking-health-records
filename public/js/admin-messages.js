// admin-messages.js

import { initAdmin, escapeHtml } from '/js/admin-common.js';
import { api } from '/js/api.js';
import { toast } from '/js/toast.js';
import { confirmDialog } from '/js/modal.js';

const els = {
  loading: document.getElementById('loading'),
  table: document.getElementById('table-container'),
  tbody: document.getElementById('messages-tbody')
};

async function init() {
  const user = await initAdmin('messages');
  if (!user) return;

  els.tbody.addEventListener('click', handleActions);
  fetchData();
}

async function fetchData() {
  try {
    const { data } = await api.get('/api/admin/messages');
    renderTable(data);
    els.loading.classList.add('hidden');
    els.table.classList.remove('hidden');
  } catch (err) {
    els.loading.innerHTML = `<p class="text-danger">Failed to load messages.</p>`;
  }
}

function renderTable(messages) {
  if (messages.length === 0) {
    els.tbody.innerHTML = `
      <tr>
        <td colspan="6" style="padding: 0;">
          <div class="empty-state" style="border: none; background: transparent;">
            <div class="empty-state__icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
            </div>
            <h3 class="empty-state__title">Inbox is empty</h3>
            <p class="empty-state__text">You have no new messages.</p>
          </div>
        </td>
      </tr>`;
    return;
  }

  els.tbody.innerHTML = messages.map(m => `
    <tr style="${!m.isRead ? 'background: var(--color-teal-50); font-weight: 500;' : ''}">
      <td data-label="Date">${new Date(m.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}</td>
      <td data-label="From">
        <strong>${escapeHtml(m.name)}</strong><br>
        <span class="text-xs text-muted">${escapeHtml(m.email)}</span>
      </td>
      <td data-label="Subject">${escapeHtml(m.subject)}</td>
      <td data-label="Message"><div style="max-width: 300px; white-space: pre-wrap;">${escapeHtml(m.message)}</div></td>
      <td data-label="Status">${m.isRead ? '<span class="badge badge--neutral">Read</span>' : '<span class="badge badge--success">New</span>'}</td>
      <td data-label="Actions">
        <div class="table-actions">
          ${!m.isRead ? `<button class="btn btn--secondary btn--sm" data-action="read" data-id="${m._id}">Mark Read</button>` : ''}
          <button class="btn btn--ghost btn--sm text-danger" data-action="delete" data-id="${m._id}">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');
}

async function handleActions(e) {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  
  const { action, id } = btn.dataset;
  
  if (action === 'read') {
    try {
      await api.patch(`/api/admin/messages/${id}/read`);
      fetchData();
    } catch (err) { toast.error('Failed to mark as read.'); }
  } 
  else if (action === 'delete') {
    if (await confirmDialog({ title: 'Delete Message?', body: 'Are you sure you want to delete this message?', danger: true, confirmLabel: 'Delete' })) {
      try {
        await api.del(`/api/admin/messages/${id}`);
        toast.success('Message deleted');
        fetchData();
      } catch (err) { toast.error('Failed to delete.'); }
    }
  }
}

init();
