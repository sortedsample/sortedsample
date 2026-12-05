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
