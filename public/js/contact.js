// contact.js — Handles the contact form submission.

import { toast } from '/js/toast.js';

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contact-form');
  const btn = document.getElementById('contact-submit');
  const err = document.getElementById('contact-error');

  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // Reset state
    btn.disabled = true;
    btn.classList.add('is-loading');
    err.classList.remove('is-visible');
    err.textContent = '';

    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      const result = await res.json();
      if (!res.ok) throw new Error(result.message || 'Failed to send message');

      // Success!
      form.reset();
      toast.success('Message sent successfully! We will be in touch soon.');
    } catch (error) {
      // Error
      err.textContent = error.message;
      err.classList.add('is-visible');
      toast.error(error.message);
    } finally {
      btn.disabled = false;
      btn.classList.remove('is-loading');
    }
  });
});
