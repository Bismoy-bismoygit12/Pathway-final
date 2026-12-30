'use client';

import React, { useState } from 'react';
import { Lock } from '@/lib/icons';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  CompanionLook,
  RecoveryTotals,
  UNLOCKABLES,
  isUnlocked,
  nextUnlock,
  setLook,
  useCompanionLook,
  useRecoveryVersion
} from '../../services/recovery';
import { MascotAvatar } from '../chat/ChatMascot';
import { MASCOT_PALETTES } from '../chat/mascotLook';

const SLOTS: { slot: keyof CompanionLook; en: string; bn: string }[] = [
  { slot: 'color', en: 'Colour', bn: 'রং' },
  { slot: 'accessory', en: 'Wearing', bn: 'সাজ' },
  { slot: 'place', en: 'Place', bn: 'জায়গা' }
];

/**
 * The companion, in the look the patient chose. New colours, things to wear and places open as
 * good days and finished goals add up. Nothing is ever locked again, and the companion is always glad.
 */
export const CompanionCard: React.FC<{ totals: RecoveryTotals; compact?: boolean }> = ({ totals, compact = false }) => {
  const { currentUser } = useAuth();
  const { language, toBanglaDigits } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  useRecoveryVersion();
  const look = useCompanionLook();
  const [open, setOpen] = useState(!compact);
  const next = nextUnlock(totals);

  return (
    <section className="bg-white dark:bg-white/[0.04] border border-stone-200/80 dark:border-white/[0.08] rounded-3xl overflow-hidden">
      <div className="flex flex-col sm:flex-row">
        <div className={`companion-place companion-place-${look.place} sm:w-56 shrink-0 flex items-end justify-center pt-6 px-6`}>
          <MascotAvatar look={look} happy className="w-32 h-32 sm:w-36 sm:h-36 companion-figure" />
        </div>
        <div className="flex-1 min-w-0 p-5 sm:p-6 space-y-3">
          <h2 className="font-extrabold text-lg text-stone-900 dark:text-stone-50">{L('Your companion', 'আপনার সঙ্গী')}</h2>
          <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
            {L(
              'It grows with you. Each good day and each finished goal opens something new, and what opens stays open.',
              'এটা আপনার সাথে বড় হয়। প্রতিটি ভালো দিন আর শেষ করা লক্ষ্য নতুন কিছু খুলে দেয়, আর যা খোলে তা খোলাই থাকে।'
            )}
          </p>
          {next && (
            <p className="text-sm font-semibold text-violet-700 dark:text-violet-300">
              {next.unit === 'days'
                ? L(
                    `Next: ${next.item.name.en}, in ${next.left} more good ${next.left === 1 ? 'day' : 'days'}.`,
                    `পরেরটা: ${next.item.name.bn}, আর ${toBanglaDigits(next.left)}টি ভালো দিন পরে।`
                  )
                : L(
                    `Next: ${next.item.name.en}, in ${next.left} more ${next.left === 1 ? 'goal' : 'goals'}.`,
                    `পরেরটা: ${next.item.name.bn}, আর ${toBanglaDigits(next.left)}টি লক্ষ্য পরে।`
                  )}
            </p>
          )}
          {compact && (
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className="min-h-[44px] px-5 rounded-full border border-stone-300 dark:border-white/15 text-sm font-bold"
            >
              {open ? L('Close', 'বন্ধ করুন') : L('Change the look', 'সাজ বদলান')}
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="border-t border-stone-200/80 dark:border-white/[0.08] p-5 sm:p-6 space-y-4">
          {SLOTS.map(({ slot, en, bn }) => (
            <div key={slot} className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">{isBn ? bn : en}</h3>
              <div className="flex flex-wrap gap-2">
                {UNLOCKABLES.filter((u) => u.slot === slot).map((item) => {
                  const unlocked = isUnlocked(item, totals);
                  const chosen = look[slot] === item.id;
                  const need = item.days
                    ? L(`${item.days} good days`, `${toBanglaDigits(item.days)} ভালো দিন`)
                    : L(`${item.goals} goals`, `${toBanglaDigits(item.goals || 0)} লক্ষ্য`);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!unlocked}
                      aria-pressed={chosen}
                      onClick={() => setLook(currentUser?.id, slot, item.id)}
                      className={`min-h-[44px] px-3.5 rounded-full border text-sm font-semibold inline-flex items-center gap-2 transition ${
                        chosen
                          ? 'bg-violet-600 border-violet-600 text-white'
                          : unlocked
                            ? 'border-stone-300 dark:border-white/15 text-stone-800 dark:text-stone-100 hover:border-violet-400'
                            : 'border-dashed border-stone-300 dark:border-white/15 text-stone-500 dark:text-stone-400'
                      }`}
                    >
                      {slot === 'color' && (
                        <span className="w-4 h-4 rounded-full border border-black/10" style={{ background: MASCOT_PALETTES[item.id]?.body[2] }} />
                      )}
                      {!unlocked && <Lock className="w-3.5 h-3.5" />}
                      <span>{isBn ? item.name.bn : item.name.en}</span>
                      {!unlocked && <span className="text-xs font-medium">({need})</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
