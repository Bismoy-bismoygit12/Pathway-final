'use client';

import { useEffect } from 'react';
import { useLocation } from '@/lib/router';

/**
 * Gently fades and lifts each <section> inside <main> into view as the user scrolls.
 * Skips everything when the user asked for reduced motion.
 */
export const ScrollReveal: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    const root = document.querySelector('main');
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('reduced-motion');
    if (prefersReduced) return;

    let batch = 0;
    let batchTimer: number | undefined;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          el.style.transitionDelay = `${Math.min(batch, 6) * 70}ms`;
          batch += 1;
          el.classList.add('revealed');
          io.unobserve(el);
        });
        window.clearTimeout(batchTimer);
        batchTimer = window.setTimeout(() => {
          batch = 0;
        }, 120);
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );

    // Sections this run is already watching. A section left waiting by an
    // earlier run (it has "reveal" but was never shown) is picked up again.
    const watched = new WeakSet<Element>();
    const track = () => {
      root.querySelectorAll<HTMLElement>('section:not(.revealed):not(.no-reveal)').forEach((el) => {
        if (watched.has(el)) return;
        // Nested sections ride along with their parent
        if (el.parentElement?.closest('section.reveal')) return;
        watched.add(el);
        el.classList.add('reveal');
        io.observe(el);
      });
    };

    track();
    const mo = new MutationObserver(track);
    mo.observe(root, { childList: true, subtree: true });

    // Safety net: never leave anything hidden
    const failSafe = window.setTimeout(() => {
      root.querySelectorAll('section.reveal:not(.revealed)').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight) el.classList.add('revealed');
      });
    }, 1500);

    return () => {
      io.disconnect();
      mo.disconnect();
      window.clearTimeout(batchTimer);
      window.clearTimeout(failSafe);
    };
  }, [location.pathname]);

  return null;
};
