'use client';

import React from 'react';
import { Link } from '@/lib/router';
import { HeartHandshake, LifeBuoy, PhoneCall } from '@/lib/icons';
import { useLanguage } from '../../context/LanguageContext';
import emergency from '../../data/emergency.json';

/**
 * Shown the moment someone says they have had thoughts of death or of hurting themselves.
 * It offers a person to talk to right away. It does not judge, diagnose or lock anything.
 */
export const SupportNow: React.FC<{ onContinue?: () => void; continueLabel?: string }> = ({ onContinue, continueLabel }) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const lines = (emergency.hotlines as any[]).filter((h) => h.isPrimary).slice(0, 2);

  return (
    <section
      role="alert"
      className="no-reveal rounded-3xl border border-emerald-300 dark:border-emerald-400/30 bg-emerald-50 dark:bg-emerald-500/10 p-5 sm:p-6 space-y-4"
    >
      <div className="flex items-start gap-3">
        <HeartHandshake className="w-6 h-6 shrink-0 text-emerald-700 dark:text-emerald-300" />
        <div className="space-y-1">
          <h2 className="font-extrabold text-lg text-emerald-950 dark:text-emerald-50">
            {L('Thank you for telling us. You do not have to carry this alone.', 'জানানোর জন্য ধন্যবাদ। এই ভার আপনাকে একা বইতে হবে না।')}
          </h2>
          <p className="text-sm text-emerald-900 dark:text-emerald-100/90">
            {L(
              'Thoughts like these can feel very heavy. Talking to someone right now can help. If you are in danger, please call now.',
              'এমন চিন্তা খুব ভারী লাগতে পারে। এখনই কারও সঙ্গে কথা বললে হালকা লাগতে পারে। আপনি বিপদে থাকলে এখনই কল করুন।'
            )}
          </p>
        </div>
      </div>

      <ul className="grid gap-2 sm:grid-cols-2">
        {lines.map((line) => (
          <li key={line.id}>
            <a
              href={`tel:${line.number}`}
              className="flex min-h-[56px] items-center gap-3 rounded-2xl bg-white dark:bg-white/10 border border-emerald-200 dark:border-emerald-400/20 px-4 py-3 hover:bg-emerald-100/60 dark:hover:bg-white/15 transition"
            >
              <PhoneCall className="w-5 h-5 shrink-0 text-emerald-700 dark:text-emerald-300" />
              <span className="min-w-0">
                <span className="block text-sm font-bold text-stone-900 dark:text-white">{isBn ? line.nameBn : line.name}</span>
                <span className="block text-xs text-stone-600 dark:text-stone-300">
                  {line.number} · {isBn ? line.hoursBn : line.hours}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/emergency"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-800 px-5 text-sm font-bold text-white"
        >
          <LifeBuoy className="w-4 h-4" />
          {L('Open emergency support', 'জরুরি সহায়তা খুলুন')}
        </Link>
        {onContinue && (
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex min-h-[44px] items-center rounded-full border border-emerald-300 dark:border-emerald-400/30 px-5 text-sm font-semibold text-emerald-900 dark:text-emerald-100"
          >
            {continueLabel || L('Continue the questions', 'প্রশ্নগুলো চালিয়ে যান')}
          </button>
        )}
      </div>
    </section>
  );
};
