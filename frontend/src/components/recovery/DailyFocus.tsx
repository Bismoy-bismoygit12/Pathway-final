'use client';

import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Lock } from '@/lib/icons';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { api } from '../../services/api';
import {
  Mood,
  OPEN_CRAVING_EVENT,
  getFocusGoalId,
  getTodaysCheckin,
  pickFocusGoal,
  saveCheckin,
  setFocusGoalId,
  skipCheckin,
  useCompanionLook,
  useRecoveryVersion
} from '../../services/recovery';
import { MascotAvatar } from '../chat/ChatMascot';
import type { Goal } from '../../types';

const MOODS: { key: Mood; en: string; bn: string }[] = [
  { key: 'peaceful', en: 'Peaceful', bn: 'শান্ত' },
  { key: 'good', en: 'Good', bn: 'ভালো' },
  { key: 'neutral', en: 'Okay', bn: 'ঠিকঠাক' },
  { key: 'struggling', en: 'Struggling', bn: 'কষ্ট হচ্ছে' },
  { key: 'heavy', en: 'Heavy', bn: 'ভারী' }
];

const CRAVINGS: { level: number; en: string; bn: string }[] = [
  { level: 0, en: 'None', bn: 'নেই' },
  { level: 3, en: 'A little', bn: 'একটু' },
  { level: 6, en: 'Strong', bn: 'বেশ' },
  { level: 9, en: 'Very strong', bn: 'খুব বেশি' }
];

/**
 * The first thing a patient sees: a 30-second check-in from the companion, then one small task.
 * It can always be skipped, and it never says anything about days missed.
 */
export const DailyFocus: React.FC<{
  goals: Goal[];
  onStartGoal: (goal: Goal) => void;
  onCheckedIn?: () => void;
}> = ({ goals, onStartGoal, onCheckedIn }) => {
  const { currentUser } = useAuth();
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const userId = currentUser?.id;
  useRecoveryVersion();
  const look = useCompanionLook();

  const checkin = getTodaysCheckin(userId);
  const [mood, setMood] = useState<Mood | null>(null);

  const name = currentUser?.nickname || currentUser?.fullName?.split(' ')[0] || '';

  // The task stays the same all day once it is chosen.
  const focusId = getFocusGoalId(userId);
  const focusGoal = (focusId && goals.find((g) => String(g.id) === focusId)) || (checkin ? pickFocusGoal(goals, checkin) : null);

  const finish = (level: number) => {
    if (!mood) return;
    saveCheckin(userId, mood, level);
    const goal = pickFocusGoal(goals, { mood, craving: level, at: '' });
    if (goal) setFocusGoalId(userId, String(goal.id));
    // The same check-in also goes to the patient's own progress log.
    api.post('/progress/checkins', { mood, cravingLevel: level, triggers: [] }).catch(() => {});
    onCheckedIn?.();
  };

  const skip = () => {
    skipCheckin(userId);
    const goal = pickFocusGoal(goals, null);
    if (goal) setFocusGoalId(userId, String(goal.id));
  };

  const hard = !!checkin && ((checkin.craving ?? 0) >= 6 || checkin.mood === 'struggling' || checkin.mood === 'heavy');

  let say: string;
  if (!checkin) {
    say = mood
      ? L('Thank you. And the craving right now?', 'ধন্যবাদ। আর এই মুহূর্তে ক্রেভিং কেমন?')
      : L(`Good to see you${name ? `, ${name}` : ''}. How are you today?`, `${name ? `${name}, ` : ''}আপনাকে দেখে ভালো লাগল। আজ কেমন আছেন?`);
  } else if (focusGoal && !focusGoal.completed) {
    say = hard
      ? L('Thank you for telling me. Let us do one calm thing together.', 'বলার জন্য ধন্যবাদ। চলুন একসাথে একটা শান্ত কাজ করি।')
      : L('Here is one small thing for today. Just this one.', 'আজকের জন্য একটা ছোট কাজ। শুধু এটুকুই।');
  } else {
    say = L('That is today done. I am glad you came.', 'আজকের কাজ হয়ে গেছে। আপনি এসেছেন, আমি খুশি।');
  }

  const chip =
    'min-h-[46px] px-4 rounded-full border text-sm font-semibold transition border-stone-300 dark:border-white/15 text-stone-800 dark:text-stone-100 hover:border-violet-400 hover:bg-violet-50 dark:hover:bg-violet-500/10';

  return (
    <section className="focus-card rounded-[2rem] p-5 sm:p-7" aria-live="polite">
      <div className="flex items-start gap-3 sm:gap-5">
        <MascotAvatar look={look} happy={!!checkin} className="w-16 h-16 sm:w-24 sm:h-24 shrink-0 focus-mascot" />
        <div className="flex-1 min-w-0 space-y-4">
          <p className="focus-bubble text-base sm:text-lg font-bold text-stone-900 dark:text-stone-50 leading-snug">{say}</p>

          {!checkin && !mood && (
            <div className="flex flex-wrap gap-2">
              {MOODS.map((m) => (
                <button key={m.key} type="button" onClick={() => setMood(m.key)} className={chip}>
                  {isBn ? m.bn : m.en}
                </button>
              ))}
            </div>
          )}

          {!checkin && mood && (
            <div className="flex flex-wrap gap-2">
              {CRAVINGS.map((c) => (
                <button key={c.level} type="button" onClick={() => finish(c.level)} className={chip}>
                  {isBn ? c.bn : c.en}
                </button>
              ))}
            </div>
          )}

          {!checkin && (
            <div className="flex items-center justify-between gap-3 flex-wrap text-xs text-stone-600 dark:text-stone-400">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                {L('Only you can see your answers.', 'আপনার উত্তর শুধু আপনিই দেখবেন।')}
              </span>
              <button type="button" onClick={skip} className="font-semibold underline underline-offset-2 min-h-[36px]">
                {L('Skip for today', 'আজ থাক')}
              </button>
            </div>
          )}

          {checkin && focusGoal && !focusGoal.completed && (
            <div className="rounded-2xl bg-white/80 dark:bg-black/30 border border-violet-200/80 dark:border-white/10 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="font-bold text-sm sm:text-base text-stone-900 dark:text-stone-50">
                  {isBn ? focusGoal.titleBn : focusGoal.title}
                </div>
                <div className="text-xs text-stone-600 dark:text-stone-400 mt-0.5 inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {isBn ? `প্রায় ${focusGoal.durationMinutes} মিনিট` : `About ${focusGoal.durationMinutes} min`}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onStartGoal(focusGoal)}
                className="min-h-[46px] px-6 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-bold text-sm inline-flex items-center justify-center gap-1.5 hover:brightness-110"
              >
                {L('Start', 'শুরু করুন')} <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {checkin && (!focusGoal || focusGoal.completed) && (
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-5 h-5" />
              {L('See you tomorrow. More is here if you want it.', 'কাল দেখা হবে। চাইলে নিচে আরও আছে।')}
            </div>
          )}

          {hard && (
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent(OPEN_CRAVING_EVENT))}
              className="text-sm font-bold text-violet-700 dark:text-violet-300 underline underline-offset-2 min-h-[36px]"
            >
              {L('Craving is strong? Open 5 minutes of help', 'ক্রেভিং বেশি? ৫ মিনিটের সাহায্য খুলুন')}
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
