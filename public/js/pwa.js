// pwa.js — Service Worker registration and install prompt handler.
//
// Timing note: `beforeinstallprompt` fires very early in the page lifecycle,
// usually before `nav.js` has finished its async `getCurrentUser()` call and
// created the install button. So we store the prompt globally and expose a
// helper (`window.tryShowInstallButton`) that nav.js calls after the button
// exists. This is the only reliable way to make the button appear.

// 1. Register Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(() => console.log('[PWA] Service Worker registered.'))
      .catch((err) => console.warn('[PWA] Service Worker registration failed:', err));
  });
}

// 2. Store the install prompt globally
window.deferredInstallPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  // Block Chrome's mini-infobar so we can show our own button.
  e.preventDefault();
  window.deferredInstallPrompt = e;
  console.log('[PWA] Install prompt captured.');

  // If nav.js already created the button, show it now.
  if (typeof window.tryShowInstallButton === 'function') {
    window.tryShowInstallButton();
  }
});

// 3. Exposed helper — nav.js calls this after creating the button.
window.tryShowInstallButton = function () {
  const btn = document.getElementById('install-app-btn');
  if (!btn) return;
  if (!window.deferredInstallPrompt) return;

  btn.classList.remove('hidden');

  // Replace the button to ensure we don't attach duplicate listeners
  // if updateAuthActions runs more than once (e.g. on refreshNavAuth).
  const freshBtn = btn.cloneNode(true);
  btn.parentNode.replaceChild(freshBtn, btn);

  freshBtn.addEventListener('click', async () => {
    const prompt = window.deferredInstallPrompt;
    if (!prompt) return;

    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    console.log(`[PWA] Install outcome: ${outcome}`);

    window.deferredInstallPrompt = null;
    freshBtn.classList.add('hidden');
  });
};

// 4. Hide button after install
window.addEventListener('appinstalled', () => {
  console.log('[PWA] App installed.');
  const btn = document.getElementById('install-app-btn');
  if (btn) btn.classList.add('hidden');
  window.deferredInstallPrompt = null;
});
