// nav.js — initialize the site header, auth state, theme toggle, and PWA install.

import { getCurrentUser, logout, redirectTo, invalidateUserCache } from '/js/auth.js';

function initMobileBottomNav() {
  if (document.querySelector('.mobile-bottom-nav')) return;
  
  const path = window.location.pathname;
  const nav = document.createElement('nav');
  nav.className = 'mobile-bottom-nav';
  nav.innerHTML = `
    <a href="/" class="mobile-bottom-nav__item ${path === '/' ? 'is-active' : ''}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
      Home
    </a>
    <a href="/clinics.html" class="mobile-bottom-nav__item ${path.includes('clinics') ? 'is-active' : ''}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
      Clinics
    </a>
    <a href="/dashboard.html" class="mobile-bottom-nav__item ${path.includes('dashboard') ? 'is-active' : ''}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
      Dashboard
    </a>
  `;
  document.body.appendChild(nav);
}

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
  initMobileBottomNav();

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

// Theme Toggle Logic
function initThemeToggle() {
  const html = document.documentElement;
  
  // Create the button
  const themeBtn = document.createElement('button');
  themeBtn.type = 'button';
  themeBtn.className = 'btn btn--ghost btn--sm';
  themeBtn.setAttribute('aria-label', 'Toggle dark mode');
  themeBtn.innerHTML = `
    <svg class="icon-sun hidden" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
    <svg class="icon-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
  `;

  // Determine current theme
  const savedTheme = localStorage.getItem('theme');
  const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const currentTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');

  // Apply theme
  html.setAttribute('data-theme', currentTheme);
  updateIcon(currentTheme);

  // Toggle handler
  themeBtn.addEventListener('click', () => {
    const isDark = html.getAttribute('data-theme') === 'dark';
    const newTheme = isDark ? 'light' : 'dark';
    
    // Add a class to trigger a smooth transition when toggling
    html.style.setProperty('color-scheme', newTheme);
    html.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateIcon(newTheme);
  });

  function updateIcon(theme) {
    const sun = themeBtn.querySelector('.icon-sun');
    const moon = themeBtn.querySelector('.icon-moon');
    if (theme === 'dark') {
      sun.classList.remove('hidden');
      moon.classList.add('hidden');
    } else {
      sun.classList.add('hidden');
      moon.classList.remove('hidden');
    }
  }

  return themeBtn;
}

async function updateAuthActions() {
  const container = document.querySelector('[data-nav-auth]');
  if (!container) return;

  const user = await getCurrentUser({ force: true });
  container.innerHTML = '';

  const installBtn = document.createElement('button');
  installBtn.id = 'install-app-btn';
  installBtn.type = 'button';
  installBtn.className = 'btn btn--ghost btn--sm hidden';
  installBtn.textContent = 'Install App';

  const themeBtn = initThemeToggle();

  // If not logged in
  if (!user) {
    const signIn = document.createElement('a');
    signIn.href = '/login.html';
    signIn.className = 'btn btn--ghost btn--sm';
    signIn.textContent = 'Sign in';

    const register = document.createElement('a');
    register.href = '/register.html';
    register.className = 'btn btn--primary btn--sm';
    register.textContent = 'Create account';

    container.append(installBtn, themeBtn, signIn, register);
  } else {
    // If logged in
    const greeting = document.createElement('span');
    greeting.className = 'site-nav__user';
    greeting.textContent = `Hi, ${firstName(user.fullName)}`;

    const isAdmin = user.role === 'clinic_admin' || user.role === 'super_admin';
    const dashHref = isAdmin ? '/admin/dashboard.html' : '/dashboard.html';
    const dashLabel = isAdmin ? 'Admin' : 'Dashboard';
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

    container.append(installBtn, themeBtn, greeting, dash, logoutBtn);
  }

  if (typeof window.tryShowInstallButton === 'function') {
    window.tryShowInstallButton();
  }
}

function firstName(fullName) {
  return (fullName || '').trim().split(/\s+/)[0] || 'there';
}



