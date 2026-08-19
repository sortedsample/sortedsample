const toggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');
const pageLoader = document.getElementById('pageLoader');
const loaderRing = document.getElementById('loaderRing');

const RING_CIRCUMFERENCE = 289.027;
const MIN_HOLD_MS = 600;

function setRingProgress(pct) {
  if (!loaderRing) return;
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = RING_CIRCUMFERENCE * (1 - clamped / 100);
  loaderRing.style.strokeDashoffset = offset;
}

function dismissLoader() {
  if (!pageLoader) return;
  setRingProgress(100);
  setTimeout(() => {
    pageLoader.classList.add('hidden');
    setTimeout(() => pageLoader.remove(), 900);
  }, 400);
}

if (pageLoader) {
  // Simulated progress while the loader is visible.
  let progress = 8;
  setRingProgress(progress);
  const tick = setInterval(() => {
    progress += (90 - progress) * 0.08;
    setRingProgress(progress);
    if (progress > 89) clearInterval(tick);
  }, 120);

  const start = performance.now();
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearInterval(tick);
    const elapsed = performance.now() - start;
    const wait = Math.max(0, MIN_HOLD_MS - elapsed);
    setTimeout(dismissLoader, wait);
  };

  // Dismiss as soon as the DOM is ready. Don't wait for the full 'load'
  // event — on media-heavy pages (videos/audio) it can stall for many
  // seconds, which makes the loading screen feel stuck.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', finish, { once: true });
  } else {
    finish();
  }
  // Safety net: never let the loader hang indefinitely.
  setTimeout(finish, 3000);
}

if (toggle && navLinks) {
  toggle.addEventListener('click', () => {
    navLinks.classList.toggle('open');
  });
}

// test change 08/04/2026 14:14:32
