import React from 'react';

/** Colours and small things the companion can wear. Opened by the patient's own progress. */
export interface MascotPalette {
  body: [string, string, string, string];
  arm: [string, string, string];
  shade: string;
}

export const MASCOT_PALETTES: Record<string, MascotPalette> = {
  lavender: { body: ['#ece2ff', '#cbbaf8', '#ab95ea', '#9379d8'], arm: ['#e6dbff', '#bca8f3', '#9f88e2'], shade: '#7f64c9' },
  sky: { body: ['#e0f1ff', '#b3d8fb', '#86b9ee', '#6699dc'], arm: ['#d9edff', '#a3cdf6', '#7dade6'], shade: '#4d7fc4' },
  mint: { body: ['#dffbee', '#aeeccd', '#7fd6ab', '#5cbd8f'], arm: ['#d6f8e8', '#9fe4c1', '#74cba0'], shade: '#3f9c72' },
  sunrise: { body: ['#fff0d6', '#ffd08f', '#ffab5c', '#f58a3a'], arm: ['#ffe9c7', '#ffc27d', '#f89c4c'], shade: '#d46a1e' },
  rose: { body: ['#ffe3ec', '#fbbdd0', '#f294b2', '#e0759a'], arm: ['#ffdbe6', '#f8b0c7', '#ea88a8'], shade: '#c4557c' }
};

export const paletteFor = (color?: string): MascotPalette => MASCOT_PALETTES[color || ''] || MASCOT_PALETTES.lavender;

/** Drawn in the mascot's own 120 x 124 space. */
export const MascotAccessory: React.FC<{ kind?: string }> = ({ kind }) => {
  switch (kind) {
    case 'scarf':
      return (
        <g>
          <path d="M19 76 Q60 93 103 72 L104 82 Q60 104 18 87 Z" fill="#f97316" />
          <path d="M82 86 L90 104 L80 106 L75 89 Z" fill="#ea580c" />
          <path d="M30 82 Q60 93 92 80" fill="none" stroke="#fdba74" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'cap':
      return (
        <g>
          <path d="M33 27 C37 5 83 1 91 21 C72 14 52 16 33 27 Z" fill="#f59e0b" />
          <path d="M84 18 Q104 17 110 29 Q95 24 82 25 Z" fill="#ea580c" />
          <circle cx="62" cy="9" r="2.6" fill="#ea580c" />
        </g>
      );
    case 'flower':
      return (
        <g>
          {[0, 72, 144, 216, 288].map((a) => (
            <circle key={a} cx="38" cy="15" r="5" fill="#fb7185" transform={`rotate(${a} 38 21)`} />
          ))}
          <circle cx="38" cy="21" r="4" fill="#fde047" />
        </g>
      );
    case 'star':
      return <polygon points="88,3 91.5,11 100,12 93.5,18 95.5,27 88,22.5 80.5,27 82.5,18 76,12 84.5,11" fill="#fde047" stroke="#f59e0b" strokeWidth="1.2" strokeLinejoin="round" />;
    case 'lantern':
      return (
        <g>
          <circle cx="24" cy="100" r="15" fill="#fbbf24" opacity="0.3" />
          <path d="M24 86 V92" stroke="#92400e" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="17.5" y="92" width="13" height="16" rx="3.5" fill="#fde68a" stroke="#92400e" strokeWidth="1.6" />
          <ellipse cx="24" cy="101" rx="2.6" ry="4" fill="#f97316" />
        </g>
      );
    default:
      return null;
  }
};
