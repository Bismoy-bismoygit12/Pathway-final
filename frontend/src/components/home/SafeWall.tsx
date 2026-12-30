'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart } from '@/lib/icons';
import { useTheme } from '@/context/ThemeContext';
import { MascotAvatar } from '@/components/chat/ChatMascot';

export interface WallNote {
  id: string;
  text: string;
  /** Who the note is from, e.g. a member's alias. Left out for Pathway's own lines. */
  from?: string;
  context?: string;
}

// Pathway's own encouraging lines. They are labelled as Pathway's, never as a member's words.
const PATHWAY_LINES: Array<{ en: string; bn: string }> = [
  { en: 'A hard day does not erase the good ones.', bn: 'একটা কঠিন দিন ভালো দিনগুলো মুছে দেয় না।' },
  { en: 'You can start with only a nickname.', bn: 'শুধু একটা ডাকনাম দিয়েই শুরু করা যায়।' },
  { en: 'An urge is a wave. It rises, and it passes.', bn: 'তীব্র ইচ্ছা একটা ঢেউ। ওঠে, আবার নেমেও যায়।' },
  { en: 'Asking for help is a strong thing to do.', bn: 'সাহায্য চাওয়া সাহসের কাজ।' },
  { en: "Small steps count. Today's one is enough.", bn: 'ছোট পদক্ষেপও গোনা হয়। আজকের একটাই যথেষ্ট।' },
  { en: 'Slipping is not failing. You can begin again today.', bn: 'পিছলে যাওয়া মানে হেরে যাওয়া নয়। আজ আবার শুরু করা যায়।' },
  { en: 'No one here will judge you.', bn: 'এখানে কেউ আপনাকে বিচার করবে না।' },
  { en: 'Rest is part of recovery.', bn: 'বিশ্রামও সুস্থতার অংশ।' },
];

// One small character per card, each in its own colour (a hue shift of the purple companion).
const HUES = [0, 150, 95, 210, 300, 55, 250, 180, 120, 330];

const FELT_KEY = 'pathway_wall_felt';

const ROTATE_MS = 7000;

/**
 * One short note at a time, large and centred, with a small character above it
 * and a single "I feel this too" button below. It fades slowly to the next note;
 * the dots and arrows let people move on their own, and hovering or focusing
 * holds the current note. The heart is a private mark kept on this device: it
 * shows no counts.
 */
export const SafeWall: React.FC<{ isBn: boolean; memberNotes: WallNote[] }> = ({ isBn, memberNotes }) => {
  const { reducedMotion } = useTheme();
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [manual, setManual] = useState(false);
  const [felt, setFelt] = useState<string[]>([]);
  const [hearts, setHearts] = useState<number[]>([]);
  const heartTimer = useRef<number | undefined>(undefined);

  const own: WallNote[] = PATHWAY_LINES.map((line, i) => ({ id: `pathway-${i}`, text: isBn ? line.bn : line.en }));
  // Members' notes are spread between Pathway's own lines.
  const notes: WallNote[] = [];
  const members = [...memberNotes];
  own.forEach((line, i) => {
    if (i % 3 === 0 && members.length) notes.push(members.shift() as WallNote);
    notes.push(line);
  });
  notes.push(...members);
  const count = notes.length;
  const current = notes[index % count];

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(FELT_KEY) || '[]');
      if (Array.isArray(saved)) setFelt(saved.filter((x) => typeof x === 'string'));
    } catch {
      /* ignore a broken saved value */
    }
    return () => window.clearTimeout(heartTimer.current);
  }, []);

  useEffect(() => {
    const still = reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || held || count < 2) return;
    const timer = window.setTimeout(() => {
      setManual(false);
      setIndex((i) => (i + 1) % count);
    }, ROTATE_MS);
    return () => window.clearTimeout(timer);
  }, [index, held, reducedMotion, count]);

  const go = (next: number) => {
    setManual(true);
    setIndex((next + count) % count);
  };

  const isFelt = felt.includes(current.id);
  const toggleFeel = () => {
    if (!isFelt) {
      const stamp = Date.now();
      setHearts([stamp, stamp + 1, stamp + 2, stamp + 3, stamp + 4]);
      window.clearTimeout(heartTimer.current);
      heartTimer.current = window.setTimeout(() => setHearts([]), 1100);
    }
    setFelt((prev) => {
      const next = prev.includes(current.id) ? prev.filter((x) => x !== current.id) : [...prev, current.id];
      try {
        localStorage.setItem(FELT_KEY, JSON.stringify(next));
      } catch {
        /* private mode: the mark just lasts for this visit */
      }
      return next;
    });
  };

  return (
    <div
      className="wall"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <span className="wall-face" style={{ filter: `hue-rotate(${HUES[index % HUES.length]}deg)` }} aria-hidden="true">
        <MascotAvatar className="wall-face-svg" happy={isFelt} />
      </span>

      {/* every note sits in the same cell, so the stage keeps the height of the longest one */}
      <div className="wall-stage" aria-live={manual ? 'polite' : 'off'}>
        {notes.map((note, i) => (
          <figure key={note.id} className={`wall-note ${i === index ? 'wall-note-on' : ''}`} aria-hidden={i !== index}>
            <blockquote className="wall-text font-display">{note.text}</blockquote>
            <figcaption className="wall-from">
              {note.from || (isBn ? 'পাথওয়ের কথা' : 'From Pathway')}
              {note.context ? `, ${note.context}` : ''}
            </figcaption>
          </figure>
        ))}
      </div>

      <button type="button" className={`wall-feel ${isFelt ? 'wall-feel-on' : ''}`} aria-pressed={isFelt} onClick={toggleFeel}>
        <Heart className="w-4 h-4" weight={isFelt ? 'fill' : 'regular'} />
        <span>{isBn ? 'আমিও এটা অনুভব করি' : 'I feel this too'}</span>
        {hearts.map((h, i) => (
          <span key={h} className="wall-heart" style={{ ['--i' as string]: i }} aria-hidden="true">
            <Heart className="w-3.5 h-3.5" weight="fill" />
          </span>
        ))}
      </button>

      {count > 1 && (
        <div className="wall-nav">
          <button type="button" className="wall-arrow" onClick={() => go(index - 1)} aria-label={isBn ? 'আগের কথা' : 'Previous note'}>
            <ChevronLeft className="w-4 h-4" weight="bold" />
          </button>
          <div className="wall-dots">
            {notes.map((note, i) => (
              <button
                key={note.id}
                type="button"
                className={`wall-dot ${i === index ? 'wall-dot-on' : ''}`}
                onClick={() => go(i)}
                aria-label={isBn ? `কথা ${i + 1}` : `Note ${i + 1} of ${count}`}
                aria-current={i === index || undefined}
              />
            ))}
          </div>
          <button type="button" className="wall-arrow" onClick={() => go(index + 1)} aria-label={isBn ? 'পরের কথা' : 'Next note'}>
            <ChevronRight className="w-4 h-4" weight="bold" />
          </button>
        </div>
      )}
    </div>
  );
};
