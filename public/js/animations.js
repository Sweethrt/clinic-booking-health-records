// animations.js — progressive enhancement for scroll, counters, chrome.
// Every function is a no-op when the required elements are absent.
// Every animation respects `prefers-reduced-motion: reduce`.

const REDUCED_MOTION = typeof window !== 'undefined'
  && window.matchMedia
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Scroll reveal ----
export function initScrollReveal() {
  const els = document.querySelectorAll('.reveal, .stagger');
  if (els.length === 0) return;

  if (REDUCED_MOTION || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
  );

  els.forEach((el) => io.observe(el));
}

// ---- Counters ----
export function initCounters() {
  const counters = document.querySelectorAll('[data-count]');
  if (counters.length === 0) return;

  if (REDUCED_MOTION || !('IntersectionObserver' in window)) {
    counters.forEach((el) => {
      el.textContent = String(el.dataset.count) + (el.dataset.suffix || '');
    });
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.5 }
  );

  counters.forEach((el) => io.observe(el));
}

function animateCounter(el) {
  const target = Number(el.dataset.count) || 0;
  const duration = Number(el.dataset.duration) || 1600;
  const suffix = el.dataset.suffix || '';
  const startTime = performance.now();

  const tick = (now) => {
    const elapsed = now - startTime;
    const t = Math.min(1, elapsed / duration);
    // easeOutCubic
    const eased = 1 - Math.pow(1 - t, 3);
    const value = Math.round(target * eased);
    el.textContent = String(value) + suffix;
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// ---- Scroll progress bar ----
export function initScrollProgress() {
  const bar = document.querySelector('.scroll-progress');
  if (!bar) return;
  const update = () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    const pct = max > 0 ? (h.scrollTop / max) * 100 : 0;
    bar.style.width = Math.min(100, Math.max(0, pct)) + '%';
  };
  document.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

// ---- Back-to-top button ----
export function initBackToTop() {
  const btn = document.querySelector('.back-to-top');
  if (!btn) return;

  const update = () => {
    btn.classList.toggle('is-visible', window.scrollY > 400);
  };

  btn.addEventListener('click', () => {
    if (REDUCED_MOTION) window.scrollTo(0, 0);
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.addEventListener('scroll', update, { passive: true });
  update();
}

// ---- Sticky header shadow ----
export function initStickyHeader() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  const update = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  document.addEventListener('scroll', update, { passive: true });
  update();
}

// ---- Inject scroll-progress + back-to-top into every page ----
export function injectChrome() {
  if (!document.querySelector('.scroll-progress')) {
    const bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
  }
  if (!document.querySelector('.back-to-top')) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'back-to-top';
    btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML =
      '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">' +
      '<path d="M10 16V4M4 10l6-6 6 6" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round"/></svg>';
    document.body.appendChild(btn);
  }
}
