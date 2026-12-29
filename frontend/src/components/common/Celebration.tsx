'use client';

import React, { useEffect } from 'react';
import { Trophy } from '@/lib/icons';
import { useLanguage } from '../../context/LanguageContext';
import { useCompanionLook } from '../../services/recovery';
import { MascotAvatar } from '../chat/ChatMascot';

interface CelebrationProps {
  show: boolean;
  title: string;
  subtitle: string;
  points?: number;
  onClose: () => void;
}

const CONFETTI = ['#fbbf24', '#f97316', '#a78bfa', '#34d399', '#fb7185', '#60a5fa'];

/** A small, short celebration: the companion cheers and a few pieces of confetti fall once. */
export const Celebration: React.FC<CelebrationProps> = ({ show, title, subtitle, points, onClose }) => {
  const { language, toBanglaDigits } = useLanguage();
  const isBn = language === 'bn';
  const look = useCompanionLook();

  useEffect(() => {
    if (show) {
      const timer = setTimeout(() => {
        onClose();
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [show, onClose]);

  if (!show) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative overflow-hidden bg-white dark:bg-stone-900 rounded-3xl p-6 sm:p-8 max-w-sm w-full text-center shadow-2xl border border-violet-200 dark:border-white/10 anim-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="celebrate-confetti" aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <span
              key={i}
              style={{
                left: `${6 + ((i * 47) % 88)}%`,
                background: CONFETTI[i % CONFETTI.length],
                animationDelay: `${(i % 7) * 90}ms`
              }}
            />
          ))}
        </div>

        <MascotAvatar look={look} happy className="relative w-24 h-24 mx-auto mb-3 celebrate-mascot" />

        <h3 className="relative text-xl font-bold text-stone-900 dark:text-stone-100">{title}</h3>
        <p className="relative text-sm text-stone-600 dark:text-stone-400 mt-2 leading-relaxed">{subtitle}</p>

        {points !== undefined && points > 0 && (
          <div className="relative inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-bold text-sm mt-4 border border-amber-200 dark:border-amber-900/60">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>{isBn ? `+${toBanglaDigits(points)} পয়েন্ট` : `+${points} Points`}</span>
          </div>
        )}

        <div className="relative mt-6">
          <button
            onClick={onClose}
            className="w-full min-h-[44px] px-4 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold shadow-sm transition"
          >
            {isBn ? 'এগিয়ে যান' : 'Continue'}
          </button>
        </div>
      </div>
    </div>
  );
};
