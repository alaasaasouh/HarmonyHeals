/* Harmony Heals — local GSAP enhancements; native HTML remains the fallback. */
(() => {
  'use strict';
  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const mobileMenu = document.querySelector('.mobile-menu');
  const disclosures = [...document.querySelectorAll('.site-header details')];
  const desktop = window.matchMedia('(min-width: 64.0625em)');

  // Navigation works independently of the animation libraries.
  const closeMenu = (details, restoreFocus = false) => {
    details.open = false;
    if (restoreFocus) details.querySelector('summary').focus();
  };
  disclosures.forEach(details => {
    const summary = details.querySelector('summary');
    const sync = () => summary.setAttribute('aria-expanded', String(details.open));
    sync();
    details.addEventListener('toggle', sync);
  });
  document.addEventListener('click', event => {
    disclosures.forEach(details => {
      if (details.open && !details.contains(event.target)) closeMenu(details);
    });
    if (event.target.closest('.site-header a')) disclosures.forEach(details => closeMenu(details));
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const open = disclosures.filter(details => details.open);
    if (!open.length) return;
    event.preventDefault();
    // Close the nested dropdown first, then the hamburger on a second Escape.
    closeMenu(open[open.length - 1], true);
  });
  desktop.addEventListener('change', () => {
    if (desktop.matches) disclosures.forEach(details => closeMenu(details));
  });
  document.addEventListener('focusin', event => {
    if (mobileMenu.open && !mobileMenu.contains(event.target)) closeMenu(mobileMenu);
  });
  let headerFrame = 0;
  const updateHeader = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 12);
    headerFrame = 0;
  };
  window.addEventListener('scroll', () => {
    if (!headerFrame) headerFrame = requestAnimationFrame(updateHeader);
  }, { passive: true });
  updateHeader();

  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger) return;
  let media;
  try {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    media = gsap.matchMedia();
    media.add({
      motion: '(prefers-reduced-motion: no-preference)',
      depth: '(min-width: 64.0625em) and (hover: hover) and (pointer: fine)'
    }, context => {
      if (!context.conditions.motion) return;
      root.classList.add('has-gsap');
      const reveals = new Map();
      const listeners = [];
      const listen = (node, type, handler) => {
        node.addEventListener(type, handler);
        listeners.push(() => node.removeEventListener(type, handler));
      };
      const track = (node, animation) => {
        node.classList.add('motion-pending');
        reveals.set(node, animation);
      };
      const settled = node => node.classList.remove('motion-pending');

      // One entrance sequence sets the rhythm of each page.
      const entrance = gsap.utils.toArray(
        '.hero-copy > *, .hero-art, .page-heading > *, ' +
        '.about-hero .about-grid > div:first-child > *, .about-hero .portrait-composition'
      );
      if (entrance.length) {
        const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } });
        entrance.forEach((node, index) => {
          track(node, timeline);
          timeline.from(node, {
            y: node.classList.contains('hero-art') ? 32 : 22,
            opacity: 0, duration: 1, clearProps: 'transform,opacity',
            onComplete: () => settled(node)
          }, index * 0.085);
        });
      }

      // Small groups reveal once, without pinning or altering scrolling.
      const groups = [
        '.intro-grid > :not(.section-marker), .intro-grid .section-marker > *, .about-preview .about-grid > *',
        '.section-heading > *, .editorial-grid > *',
        '.support-links > *, .works-list > *, .methods-grid > *',
        '.sessions-grid > div:first-child, .session-options > article',
        '.faq-grid > div:first-child, .faq-list > details',
        '.wide-image, .benefits-overview > *, .support-group > *',
        '.wellbeing-note .wrap > *, .contact-grid > *, .contact-bottom .wrap > *',
        '.cta-inner > div, .cta-aside, .footer-top > *'
      ];
      groups.forEach(selector => {
        gsap.utils.toArray(selector).forEach((node, index) => {
          if (reveals.has(node)) return;
          const tween = gsap.from(node, {
            y: 24, opacity: 0, duration: 0.85,
            delay: Math.min(index % 3 * 0.055, 0.11), ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: node, start: 'top 92%', once: true },
            onComplete: () => settled(node)
          });
          track(node, tween);
        });
      });
      // Focused links and all enclosing reveals become immediately visible.
      listen(document, 'focusin', event => {
        reveals.forEach((animation, node) => {
          if (node.contains(event.target)) animation.progress(1);
        });
      });
      document.querySelectorAll('.hero-art > .flow-lines, .cta-inner > .flow-lines').forEach(svg => {
        const paths = [...svg.querySelectorAll('path')];
        paths.forEach(path => {
          const length = path.getTotalLength();
          gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
        });
        gsap.to(paths, {
          strokeDashoffset: 0, duration: 1.9, stagger: 0.1, ease: 'power2.inOut',
          scrollTrigger: { trigger: svg.parentElement, start: 'top 88%', once: true }
        });
      });
      gsap.to('.reading-progress', {
        scaleX: 1, ease: 'none',
        scrollTrigger: { trigger: root, start: 0, end: 'max', scrub: 0.15 }
      });

      if (context.conditions.depth) {
        const photo = document.querySelector('.hero-photo-window > img');
        if (photo) {
          gsap.fromTo(photo, { yPercent: -3, scale: 1.07 }, {
            yPercent: 3, ease: 'none',
            scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 }
          });
        }
        document.querySelectorAll('main .button:not(:disabled)').forEach(button => {
          const moveX = gsap.quickTo(button, '--magnet-x', { duration: 0.45, ease: 'power3.out' });
          const moveY = gsap.quickTo(button, '--magnet-y', { duration: 0.45, ease: 'power3.out' });
          listen(button, 'pointermove', event => {
            const box = button.getBoundingClientRect();
            moveX((event.clientX - box.left - box.width / 2) * 0.055);
            moveY((event.clientY - box.top - box.height / 2) * 0.1);
          });
          listen(button, 'pointerleave', () => { moveX(0); moveY(0); });
          listen(button, 'blur', () => { moveX(0); moveY(0); });
        });
      }
      return () => {
        listeners.forEach(remove => remove());
        reveals.forEach((animation, node) => settled(node));
        root.classList.remove('has-gsap');
      };
    });
    const refresh = () => ScrollTrigger.refresh();
    if (document.fonts) document.fonts.ready.then(refresh);
    window.addEventListener('load', refresh, { once: true });
    window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  } catch (error) {
    if (media) media.revert();
    root.classList.remove('has-gsap');
    console.warn('Motion enhancements unavailable; native page remains active.', error);
  }
})();
