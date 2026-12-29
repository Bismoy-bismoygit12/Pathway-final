'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { MascotAccessory, paletteFor } from './mascotLook';

export type MascotPose = 'idle' | 'look-left' | 'look-right' | 'sleepy' | 'wave';

const GREETED_KEY = 'pathway_mascot_greeted';

/**
 * The little purple companion that opens the AI chat.
 * Poses: idle float, looking around, sleepy, and a wave with a short "Hi" bubble.
 * The greeting plays once per browser tab; after that it only waves when hovered or focused.
 */
export const ChatMascot: React.FC<{
  onOpen: () => void;
  isBn: boolean;
  reducedMotion: boolean;
  className?: string;
  look?: { color?: string; accessory?: string };
}> = ({ onOpen, isBn, reducedMotion, className = '', look }) => {
  const palette = paletteFor(look?.color);
  const [pose, setPose] = useState<MascotPose>('idle');
  const [bubble, setBubble] = useState(false);
  const hovering = useRef(false);
  const lastActive = useRef(Date.now());

  const still =
    reducedMotion || (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  // One greeting per tab session, a moment after the page settles
  useEffect(() => {
    if (typeof window === 'undefined' || sessionStorage.getItem(GREETED_KEY)) return;
    const start = window.setTimeout(() => {
      sessionStorage.setItem(GREETED_KEY, '1');
      lastActive.current = Date.now();
      setBubble(true);
      if (!still) setPose('wave');
    }, 2200);
    const end = window.setTimeout(() => {
      setBubble(false);
      if (!hovering.current) setPose('idle');
    }, 7200);
    return () => {
      window.clearTimeout(start);
      window.clearTimeout(end);
    };
  }, [still]);

  // Quiet life between greetings: look around now and then, doze off when left alone
  useEffect(() => {
    if (still) return;
    const tick = window.setInterval(() => {
      if (hovering.current) return;
      setPose((current) => {
        if (current === 'wave') return current;
        if (Date.now() - lastActive.current > 45000) return 'sleepy';
        if (current !== 'idle') return 'idle';
        const roll = Math.random();
        return roll < 0.3 ? 'look-left' : roll < 0.6 ? 'look-right' : 'idle';
      });
    }, 3800);
    return () => window.clearInterval(tick);
  }, [still]);

  const wake = () => {
    hovering.current = true;
    lastActive.current = Date.now();
    setBubble(true);
    if (!still) setPose('wave');
  };
  const rest = () => {
    hovering.current = false;
    setBubble(false);
    setPose('idle');
  };

  const label = isBn ? 'পাথওয়ে এআই সহায়কের সাথে চ্যাট খুলুন' : 'Open Pathway AI Companion Chat';

  return (
    <button
      type="button"
      onClick={onOpen}
      onMouseEnter={wake}
      onMouseLeave={rest}
      onFocus={wake}
      onBlur={rest}
      aria-label={label}
      title={isBn ? 'পাথওয়ে এআই' : 'Pathway AI'}
      className={`mascot mascot-${pose} ${still ? 'mascot-still' : ''} ${className}`}
    >
      <span className={`mascot-bubble ${bubble ? 'mascot-bubble-on' : ''}`} aria-hidden="true">
        {isBn ? 'হাই! কথা বলবেন?' : 'Hi! Want to talk?'}
      </span>

      <span className="mascot-float">
        <svg viewBox="0 0 120 124" className="mascot-svg" aria-hidden="true">
          <defs>
            <radialGradient id="mascotBody" cx="38%" cy="22%" r="85%">
              <stop offset="0%" stopColor={palette.body[0]} />
              <stop offset="38%" stopColor={palette.body[1]} />
              <stop offset="78%" stopColor={palette.body[2]} />
              <stop offset="100%" stopColor={palette.body[3]} />
            </radialGradient>
            <radialGradient id="mascotArm" cx="35%" cy="25%" r="80%">
              <stop offset="0%" stopColor={palette.arm[0]} />
              <stop offset="60%" stopColor={palette.arm[1]} />
              <stop offset="100%" stopColor={palette.arm[2]} />
            </radialGradient>
            <filter id="mascotSoft" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.2" />
            </filter>
          </defs>

          <ellipse className="mascot-shadow" cx="60" cy="117" rx="30" ry="4.5" fill="rgba(20, 8, 40, 0.38)" filter="url(#mascotSoft)" />

          <g className="mascot-body">
            <path
              d="M17 62 C17 30 37 11 61 11 C87 11 104 31 104 62 L104 88 C104 100 95 104 89 97 C84 91 78 103 70 103 C62 103 58 93 52 97 C46 103 38 106 32 100 C26 94 17 100 17 86 Z"
              fill="url(#mascotBody)"
            />
            {/* soft shade under the arms and along the hem */}
            <path d="M24 84 C40 96 82 96 98 82 L98 90 C80 100 42 100 24 92 Z" fill={palette.shade} opacity="0.22" filter="url(#mascotSoft)" />

            <g className="mascot-face">
              <g className="mascot-eyes">
                <g className="mascot-eye">
                  <ellipse cx="45" cy="57" rx="8.2" ry="10.4" fill="#2b1a22" transform="rotate(-8 45 57)" />
                  <ellipse cx="47.6" cy="52.2" rx="2.3" ry="2.9" fill="#ffffff" />
                </g>
                <g className="mascot-eye">
                  <ellipse cx="79" cy="50" rx="8.2" ry="10.4" fill="#2b1a22" transform="rotate(-8 79 50)" />
                  <ellipse cx="81.6" cy="45.2" rx="2.3" ry="2.9" fill="#ffffff" />
                </g>
              </g>
              <g className="mascot-lids" fill="none" stroke="#2b1a22" strokeWidth="2.6" strokeLinecap="round">
                <path d="M37 57 Q45 63 53 56" />
                <path d="M71 51 Q79 57 87 49" />
              </g>
              <path className="mascot-smile" d="M57 63 Q63 70 70 60" fill="none" stroke="#2b1a22" strokeWidth="2.8" strokeLinecap="round" />
              <g className="mascot-open">
                <path d="M56 61 Q63 76 71 58 Q63 62 56 61 Z" fill="#2b1a22" />
                <ellipse cx="63.5" cy="67" rx="3.4" ry="2.4" fill="#ff7d8e" />
              </g>
            </g>

            {look?.accessory !== 'lantern' && <MascotAccessory kind={look?.accessory} />}

            <g className="mascot-arm-left">
              <ellipse cx="26" cy="79" rx="13" ry="10" fill="url(#mascotArm)" transform="rotate(-32 26 79)" />
            </g>
            <g className="mascot-arm-right">
              <ellipse cx="97" cy="73" rx="10.5" ry="12.5" fill="url(#mascotArm)" transform="rotate(18 97 73)" />
            </g>
            {look?.accessory === 'lantern' && <MascotAccessory kind="lantern" />}
          </g>

          <g className="mascot-sparks" stroke={palette.body[1]} strokeWidth="3" strokeLinecap="round">
            <path d="M108 22 L111 14" />
            <path d="M113 30 L119 26" />
          </g>
        </svg>
      </span>

      <span className="mascot-tag">{isBn ? 'পাথওয়ে এআই' : 'Pathway AI'}</span>
    </button>
  );
};

/** A still, small version of the companion for the chat header and beside its messages. */
export const MascotAvatar: React.FC<{
  className?: string;
  happy?: boolean;
  look?: { color?: string; accessory?: string };
}> = ({ className = '', happy = false, look }) => {
  const id = useId().replace(/:/g, '');
  const palette = paletteFor(look?.color);
  const tall = look?.accessory === 'lantern';
  return (
    <svg viewBox={tall ? '2 -4 112 120' : '10 -4 100 112'} className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}b`} cx="38%" cy="22%" r="85%">
          <stop offset="0%" stopColor={palette.body[0]} />
          <stop offset="38%" stopColor={palette.body[1]} />
          <stop offset="78%" stopColor={palette.body[2]} />
          <stop offset="100%" stopColor={palette.body[3]} />
        </radialGradient>
        <radialGradient id={`${id}a`} cx="35%" cy="25%" r="80%">
          <stop offset="0%" stopColor={palette.arm[0]} />
          <stop offset="60%" stopColor={palette.arm[1]} />
          <stop offset="100%" stopColor={palette.arm[2]} />
        </radialGradient>
      </defs>
      <path
        d="M17 62 C17 30 37 11 61 11 C87 11 104 31 104 62 L104 88 C104 100 95 104 89 97 C84 91 78 103 70 103 C62 103 58 93 52 97 C46 103 38 106 32 100 C26 94 17 100 17 86 Z"
        fill={`url(#${id}b)`}
      />
      <ellipse cx="45" cy="57" rx="8.2" ry="10.4" fill="#2b1a22" transform="rotate(-8 45 57)" />
      <ellipse cx="47.6" cy="52.2" rx="2.3" ry="2.9" fill="#ffffff" />
      <ellipse cx="79" cy="50" rx="8.2" ry="10.4" fill="#2b1a22" transform="rotate(-8 79 50)" />
      <ellipse cx="81.6" cy="45.2" rx="2.3" ry="2.9" fill="#ffffff" />
      {happy ? (
        <>
          <path d="M56 61 Q63 76 71 58 Q63 62 56 61 Z" fill="#2b1a22" />
          <ellipse cx="63.5" cy="67" rx="3.4" ry="2.4" fill="#ff7d8e" />
        </>
      ) : (
        <path d="M57 63 Q63 70 70 60" fill="none" stroke="#2b1a22" strokeWidth="2.8" strokeLinecap="round" />
      )}
      {!tall && <MascotAccessory kind={look?.accessory} />}
      <ellipse cx="26" cy="79" rx="13" ry="10" fill={`url(#${id}a)`} transform="rotate(-32 26 79)" />
      <ellipse cx="97" cy="73" rx="10.5" ry="12.5" fill={`url(#${id}a)`} transform="rotate(18 97 73)" />
      {tall && <MascotAccessory kind="lantern" />}
    </svg>
  );
};
