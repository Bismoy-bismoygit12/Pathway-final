'use client';

import React from 'react';

// Fixed pseudo-random layout so particles look scattered but render the same every time.
const PARTICLES = Array.from({ length: 22 }, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin(i * 9301 + n * 49297) * 233280;
    return x - Math.floor(x);
  };
  return {
    left: `${(r(1) * 100).toFixed(1)}%`,
    top: `${(55 + r(2) * 45).toFixed(1)}%`,
    size: 4 + Math.round(r(3) * 5),
    duration: `${(9 + r(4) * 9).toFixed(1)}s`,
    delay: `-${(r(5) * 14).toFixed(1)}s`,
    sway: `${Math.round(-30 + r(6) * 60)}px`,
  };
});

/**
 * Calm homepage backdrop: orange "fireflies" drifting slowly upward.
 * Purely decorative and hidden from screen readers.
 */
export const HeroBackground: React.FC = () => (
  <div aria-hidden="true" className="hero-bg pointer-events-none absolute inset-0 overflow-hidden">
    {PARTICLES.map((p, i) => (
      <span
        key={i}
        className="hero-firefly"
        style={
          {
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            animationDuration: p.duration,
            animationDelay: p.delay,
            '--sway': p.sway,
          } as React.CSSProperties
        }
      />
    ))}
  </div>
);
