'use client';

import React, { useState } from 'react';
import { Sparkles } from '@/lib/icons';
import { useLanguage } from '../../context/LanguageContext';
import { Text2, TrainingState, training } from '../../services/training';
import { card, heading, muted, primaryBtn, quietBtn } from './shared';

/** Step 1 result and step 2: the three closest paths, every other path, then the plan (level and minutes). */
export const TrainingChoose: React.FC<{
  state: TrainingState;
  onSaved: (state: TrainingState) => void;
  onRetake: () => void;
  onCancel?: () => void;
}> = ({ state, onSaved, onRetake, onCancel }) => {
  const { language, toBanglaDigits } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const pick = (t: Text2) => t[language];

  const enrollment = state.enrollment;
  const suggestions = enrollment?.suggestions || [];
  const suggestedKeys = suggestions.map((s) => s.key);
  const others = state.tracks.filter((t) => !suggestedKeys.includes(t.key));

  const [trackKey, setTrackKey] = useState<string>(enrollment?.trackKey || suggestions[0]?.key || '');
  const [experience, setExperience] = useState<'new' | 'some'>(enrollment?.experience || 'new');
  const [minutes, setMinutes] = useState<number>(enrollment?.minutesPerDay || 20);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setError(null);
    const res = await training.savePlan(trackKey, experience, minutes);
    setBusy(false);
    if (res.ok) onSaved(res.data);
    else setError(res.error);
  };

  const trackCard = (key: string, title: Text2, text: Text2, suggested: boolean) => {
    const selected = trackKey === key;
    const offline = state.tracks.find((t) => t.key === key)?.kind === 'offline';
    return (
      <label
        key={key}
        className={`block rounded-3xl border p-4 cursor-pointer transition ${
          selected ? 'border-violet-600 bg-violet-50 dark:bg-violet-500/15' : 'border-stone-200/80 dark:border-white/[0.08] bg-white dark:bg-white/[0.04] hover:border-violet-400'
        }`}
      >
        <span className="flex items-start gap-3">
          <input type="radio" name="track" checked={selected} onChange={() => setTrackKey(key)} className="mt-1 w-4 h-4 accent-violet-600" />
          <span className="space-y-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className={`${heading} text-base`}>{pick(title)}</span>
              {suggested && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-violet-600 text-white">{L('Suggested', 'প্রস্তাবিত')}</span>
              )}
              {offline && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-stone-200 dark:bg-white/10 text-stone-700 dark:text-stone-200">
                  {L('Offline practice', 'অফলাইন অনুশীলন')}
                </span>
              )}
            </span>
            <span className="block text-sm text-stone-600 dark:text-stone-400 leading-relaxed">{pick(text)}</span>
          </span>
        </span>
      </label>
    );
  };

  const choice = (active: boolean) =>
    `min-h-[44px] px-4 rounded-full border text-sm font-bold transition ${
      active ? 'border-violet-600 bg-violet-600 text-white' : 'border-stone-300 dark:border-white/15 text-stone-800 dark:text-stone-100'
    }`;

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className={`${heading} text-2xl`}>{L('Choose your path', 'আপনার পথ বেছে নিন')}</h1>
        <p className={muted}>
          {suggestions.length
            ? L('These three are closest to your answers. It is a suggestion, and it can be wrong. The choice is yours, and you can change it later.', 'আপনার উত্তরের সঙ্গে এই তিনটি সবচেয়ে মেলে। এটি একটি পরামর্শ, ভুলও হতে পারে। সিদ্ধান্ত আপনার, পরে বদলাতেও পারবেন।')
            : L('Pick the path you want to try. You can change it later.', 'যে পথটি চেষ্টা করতে চান সেটি বেছে নিন। পরে বদলাতে পারবেন।')}
        </p>
      </header>

      {enrollment?.note && (
        <p className="flex items-start gap-2.5 text-sm text-violet-900 dark:text-violet-100 bg-violet-50 dark:bg-violet-500/10 border border-violet-200 dark:border-violet-400/20 rounded-2xl px-4 py-3 leading-relaxed">
          <Sparkles className="w-4 h-4 mt-1 shrink-0" />
          <span>
            <span className="font-bold">{L('From the AI trainer: ', 'AI ট্রেইনার থেকে: ')}</span>
            {enrollment.note}
          </span>
        </p>
      )}

      <div className="grid gap-3">
        {suggestions.map((s) => trackCard(s.key, s.title, s.why, true))}
        {others.map((t) => trackCard(t.key, t.title, t.blurb, false))}
      </div>

      <section className={`${card} space-y-4`}>
        <h2 className={`${heading} text-base`}>{L('Your plan', 'আপনার প্ল্যান')}</h2>
        <div className="space-y-2">
          <p className="text-sm font-semibold text-stone-800 dark:text-stone-200">{L('Where are you starting from?', 'কোথা থেকে শুরু করছেন?')}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={experience === 'new'} onClick={() => setExperience('new')} className={choice(experience === 'new')}>
              {L('I am new to this', 'আমি একদম নতুন')}
            </button>
            <button type="button" aria-pressed={experience === 'some'} onClick={() => setExperience('some')} className={choice(experience === 'some')}>
              {L('I have tried it a little', 'একটু আধটু করেছি')}
            </button>
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-semibold text-stone-800 dark:text-stone-200">{L('How many minutes a day can you give?', 'দিনে কত মিনিট দিতে পারবেন?')}</p>
          <div className="flex flex-wrap gap-2">
            {[10, 20, 30].map((m) => (
              <button key={m} type="button" aria-pressed={minutes === m} onClick={() => setMinutes(m)} className={choice(minutes === m)}>
                {L(`${m} minutes`, `${toBanglaDigits(m)} মিনিট`)}
              </button>
            ))}
          </div>
        </div>
        <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
          {L(
            `The path has ${state.totalDays} lessons in 4 levels, one lesson a day. The trainer makes the steps easier or adds a small extra challenge as it sees how you are doing.`,
            `এই পথে ৪টি লেভেলে ${toBanglaDigits(state.totalDays)}টি লেসন আছে, দিনে একটি করে। আপনি কেমন করছেন দেখে ট্রেইনার ধাপগুলো সহজ করবে বা ছোট একটি বাড়তি চ্যালেঞ্জ দেবে।`
          )}
        </p>
      </section>

      {error && <p className="text-sm font-semibold text-rose-700 dark:text-rose-300" role="alert">{error}</p>}

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={!trackKey || busy} onClick={save} className={primaryBtn}>
          {enrollment?.trackKey ? L('Save', 'রেখে দিন') : L('Start this path', 'এই পথে শুরু করুন')}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={quietBtn}>{L('Cancel', 'বাতিল')}</button>
        )}
        <button type="button" onClick={onRetake} className="text-sm font-semibold underline text-stone-600 dark:text-stone-400">
          {suggestions.length ? L('Answer the questions again', 'প্রশ্নগুলো আবার উত্তর দিন') : L('Help me choose with a few questions', 'কয়েকটি প্রশ্ন দিয়ে বাছতে সাহায্য করুন')}
        </button>
      </div>
    </div>
  );
};
