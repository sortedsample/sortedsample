const pageLoader = document.getElementById('pageLoader');
const toggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');
const navItems = document.querySelectorAll('.nav-links a[href^="#"]');

const dismissLoader = () => {
  if (!pageLoader) return;
  pageLoader.classList.add('hidden');
  setTimeout(() => pageLoader.remove(), 800);
};

if (pageLoader) {
  const start = performance.now();
  const finish = () => {
    const remaining = Math.max(0, 600 - (performance.now() - start));
    setTimeout(dismissLoader, remaining);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', finish, { once: true });
  } else {
    finish();
  }
  setTimeout(dismissLoader, 3000);
}

if (toggle && navLinks) {
  const closeMenu = () => {
    toggle.classList.remove('active');
    toggle.setAttribute('aria-expanded', 'false');
    navLinks.classList.remove('open');
    document.body.classList.remove('menu-open');
  };

  toggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    toggle.classList.toggle('active', isOpen);
    toggle.setAttribute('aria-expanded', String(isOpen));
    document.body.classList.toggle('menu-open', isOpen);
  });

  navItems.forEach((link) => link.addEventListener('click', closeMenu));
}

const sections = [...document.querySelectorAll('main section[id]')];
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (!visible) return;
      navItems.forEach((link) => {
        link.classList.toggle(
          'active',
          link.getAttribute('href') === `#${visible.target.id}`
        );
      });
    },
    { rootMargin: '-20% 0px -65%', threshold: [0.05, 0.25] }
  );

  sections.forEach((section) => observer.observe(section));
}

const gameVisitCounts = [...document.querySelectorAll('[data-universe-id]')];
if (gameVisitCounts.length) {
  let isRefreshingVisits = false;

  const refreshGameVisitCounts = async () => {
    if (isRefreshingVisits) return;
    isRefreshingVisits = true;

    try {
      const response = await fetch('/api/roblox-visits');
      if (!response.ok) {
        throw new Error(`Visit count request failed with status ${response.status}.`);
      }

      const result = await response.json();
      if (!result || !Array.isArray(result.data)) {
        throw new Error('Visit count response has an invalid format.');
      }

      const visitsByUniverse = new Map(
        result.data.map((game) => [String(game.universeId), game.visits])
      );

      gameVisitCounts.forEach((element) => {
        const visits = visitsByUniverse.get(element.dataset.universeId);
        if (!Number.isSafeInteger(visits) || visits < 0) {
          element.textContent = 'Unavailable';
          return;
        }

        element.textContent = new Intl.NumberFormat().format(visits);
      });
    } catch (error) {
      console.error('Unable to load Roblox game visit counts:', error);
      gameVisitCounts.forEach((element) => {
        if (element.textContent === 'Loading…') {
          element.textContent = 'Unavailable';
        }
      });
    } finally {
      isRefreshingVisits = false;
    }
  };

  refreshGameVisitCounts();
  window.setInterval(refreshGameVisitCounts, 5 * 60 * 1000);
}
