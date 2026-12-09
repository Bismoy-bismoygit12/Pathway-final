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

const PATH =
  'M -40 505 C 140 470, 260 530, 420 495 S 640 430, 760 380 S 900 210, 1060 250 S 1260 120, 1380 140 S 1500 60, 1560 40';

/**
 * Calm homepage backdrop: orange "fireflies" drifting upward plus a glowing
 * winding path that draws itself. Purely decorative and hidden from screen readers.
 */
export const HeroBackground: React.FC = () => (
  <div aria-hidden="true" className="hero-bg pointer-events-none absolute inset-0 overflow-hidden">
    <svg
      className="absolute inset-0 w-full h-full"
      viewBox="0 0 1520 520"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
    >
      <defs>
        <linearGradient id="pathGlow" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fbbf24" stopOpacity="0" />
          <stop offset="25%" stopColor="#f59e0b" />
          <stop offset="70%" stopColor="#ea580c" />
          <stop offset="100%" stopColor="#ea580c" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* soft wide glow under the line */}
      <path d={PATH} pathLength={1} className="hero-path hero-path-glow" stroke="url(#pathGlow)" strokeWidth="14" strokeLinecap="round" />
      {/* crisp line */}
      <path d={PATH} pathLength={1} className="hero-path" stroke="url(#pathGlow)" strokeWidth="2.5" strokeLinecap="round" />
      {/* a small light travelling along the path */}
      <path d={PATH} pathLength={1} className="hero-path-spark" stroke="#fed7aa" strokeWidth="4" strokeLinecap="round" />
    </svg>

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
