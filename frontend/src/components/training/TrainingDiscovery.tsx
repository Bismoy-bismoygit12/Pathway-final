'use client';

import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight } from '@/lib/icons';
import { useLanguage } from '../../context/LanguageContext';
import { DiscoveryQuestion, SafetyNotice, Text2, TrainingState, isSafety, training } from '../../services/training';
import { SafetyPanel, card, field, heading, muted, primaryBtn, quietBtn } from './shared';

/** Step 1: a few questions and one small try-out. The result is a suggestion; the user chooses. */
export const TrainingDiscovery: React.FC<{ onDone: (state: TrainingState) => void; onSkip: () => void }> = ({ onDone, onSkip }) => {
  const { language, toBanglaDigits } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const pick = (t: Text2) => t[language];

  const [questions, setQuestions] = useState<DiscoveryQuestion[] | null>(null);
  const [tryoutText, setTryoutText] = useState<Text2 | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [step, setStep] = useState(0);
  const [tryout, setTryout] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [safety, setSafety] = useState<SafetyNotice | null>(null);

  useEffect(() => {
    let alive = true;
    training.discovery().then((res) => {
      if (!alive) return;
      if (res.ok) {
        setQuestions(res.data.questions);
        setTryoutText(res.data.tryout);
      } else setError(res.error);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!questions) return <p className={muted} role="status">{error || L('Loading...', 'লোড হচ্ছে...')}</p>;

  const total = questions.length + 1;
  const onTryout = step === questions.length;
  const question = questions[step];

  const submit = async () => {
    setBusy(true);
    setError(null);
    const res = await training.submitDiscovery(answers, tryout, language);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    if (isSafety(res.data)) return setSafety(res.data);
    onDone(res.data);
  };

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className={`${heading} text-2xl`}>{L('Let us find your direction', 'চলুন আপনার দিক খুঁজি')}</h1>
        <p className={muted}>
          {L('There are no right or wrong answers. Choose what feels most like you.', 'এখানে ঠিক বা ভুল উত্তর নেই। যেটি আপনার সঙ্গে সবচেয়ে মেলে সেটি বেছে নিন।')}
        </p>
        <div className="h-2 rounded-full bg-stone-200 dark:bg-white/10 overflow-hidden" aria-hidden="true">
          <div className="h-full bg-violet-600 transition-all" style={{ width: `${((step + 1) / total) * 100}%` }} />
        </div>
        <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">
          {L(`Step ${step + 1} of ${total}`, `${toBanglaDigits(total)}টির মধ্যে ${toBanglaDigits(step + 1)} নম্বর ধাপ`)}
        </p>
      </header>

      {safety ? (
        <SafetyPanel notice={safety} isBn={isBn} onClose={() => setSafety(null)} />
      ) : onTryout ? (
        <div className={`${card} space-y-3`}>
          <label htmlFor="tryout" className={`${heading} text-base block`}>{tryoutText ? pick(tryoutText) : ''}</label>
          <textarea id="tryout" rows={4} maxLength={1500} value={tryout} onChange={(e) => setTryout(e.target.value)} className={field} />
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {L('You can leave this empty. If you write something, the AI trainer reads it to add a short personal note.', 'এটি ফাঁকা রাখতে পারেন। কিছু লিখলে AI ট্রেইনার সেটি পড়ে একটি ছোট ব্যক্তিগত নোট যোগ করবে।')}
          </p>
        </div>
      ) : (
        <fieldset className={`${card} space-y-3`}>
          <legend className={`${heading} text-base mb-3`}>{pick(question.text)}</legend>
          {question.options.map((option) => {
            const selected = answers[question.id] === option.id;
            return (
              <label
                key={option.id}
                className={`flex items-center gap-3 min-h-[48px] px-4 py-2.5 rounded-2xl border text-sm font-medium cursor-pointer transition ${
                  selected
                    ? 'border-violet-600 bg-violet-50 dark:bg-violet-500/15 text-violet-900 dark:text-violet-100'
                    : 'border-stone-300 dark:border-white/15 text-stone-800 dark:text-stone-200 hover:border-violet-400'
                }`}
              >
                <input
                  type="radio"
                  name={question.id}
                  checked={selected}
                  onChange={() => setAnswers((prev) => ({ ...prev, [question.id]: option.id }))}
                  className="w-4 h-4 accent-violet-600"
                />
                {pick(option.label)}
              </label>
            );
          })}
        </fieldset>
      )}

      {error && <p className="text-sm font-semibold text-rose-700 dark:text-rose-300" role="alert">{error}</p>}

      <div className="flex flex-wrap items-center gap-3">
        {step > 0 && (
          <button type="button" onClick={() => setStep(step - 1)} className={quietBtn}>
            <ArrowLeft className="w-4 h-4" />
            {L('Back', 'পেছনে')}
          </button>
        )}
        {onTryout ? (
          <button type="button" disabled={busy} onClick={submit} className={primaryBtn}>
            {busy ? L('Looking...', 'দেখা হচ্ছে...') : L('Show my paths', 'আমার পথগুলো দেখান')}
          </button>
        ) : (
          <button type="button" disabled={!answers[question.id]} onClick={() => setStep(step + 1)} className={primaryBtn}>
            {L('Next', 'পরেরটি')}
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
        <button type="button" onClick={onSkip} className="text-sm font-semibold underline text-stone-600 dark:text-stone-400">
          {L('Skip and see all paths', 'বাদ দিয়ে সব পথ দেখুন')}
        </button>
      </div>
    </div>
  );
};
