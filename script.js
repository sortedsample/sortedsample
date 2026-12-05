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

const sparkleCanvas = document.getElementById('sparkleCanvas');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (sparkleCanvas && !prefersReducedMotion.matches) {
  const context = sparkleCanvas.getContext('2d');

  if (!context) {
    console.error('Unable to initialize the decorative sparkle canvas.');
  } else {
    const palette = getComputedStyle(document.documentElement);
    const accent = palette.getPropertyValue('--accent').trim();
    const accentBright = palette.getPropertyValue('--accent-bright').trim();
    const stars = [];
    const particles = [];
    const impacts = [];
    let width = 0;
    let height = 0;
    let frameId = 0;
    let lastFrameTime = 0;
    let lastPointer = null;

    const drawSparkle = (x, y, size, alpha, color) => {
      context.save();
      context.globalAlpha = alpha;
      context.strokeStyle = color;
      context.fillStyle = color;
      context.lineWidth = Math.max(0.5, size * 0.3);
      context.shadowColor = color;
      context.shadowBlur = size * 4;
      context.beginPath();
      context.moveTo(x - size, y);
      context.lineTo(x + size, y);
      context.moveTo(x, y - size);
      context.lineTo(x, y + size);
      context.stroke();
      context.beginPath();
      context.arc(x, y, size * 0.35, 0, Math.PI * 2);
      context.fill();
      context.restore();
    };

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      sparkleCanvas.width = Math.round(width * pixelRatio);
      sparkleCanvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      const starCount = Math.min(90, Math.max(28, Math.round((width * height) / 22000)));
      stars.length = 0;
      for (let index = 0; index < starCount; index += 1) {
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height,
          size: 0.5 + Math.random() * 1.2,
          speed: 2 + Math.random() * 7,
          phase: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.7 + Math.random() * 1.8,
        });
      }
    };

    const addTrailSparkle = (x, y) => {
      particles.push({
        x,
        y,
        velocityX: (Math.random() - 0.5) * 24,
        velocityY: (Math.random() - 0.5) * 24,
        size: 1 + Math.random() * 1.8,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        color: Math.random() > 0.35 ? accentBright : accent,
      });
    };

    const addImpact = (x, y) => {
      impacts.push({ x, y, age: 0, duration: 0.42 });

      const particleCount = 14;
      for (let index = 0; index < particleCount; index += 1) {
        const angle = (index / particleCount) * Math.PI * 2 + Math.random() * 0.2;
        const speed = 34 + Math.random() * 82;
        const life = 0.45 + Math.random() * 0.35;
        particles.push({
          x,
          y,
          velocityX: Math.cos(angle) * speed,
          velocityY: Math.sin(angle) * speed,
          size: 1.2 + Math.random() * 2,
          life,
          maxLife: life,
          color: Math.random() > 0.3 ? accentBright : accent,
        });
      }

      if (particles.length > 180) {
        particles.splice(0, particles.length - 180);
      }
    };

    const animateSparkles = (time) => {
      frameId = window.requestAnimationFrame(animateSparkles);
      const delta = lastFrameTime
        ? Math.min((time - lastFrameTime) / 1000, 0.04)
        : 0;
      lastFrameTime = time;
      context.clearRect(0, 0, width, height);

      stars.forEach((star) => {
        star.y += star.speed * delta;
        star.x += Math.sin(time * 0.00025 + star.phase) * delta * 4;
        if (star.y > height + 2) {
          star.y = -2;
          star.x = Math.random() * width;
        }

        const twinkle = 0.25 + (Math.sin(time * 0.001 * star.twinkleSpeed + star.phase) + 1) * 0.28;
        drawSparkle(star.x, star.y, star.size, twinkle, accentBright);
      });

      for (let index = impacts.length - 1; index >= 0; index -= 1) {
        const impact = impacts[index];
        impact.age += delta;
        if (impact.age >= impact.duration) {
          impacts.splice(index, 1);
          continue;
        }

        const progress = impact.age / impact.duration;
        context.beginPath();
        context.arc(impact.x, impact.y, 5 + progress * 24, 0, Math.PI * 2);
        context.strokeStyle = accentBright;
        context.globalAlpha = (1 - progress) * 0.65;
        context.lineWidth = 1.2;
        context.shadowColor = accent;
        context.shadowBlur = 12;
        context.stroke();
        context.globalAlpha = 1;
        context.shadowBlur = 0;
      }

      for (let index = particles.length - 1; index >= 0; index -= 1) {
        const particle = particles[index];
        particle.life -= delta;
        if (particle.life <= 0) {
          particles.splice(index, 1);
          continue;
        }

        particle.x += particle.velocityX * delta;
        particle.y += particle.velocityY * delta;
        particle.velocityX *= 0.985;
        particle.velocityY *= 0.985;
        drawSparkle(
          particle.x,
          particle.y,
          particle.size,
          particle.life / particle.maxLife,
          particle.color
        );
      }
    };

    window.addEventListener('resize', resizeCanvas, { passive: true });
    window.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType === 'touch') {
          lastPointer = null;
          return;
        }

        if (lastPointer) {
          const distance = Math.hypot(
            event.clientX - lastPointer.x,
            event.clientY - lastPointer.y
          );
          const steps = Math.min(4, Math.max(1, Math.floor(distance / 12)));
          for (let step = 1; step <= steps; step += 1) {
            const progress = step / steps;
            addTrailSparkle(
              lastPointer.x + (event.clientX - lastPointer.x) * progress,
              lastPointer.y + (event.clientY - lastPointer.y) * progress
            );
          }
        }

        lastPointer = { x: event.clientX, y: event.clientY };
      },
      { passive: true }
    );
    window.addEventListener(
      'pointerdown',
      (event) => {
        if (event.button === 0) addImpact(event.clientX, event.clientY);
      },
      { passive: true }
    );
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
        lastFrameTime = 0;
      } else if (!frameId) {
        frameId = window.requestAnimationFrame(animateSparkles);
      }
    });

    resizeCanvas();
    frameId = window.requestAnimationFrame(animateSparkles);
  }
}

const showcaseLightbox = document.getElementById('showcaseLightbox');
const lightboxImage = document.getElementById('lightboxImage');
const lightboxVideo = document.getElementById('lightboxVideo');
const lightboxClose = document.querySelector('.lightbox-close');

if (showcaseLightbox && lightboxImage && lightboxVideo && lightboxClose) {
  const visibleVideoPreviews = new Set();
  const syncVideoPreviews = () => {
    const shouldPlay = !document.hidden && !prefersReducedMotion.matches && !showcaseLightbox.open;
    visibleVideoPreviews.forEach((preview) => {
      if (shouldPlay && preview.paused) {
        preview.play().catch((error) => {
          if (error.name !== 'AbortError') {
            console.error('Unable to play showcase video preview:', error);
          }
        });
      } else if (!shouldPlay && !preview.paused && preview.readyState >= 2) {
        preview.pause();
      }
    });
  };
  const videoPreviews = document.querySelectorAll('.video-preview');

  if ('IntersectionObserver' in window) {
    const videoPreviewObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          visibleVideoPreviews.add(entry.target);
        } else {
          visibleVideoPreviews.delete(entry.target);
          if (entry.target.readyState >= 2) {
            entry.target.pause();
          }
        }
      });
      syncVideoPreviews();
    }, { rootMargin: '0px 240px', threshold: 0.01 });

    videoPreviews.forEach((preview) => {
      preview.addEventListener('loadeddata', () => {
        const shouldPlay = visibleVideoPreviews.has(preview) &&
          !document.hidden && !prefersReducedMotion.matches && !showcaseLightbox.open;
        if (!shouldPlay && !preview.paused) {
          preview.pause();
        }
      });
      videoPreviewObserver.observe(preview);
    });
  } else {
    videoPreviews.forEach((preview) => visibleVideoPreviews.add(preview));
    syncVideoPreviews();
  }

  document.addEventListener('visibilitychange', syncVideoPreviews);
  if (typeof prefersReducedMotion.addEventListener === 'function') {
    prefersReducedMotion.addEventListener('change', syncVideoPreviews);
  }

  document.querySelectorAll('.showcase-image-button[data-full-image]').forEach((button) => {
    button.addEventListener('click', () => {
      const sourceImage = button.querySelector('img');
      if (!sourceImage) {
        console.error('Showcase image button is missing its image.');
        return;
      }

      lightboxVideo.pause();
      lightboxVideo.removeAttribute('src');
      lightboxVideo.hidden = true;
      lightboxImage.hidden = false;
      lightboxImage.src = button.dataset.fullImage;
      lightboxImage.alt = sourceImage.alt;
      showcaseLightbox.showModal();
      syncVideoPreviews();
      document.body.classList.add('lightbox-open');
    });
  });

  document.querySelectorAll('.showcase-video-button[data-full-video]').forEach((button) => {
    button.addEventListener('click', () => {
      lightboxImage.hidden = true;
      lightboxImage.removeAttribute('src');
      lightboxImage.alt = '';
      lightboxVideo.hidden = false;
      lightboxVideo.src = button.dataset.fullVideo;
      lightboxVideo.muted = false;
      lightboxVideo.load();
      showcaseLightbox.showModal();
      syncVideoPreviews();
      document.body.classList.add('lightbox-open');

      lightboxVideo.play().catch((error) => {
        console.error('Unable to start showcase video playback:', error);
      });
    });
  });

  lightboxClose.addEventListener('click', () => showcaseLightbox.close());
  showcaseLightbox.addEventListener('click', (event) => {
    if (event.target === showcaseLightbox) {
      showcaseLightbox.close();
    }
  });
  showcaseLightbox.addEventListener('close', () => {
    lightboxVideo.pause();
    lightboxVideo.removeAttribute('src');
    lightboxVideo.load();
    lightboxVideo.hidden = true;
    lightboxImage.removeAttribute('src');
    lightboxImage.alt = '';
    lightboxImage.hidden = false;
    document.body.classList.remove('lightbox-open');
    syncVideoPreviews();
  });
}

const heroSlideshowImage = document.querySelector('[data-hero-slideshow]');
const heroFrameNumber = document.querySelector('[data-frame-current]');
const heroSlides = [
  { src: 'media/banner2.png', alt: 'Roblox VFX showcase artwork: Banner 2' },
  { src: 'media/banner3.png', alt: 'Roblox VFX showcase artwork: Banner 3' },
  { src: 'media/banner4.png', alt: 'Roblox VFX showcase artwork: Banner 4' },
  { src: 'media/trans.png', alt: 'Roblox VFX showcase artwork: Transition' },
  { src: 'media/barn.png', alt: 'Roblox VFX showcase artwork: Barn' },
];

if (heroSlideshowImage && heroFrameNumber) {
  let activeHeroSlide = 0;
  let slideshowInterval = 0;
  let transitionTimeout = 0;

  const showNextHeroSlide = () => {
    activeHeroSlide = (activeHeroSlide + 1) % heroSlides.length;
    const nextSlide = heroSlides[activeHeroSlide];
    heroSlideshowImage.classList.add('is-transitioning');

    transitionTimeout = window.setTimeout(() => {
      heroSlideshowImage.src = nextSlide.src;
      heroSlideshowImage.alt = nextSlide.alt;
      heroFrameNumber.textContent = String(activeHeroSlide + 1).padStart(2, '0');
      window.requestAnimationFrame(() => {
        heroSlideshowImage.classList.remove('is-transitioning');
      });
      transitionTimeout = 0;
    }, 250);
  };

  const startHeroSlideshow = () => {
    if (prefersReducedMotion.matches || document.hidden || slideshowInterval) return;
    slideshowInterval = window.setInterval(showNextHeroSlide, 2800);
  };

  const stopHeroSlideshow = () => {
    if (slideshowInterval) {
      window.clearInterval(slideshowInterval);
      slideshowInterval = 0;
    }
    if (transitionTimeout) {
      window.clearTimeout(transitionTimeout);
      transitionTimeout = 0;
      heroSlideshowImage.classList.remove('is-transitioning');
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopHeroSlideshow();
    } else {
      startHeroSlideshow();
    }
  });

  if (typeof prefersReducedMotion.addEventListener === 'function') {
    prefersReducedMotion.addEventListener('change', (event) => {
      if (event.matches) {
        stopHeroSlideshow();
      } else {
        startHeroSlideshow();
      }
    });
  }

  startHeroSlideshow();
}
