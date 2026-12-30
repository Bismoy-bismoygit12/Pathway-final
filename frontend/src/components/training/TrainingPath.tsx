'use client';

import React, { useState } from 'react';
import { CheckCircle2, ChevronRight, Clock, Lightbulb, Lock, Pause, Play, PlayCircle } from '@/lib/icons';
import { useLanguage } from '../../context/LanguageContext';
import { Text2, TrainingDayInfo, TrainingState, training } from '../../services/training';
import { TrainingAccess } from './TrainingAccess';
import { TrainingCertificateCard } from './TrainingCertificateCard';
import { card, heading, muted, quietBtn } from './shared';

/** The user's own page: the path, the progress, each day with its lock, pause, sharing and the certificate. */
export const TrainingPath: React.FC<{
  state: TrainingState;
  onState: (state: TrainingState) => void;
  onOpenDay: (day: number) => void;
  onChangePath: () => void;
}> = ({ state, onState, onOpenDay, onChangePath }) => {
  const { language, toBanglaDigits, formatLocalizedDate } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const pick = (t: Text2) => t[language];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const enrollment = state.enrollment!;
  const track = state.tracks.find((t) => t.key === enrollment.trackKey);
  const paused = enrollment.status === 'paused';
  const allDone = state.progress.daysDone >= state.totalDays;
  const next = state.days.find((d) => d.status === 'open');
  const waiting = state.days.find((d) => d.status === 'tomorrow');

  const togglePause = async () => {
    setBusy(true);
    setError(null);
    const res = paused ? await training.resume() : await training.pause();
    setBusy(false);
    if (res.ok) onState(res.data);
    else setError(res.error);
  };

  const pace: Record<string, string> = {
    easy: L('Smaller steps for now', 'আপাতত ছোট ছোট ধাপ'),
    normal: L('Steady pace', 'স্বাভাবিক গতি'),
    stretch: L('With a small extra challenge', 'ছোট একটি বাড়তি চ্যালেঞ্জসহ'),
  };

  const dayRow = (d: TrainingDayInfo) => {
    const canOpen = d.status === 'done' || d.status === 'open';
    const label =
      d.status === 'done'
        ? L(`Finished${d.completedAt ? ` on ${formatLocalizedDate(d.completedAt)}` : ''}`, `শেষ হয়েছে${d.completedAt ? `, ${formatLocalizedDate(d.completedAt)}` : ''}`)
        : d.status === 'open'
        ? d.taskSubmitted || d.quizPassed
          ? L('In progress', 'চলছে')
          : L('Ready for you', 'আপনার জন্য খোলা')
        : d.status === 'tomorrow'
        ? L('Opens tomorrow', 'আগামীকাল খুলবে')
        : L('Opens after the lesson before it', 'আগের লেসন শেষ হলে খুলবে');
    const Icon = d.status === 'done' ? CheckCircle2 : d.status === 'open' ? PlayCircle : d.status === 'tomorrow' ? Clock : Lock;
    const tone = d.status === 'done' ? 'text-emerald-600' : d.status === 'open' ? 'text-violet-600' : 'text-stone-400';
    const inner = (
      <>
        <Icon className={`w-6 h-6 shrink-0 ${tone}`} />
        <span className="min-w-0 flex-1 text-left">
          <span className="block text-[11px] font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">
            {L(`Day ${d.day} · Level ${d.level}`, `${toBanglaDigits(d.day)} নম্বর দিন · লেভেল ${toBanglaDigits(d.level)}`)}
          </span>
          <span className={`block font-semibold text-sm ${canOpen ? 'text-stone-900 dark:text-stone-50' : 'text-stone-500 dark:text-stone-400'}`}>{pick(d.title)}</span>
          <span className="block text-xs text-stone-500 dark:text-stone-400">{label}</span>
        </span>
        {canOpen && <ChevronRight className="w-4 h-4 shrink-0 text-stone-400" />}
      </>
    );
    const box = 'w-full flex items-center gap-3 rounded-2xl border px-4 py-3 min-h-[64px]';
    return (
      <li key={d.day}>
        {canOpen ? (
          <button
            type="button"
            onClick={() => onOpenDay(d.day)}
            className={`${box} transition hover:border-violet-400 ${d.status === 'open' ? 'border-violet-500 bg-violet-50 dark:bg-violet-500/10' : 'border-stone-200 dark:border-white/10 bg-white dark:bg-white/[0.04]'}`}
          >
            {inner}
          </button>
        ) : (
          <div className={`${box} border-dashed border-stone-200 dark:border-white/10`} aria-disabled="true">{inner}</div>
        )}
      </li>
    );
  };

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className={`${heading} text-2xl sm:text-3xl flex items-center gap-2.5`}>
          <Lightbulb className="w-7 h-7 text-violet-600" />
          {L('Pathway training', 'Pathway ট্রেনিং')}
        </h1>
        <p className={muted}>
          {track ? pick(track.title) : ''}
          {enrollment.minutesPerDay ? ` · ${L(`${enrollment.minutesPerDay} minutes a day`, `দিনে ${toBanglaDigits(enrollment.minutesPerDay)} মিনিট`)}` : ''}
          {` · ${pace[enrollment.difficulty] || pace.normal}`}
        </p>
      </header>

      {paused && (
        <div className={`${card} space-y-3 border-amber-300 dark:border-amber-400/30`}>
          <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 leading-relaxed">
            {L('Your training is paused. Everything you finished is kept. Come back whenever you are ready.', 'আপনার ট্রেনিং থামানো আছে। যা শেষ করেছেন সব রাখা আছে। যখন প্রস্তুত, ফিরে আসুন।')}
          </p>
          <button type="button" disabled={busy} onClick={togglePause} className={quietBtn}>
            <Play className="w-4 h-4" />
            {L('Resume', 'আবার চালু করুন')}
          </button>
        </div>
      )}

      <section className={`${card} space-y-3`} aria-label={L('My progress', 'আমার অগ্রগতি')}>
        <h2 className={`${heading} text-base`}>{L('My progress', 'আমার অগ্রগতি')}</h2>
        <div className="flex items-end justify-between gap-3">
          <p className="text-3xl font-extrabold text-stone-900 dark:text-stone-50">
            {toBanglaDigits(state.progress.daysDone)}
            <span className="text-base font-semibold text-stone-500 dark:text-stone-400"> / {toBanglaDigits(state.totalDays)} {L('lessons finished', 'লেসন শেষ')}</span>
          </p>
          {state.progress.level && !allDone && (
            <p className="text-sm font-bold text-violet-700 dark:text-violet-300">{L(`Level ${state.progress.level} of 4`, `৪টির মধ্যে লেভেল ${toBanglaDigits(state.progress.level)}`)}</p>
          )}
        </div>
        <div
          className="h-3 rounded-full bg-stone-200 dark:bg-white/10 overflow-hidden"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={state.totalDays}
          aria-valuenow={state.progress.daysDone}
        >
          <div className="h-full bg-violet-600 transition-all" style={{ width: `${state.progress.percent}%` }} />
        </div>
        <p className={muted}>
          {allDone
            ? L('You finished every lesson of this path.', 'আপনি এই পথের সব লেসন শেষ করেছেন।')
            : next
            ? L(`Day ${next.day} is ready for you.`, `${toBanglaDigits(next.day)} নম্বর দিন আপনার জন্য খোলা আছে।`)
            : waiting
            ? L(`Today's lesson is done. Day ${waiting.day} opens tomorrow.`, `আজকের লেসন শেষ। ${toBanglaDigits(waiting.day)} নম্বর দিন আগামীকাল খুলবে।`)
            : ''}
          {!allDone && ` ${L('A missed day takes nothing away.', 'একদিন বাদ পড়লে কিছুই হারায় না।')}`}
        </p>
      </section>

      {allDone && <TrainingCertificateCard state={state} onState={onState} />}

      <section className="space-y-3 print:hidden">
        <h2 className={`${heading} text-base`}>{L('Lessons', 'লেসন')}</h2>
        <ol className="space-y-2.5">{state.days.map(dayRow)}</ol>
      </section>

      <div className="print:hidden space-y-5">
        <TrainingAccess />

        {error && <p className="text-sm font-semibold text-rose-700 dark:text-rose-300" role="alert">{error}</p>}
        <div className="flex flex-wrap items-center gap-3">
          {enrollment.status === 'active' && (
            <button type="button" disabled={busy} onClick={togglePause} className={quietBtn}>
              <Pause className="w-4 h-4" />
              {L('Pause my training', 'ট্রেনিং থামিয়ে রাখুন')}
            </button>
          )}
          <button type="button" onClick={onChangePath} className={quietBtn}>{L('Change path or plan', 'পথ বা প্ল্যান বদলান')}</button>
        </div>
        <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
          {L(
            'Pausing or changing path never deletes your finished lessons. This training does not replace your doctor, and it does not promise a job or income.',
            'থামালে বা পথ বদলালে শেষ করা লেসন কখনো মুছে যায় না। এই ট্রেনিং ডাক্তারের বদলে নয়, এবং চাকরি বা আয়ের কথা দেয় না।'
          )}
        </p>
      </div>
    </div>
  );
};
