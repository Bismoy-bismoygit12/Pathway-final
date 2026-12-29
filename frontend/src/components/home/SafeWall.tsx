'use client';

import React, { useEffect, useState } from 'react';
import { Heart, Pause, Play } from '@/lib/icons';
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

const NoteCard: React.FC<{
  note: WallNote;
  hue: number;
  isBn: boolean;
  felt: boolean;
  onFeel: (id: string) => void;
  copy?: boolean;
}> = ({ note, hue, isBn, felt, onFeel, copy = false }) => {
  const [hearts, setHearts] = useState<number[]>([]);
  const press = () => {
    if (!felt) {
      const stamp = Date.now();
      setHearts([stamp, stamp + 1, stamp + 2, stamp + 3, stamp + 4]);
      window.setTimeout(() => setHearts([]), 1100);
    }
    onFeel(note.id);
  };
  return (
    <figure className="wall-card">
      <span className="wall-face" style={{ filter: `hue-rotate(${hue}deg)` }}>
        <MascotAvatar className="wall-face-svg" happy={felt} />
      </span>
      <blockquote className="wall-text">{note.text}</blockquote>
      <figcaption className="wall-from">
        <span className="wall-from-name">{note.from || (isBn ? 'পাথওয়ের কথা' : 'From Pathway')}</span>
        {note.context && <span className="wall-from-context">{note.context}</span>}
      </figcaption>
      <button
        type="button"
        className={`wall-feel ${felt ? 'wall-feel-on' : ''}`}
        aria-pressed={felt}
        tabIndex={copy ? -1 : undefined}
        onClick={press}
      >
        <Heart className="w-4 h-4" weight={felt ? 'fill' : 'regular'} />
        <span>{isBn ? 'আমিও এটা অনুভব করি' : 'I feel this too'}</span>
        {hearts.map((h, i) => (
          <span key={h} className="wall-heart" style={{ ['--i' as string]: i }} aria-hidden="true">
            <Heart className="w-3.5 h-3.5" weight="fill" />
          </span>
        ))}
      </button>
    </figure>
  );
};

/**
 * A wall of short anonymous notes drifting in two rows, one each way.
 * Hovering, focusing or pressing Pause stops the drift. "I feel this too" is a
 * private mark kept on this device: it shows no counts.
 */
export const SafeWall: React.FC<{ isBn: boolean; memberNotes: WallNote[] }> = ({ isBn, memberNotes }) => {
  const { reducedMotion } = useTheme();
  const [paused, setPaused] = useState(false);
  const [felt, setFelt] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(FELT_KEY) || '[]');
      if (Array.isArray(saved)) setFelt(saved.filter((x) => typeof x === 'string'));
    } catch {
      /* ignore a broken saved value */
    }
  }, []);

  const toggleFeel = (id: string) => {
    setFelt((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(FELT_KEY, JSON.stringify(next));
      } catch {
        /* private mode: the mark just lasts for this visit */
      }
      return next;
    });
  };

  const own: WallNote[] = PATHWAY_LINES.map((line, i) => ({ id: `pathway-${i}`, text: isBn ? line.bn : line.en }));
  // Spread members' notes between Pathway's lines, then deal the cards into two rows.
  const all: WallNote[] = [];
  const members = [...memberNotes];
  own.forEach((line, i) => {
    if (i % 3 === 0 && members.length) all.push(members.shift() as WallNote);
    all.push(line);
  });
  all.push(...members);
  const rows = [all.filter((_, i) => i % 2 === 0), all.filter((_, i) => i % 2 === 1)];

  return (
    <div className={`wall ${paused ? 'wall-paused' : ''} ${reducedMotion ? 'wall-still' : ''}`}>
      <div className="wall-bar">
        <button type="button" className="wall-toggle" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
          {paused ? <Play className="w-3.5 h-3.5" weight="fill" /> : <Pause className="w-3.5 h-3.5" weight="fill" />}
          <span>{paused ? (isBn ? 'চালু করুন' : 'Play') : isBn ? 'থামান' : 'Pause'}</span>
        </button>
      </div>
      {rows.map((row, r) => (
        <div key={r} className="wall-row">
          <div className={`wall-track ${r === 1 ? 'wall-track-back' : ''}`}>
            {[false, true].map((copy) => (
              <div key={String(copy)} className="wall-set" aria-hidden={copy || undefined}>
                {row.map((note, i) => {
                  const hue = HUES[(i * 2 + r) % HUES.length];
                  return (
                    <NoteCard key={note.id} note={note} hue={hue} isBn={isBn} felt={felt.includes(note.id)} onFeel={toggleFeel} copy={copy} />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
