// offline.js — auto-reload when connection returns. Loaded by offline.html.

window.addEventListener('online', () => {
  window.location.reload();
});
