/**
 * Ereto Namunyak CBO - GSAP Animations & ScrollTrigger Integrations
 */

// -------------------------------------------------------------------------
// Animated counters (35,000+, 480+, 350+, ...)
//
// Safe to call repeatedly: it is called once on load with the HTML defaults and
// again when the saved website settings arrive from the API. Each element keeps
// ONE trigger/tween, so the old default value can no longer race the saved value
// and overwrite it. If GSAP is unavailable the final numbers are shown directly.
// -------------------------------------------------------------------------
const counterState = new WeakMap();

function parseCounterTarget(raw) {
  const digits = String(raw || '').match(/\d+/g);
  if (!digits) return null;
  return {
    value: parseInt(digits.join(''), 10),
    suffix: String(raw).replace(/[0-9,\s]/g, '')
  };
}

function formatCounter(target, current) {
  return Math.floor(current).toLocaleString('en-US') + target.suffix;
}

function initCounters() {
  const hasScrollTrigger = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';

  document.querySelectorAll('.stat-number').forEach(el => {
    const target = parseCounterTarget(el.getAttribute('data-target') || el.textContent);
    if (!target) return;

    let state = counterState.get(el);
    if (!state) {
      state = { played: false, trigger: null, tween: null, target };
      counterState.set(el, state);
    }
    state.target = target;

    // Already animated (or no animation library): show the latest value immediately.
    if (state.played || !hasScrollTrigger) {
      if (state.tween) state.tween.kill();
      state.tween = null;
      state.played = true;
      el.textContent = formatCounter(target, target.value);
      return;
    }

    // Not animated yet: replace any previous trigger so only the latest value plays.
    if (state.trigger) state.trigger.kill();
    state.trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        state.played = true;
        const counter = { value: 0 };
        state.tween = gsap.to(counter, {
          value: state.target.value,
          duration: 2.2,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = formatCounter(state.target, counter.value);
          },
          onComplete: () => {
            el.textContent = formatCounter(state.target, state.target.value);
          }
        });
      }
    });
  });
}

// Expose re-init for dynamic content (called by main.js after settings load)
window.initGsapCounters = initCounters;

document.addEventListener('DOMContentLoaded', () => {
  if (typeof gsap === 'undefined') {
    initCounters();
    return;
  }

  // Register ScrollTrigger if available
  if (typeof ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
  }

  // 1. Hero Content Smooth Entrance
  const heroTl = gsap.timeline({ defaults: { ease: 'power3.out', duration: 1 } });
  
  if (document.querySelector('.hero-badge')) {
    heroTl.from('.hero-badge', { y: -20, opacity: 0, duration: 0.6 })
          .from('.hero-title', { y: 30, opacity: 0, duration: 0.8 }, '-=0.3')
          .from('.hero-desc', { y: 20, opacity: 0, duration: 0.7 }, '-=0.4')
          .from('.hero-actions', { y: 20, opacity: 0, duration: 0.6 }, '-=0.4')
          .from('.hero-impact-pill', { scale: 0.9, opacity: 0, duration: 0.5 }, '-=0.3');
  }

  // 2. Animated Numerical Counters
  initCounters();

  // 3. Staggered Scroll Triggers for Elements
  if (typeof ScrollTrigger !== 'undefined') {
    // Project Cards
    gsap.utils.toArray('.project-card').forEach((card, i) => {
      gsap.from(card, {
        scrollTrigger: {
          trigger: card,
          start: 'top 88%',
          toggleActions: 'play none none none'
        },
        y: 40,
        opacity: 0,
        duration: 0.7,
        delay: (i % 3) * 0.15,
        ease: 'power2.out'
      });
    });

    // Pillar Cards
    gsap.utils.toArray('.pillar-card').forEach((card, i) => {
      gsap.from(card, {
        scrollTrigger: {
          trigger: card,
          start: 'top 88%',
          toggleActions: 'play none none none'
        },
        y: 35,
        opacity: 0,
        duration: 0.6,
        delay: (i % 3) * 0.12,
        ease: 'power2.out'
      });
    });

    // Team Cards
    gsap.utils.toArray('.team-card').forEach((card, i) => {
      gsap.from(card, {
        scrollTrigger: {
          trigger: card,
          start: 'top 88%',
          toggleActions: 'play none none none'
        },
        y: 40,
        opacity: 0,
        duration: 0.6,
        delay: (i % 4) * 0.1,
        ease: 'power2.out'
      });
    });
  }
});
