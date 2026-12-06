import { initAdmin, escapeHtml } from '/js/admin-common.js';
import { api } from '/js/api.js';
import { toast } from '/js/toast.js';
import { confirmDialog } from '/js/modal.js';

const tbody = document.getElementById('reviews-tbody');
async function init() {
  const user = await initAdmin('reviews'); if (!user) return;
  tbody.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]'); if (!btn) return;
    if (btn.dataset.action === 'approve') { await api.patch(`/api/admin/reviews/${btn.dataset.id}/approve`); toast.success('Approved!'); fetchData(); }
    if (btn.dataset.action === 'delete') { if (await confirmDialog({ title: 'Delete?', danger: true })) { await api.del(`/api/admin/reviews/${btn.dataset.id}`); fetchData(); } }
  });
  fetchData();
}
async function fetchData() {
  const { data } = await api.get('/api/admin/reviews');
  if (data.length === 0) { tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-6">No reviews yet.</td></tr>`; return; }
  tbody.innerHTML = data.map(r => `<tr>
    <td>${new Date(r.createdAt).toLocaleDateString()}</td>
    <td>${escapeHtml(r.patient.fullName)}</td>
    <td>${escapeHtml(r.doctor.fullName)}</td>
    <td>★ ${r.rating}</td>
    <td data-label="Review"><div>${escapeHtml(r.text)}</div></td>
    <td>${r.isApproved ? 'Approved' : 'Pending'}</td>
    <td><div class="table-actions">
      ${!r.isApproved ? `<button class="btn btn--primary btn--sm" data-action="approve" data-id="${r._id}">Approve</button>` : ''}
      <button class="btn btn--ghost btn--sm text-danger" data-action="delete" data-id="${r._id}">Delete</button>
    </div></td>
  </tr>`).join('');
}
init();

