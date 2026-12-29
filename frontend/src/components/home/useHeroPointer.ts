'use client';

import { useEffect, useState } from 'react';

/**
 * Tracks the mouse over the hero and writes CSS variables on the element:
 *   --mx / --my : cursor position in px (for the glow that follows the mouse)
 *   --tx / --ty : cursor position from -1 to 1 (for tilt and parallax)
 * Reacts to a real mouse or trackpad (not touch), unless the site's Reduced motion setting is on.
 * Updates once per animation frame, so it stays light.
 */
export function useHeroPointer<T extends HTMLElement>() {
  // Callback ref, so it still works if the hero re-mounts (e.g. CMS order loads later).
  const [el, setEl] = useState<T | null>(null);

  useEffect(() => {
    if (!el || typeof window === 'undefined') return;

    el.classList.add('hero-interactive');
    let frame = 0;
    let lastX = 0;
    let lastY = 0;

    const apply = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const x = lastX - r.left;
      const y = lastY - r.top;
      el.style.setProperty('--mx', `${x}px`);
      el.style.setProperty('--my', `${y}px`);
      el.style.setProperty('--tx', ((x / r.width) * 2 - 1).toFixed(3));
      el.style.setProperty('--ty', ((y / r.height) * 2 - 1).toFixed(3));
    };
    const onMove = (e: PointerEvent) => {
      // React to a mouse or trackpad only. We check each event instead of a
      // "(pointer: fine)" media query, because touch-screen laptops report
      // "coarse" there even when the visitor is using a mouse.
      if (e.pointerType !== 'mouse') return;
      // Only the site's own "Reduced motion" setting turns this off. The Windows/macOS
      // "reduce animations" switch is on for many people who never chose it, and these
      // effects only move when the visitor moves the mouse themselves.
      if (document.documentElement.classList.contains('reduced-motion')) return;
      lastX = e.clientX;
      lastY = e.clientY;
      if (!frame) frame = requestAnimationFrame(apply);
      el.classList.add('hero-hovering');
    };
    const onLeave = () => {
      el.classList.remove('hero-hovering');
      el.style.setProperty('--tx', '0');
      el.style.setProperty('--ty', '0');
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      el.classList.remove('hero-interactive', 'hero-hovering');
    };
  }, [el]);

  return setEl;
}
