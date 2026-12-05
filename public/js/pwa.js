// pwa.js — Service Worker registration and install prompt handler.

// 1. Register Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((reg) => {
        console.log('[PWA] Service Worker registered.');
      })
      .catch((err) => {
        console.warn('[PWA] Service Worker registration failed:', err);
      });
  });
}

// 2. Handle Install Prompt
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
  // Prevent the mini-infobar from appearing on mobile
  e.preventDefault();
  // Stash the event so it can be triggered later.
  deferredPrompt = e;
  
  // Show the custom install button in the nav
  const installBtn = document.getElementById('install-app-btn');
  if (installBtn) {
    installBtn.classList.remove('hidden');
    
    // Remove any old listeners to avoid duplicates
    const newBtn = installBtn.cloneNode(true);
    installBtn.parentNode.replaceChild(newBtn, installBtn);
    
    newBtn.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      
      // Show the install prompt
      deferredPrompt.prompt();
      
      // Wait for the user to respond to the prompt
      const { outcome } = await deferredPrompt.userChoice;
      console.log(`[PWA] User response to install prompt: ${outcome}`);
      
      // We've used the prompt, and can't use it again
      deferredPrompt = null;
      newBtn.classList.add('hidden');
    });
  }
});

// 3. Track successful install
window.addEventListener('appinstalled', (evt) => {
  console.log('[PWA] App was installed.');
  const installBtn = document.getElementById('install-app-btn');
  if (installBtn) installBtn.classList.add('hidden');
});
