'use client';

import { useEffect, useState } from 'react';

const SEEN_KEY = 'pathway_intro_seen';

// Decided once per page load, so a re-run of the effect cannot cancel the animation.
let shouldPlay: boolean | null = null;

/**
 * Opening moment: the logo's path draws itself up toward the rising sun, then
 * the curtain lifts. Plays once per browser tab session and is skipped for
 * people who prefer reduced motion. Rendered on the server too, so it is the
 * very first thing painted.
 */
export function IntroSplash() {
  const [phase, setPhase] = useState<'play' | 'leave' | 'done'>('play');

  useEffect(() => {
    if (shouldPlay === null) {
      let seen = false;
      try {
        seen = sessionStorage.getItem(SEEN_KEY) === '1';
        sessionStorage.setItem(SEEN_KEY, '1');
      } catch {
        /* private mode: just play it */
      }
      const reduced =
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
        localStorage.getItem('pathway_reduced_motion') === 'true';
      shouldPlay = !seen && !reduced;
    }
    if (!shouldPlay) {
      setPhase('done');
      return;
    }
    const leave = window.setTimeout(() => setPhase('leave'), 1700);
    const done = window.setTimeout(() => setPhase('done'), 2250);
    return () => {
      window.clearTimeout(leave);
      window.clearTimeout(done);
    };
  }, []);

  if (phase === 'done') return null;

  return (
    <div
      aria-hidden="true"
      onClick={() => setPhase('done')}
      className={`intro-splash ${phase === 'leave' ? 'intro-splash-leave' : ''}`}
    >
      <div className="intro-glow" />
      <div className="relative flex flex-col items-center gap-5">
        <svg viewBox="0 0 48 48" fill="none" className="w-24 h-24 sm:w-28 sm:h-28 text-white">
          <circle className="intro-sun" cx="35" cy="11" r="6.5" fill="#F97316" />
          <path
            className="intro-path"
            pathLength={1}
            d="M9 44c0-9 22-7 20-16s-15-6-11-13"
            stroke="currentColor"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <circle className="intro-dot" cx="18" cy="15" r="2.4" fill="#FBBF24" />
        </svg>
        <div className="intro-word font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white">
          Pathway
        </div>
      </div>
    </div>
  );
}
