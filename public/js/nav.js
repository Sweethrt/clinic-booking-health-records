// nav.js — initialize the site header.
//   1. Wire the mobile menu toggle.
//   2. Mark the current page's nav link with aria-current.
//   3. Auth actions + PWA Install button.

import { getCurrentUser, logout, redirectTo, invalidateUserCache } from '/js/auth.js';

export function initNav() {
  const toggle = document.getElementById('nav-toggle');
  const nav = document.getElementById('primary-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!expanded));
      toggle.setAttribute('aria-label', expanded ? 'Open menu' : 'Close menu');
      nav.classList.toggle('is-open', !expanded);
      document.body.classList.toggle('nav-open', !expanded);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open menu');
        nav.classList.remove('is-open');
        document.body.classList.remove('nav-open');
        toggle.focus();
      }
    });
  }

  markActive();
  updateAuthActions();

  window.refreshNavAuth = updateAuthActions;
}

function markActive() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  document.querySelectorAll('.site-nav__link').forEach((link) => {
    const href = link.getAttribute('href');
    if (!href) return;
    const norm = href.replace(/\/+$/, '') || '/';
    if (norm === path) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

async function updateAuthActions() {
  const container = document.querySelector('[data-nav-auth]');
  if (!container) return;

  const user = await getCurrentUser({ force: true });
  container.innerHTML = '';

  // Create the install button (hidden until the prompt is captured)
  const installBtn = document.createElement('button');
  installBtn.id = 'install-app-btn';
  installBtn.type = 'button';
  installBtn.className = 'btn btn--ghost btn--sm hidden';
  installBtn.textContent = 'Install App';

  if (!user) {
    const signIn = document.createElement('a');
    signIn.href = '/login.html';
    signIn.className = 'btn btn--ghost btn--sm';
    signIn.textContent = 'Sign in';

    const register = document.createElement('a');
    register.href = '/register.html';
    register.className = 'btn btn--primary btn--sm';
    register.textContent = 'Create account';

    container.append(installBtn, signIn, register);
  } else {
    const greeting = document.createElement('span');
    greeting.className = 'site-nav__user';
    greeting.textContent = `Hi, ${firstName(user.fullName)}`;

    const dashHref = user.role === 'clinic_admin' ? '/admin/dashboard.html' : '/dashboard.html';
    const dashLabel = user.role === 'clinic_admin' ? 'Admin' : 'Dashboard';
    const dash = document.createElement('a');
    dash.href = dashHref;
    dash.className = 'btn btn--secondary btn--sm';
    dash.textContent = dashLabel;

    const logoutBtn = document.createElement('button');
    logoutBtn.type = 'button';
    logoutBtn.className = 'btn btn--ghost btn--sm';
    logoutBtn.textContent = 'Log out';
    logoutBtn.addEventListener('click', async () => {
      logoutBtn.disabled = true;
      await logout();
      invalidateUserCache();
      redirectTo('/');
    });

    container.append(installBtn, greeting, dash, logoutBtn);
  }

  // The install prompt may already be stored (fired before this ran).
  // Ask pwa.js to show the button if the prompt is available.
  if (typeof window.tryShowInstallButton === 'function') {
    window.tryShowInstallButton();
  }
}

function firstName(fullName) {
  return (fullName || '').trim().split(/\s+/)[0] || 'there';
}
