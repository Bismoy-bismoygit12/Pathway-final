'use client';

import React from 'react';
import { useLanguage } from '../../context/LanguageContext';

const STOPS = [
  { days: 1, x: 40, y: 128, en: 'Day 1', bn: '১ দিন' },
  { days: 7, x: 147, y: 62, en: '7 days', bn: '৭ দিন' },
  { days: 30, x: 253, y: 128, en: '30 days', bn: '৩০ দিন' },
  { days: 90, x: 360, y: 62, en: '90 days', bn: '৯০ দিন' }
];

/** How far along the three stretches of the path the patient is, 0 to 3. */
function travelled(days: number): number {
  if (days <= 0) return 0;
  for (let i = 0; i < STOPS.length - 1; i++) {
    const from = STOPS[i].days;
    const to = STOPS[i + 1].days;
    if (days < to) return i + (days - from) / (to - from);
  }
  return STOPS.length - 1;
}

/** The recovery map: one glowing line, and a light that comes on at 1, 7, 30 and 90 good days. */
export const RecoveryPath: React.FC<{ goodDays: number }> = ({ goodDays }) => {
  const { language, toBanglaDigits } = useLanguage();
  const isBn = language === 'bn';
  const done = travelled(goodDays);
  const next = STOPS.find((s) => s.days > goodDays);

  const line = 'M40 128 C90 128 97 62 147 62 C197 62 203 128 253 128 C303 128 310 62 360 62';

  return (
    <section className="rpath rounded-3xl p-5 sm:p-7 space-y-3">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-white">{isBn ? 'আপনার রিকভারি পথ' : 'Your recovery path'}</h2>
          <p className="text-xs sm:text-sm text-stone-300">
            {isBn
              ? `মোট ${toBanglaDigits(goodDays)} দিন ভালো কেটেছে। এই দিনগুলো আপনারই থাকবে।`
              : `${goodDays} good ${goodDays === 1 ? 'day' : 'days'} in total. These days stay yours.`}
          </p>
        </div>
        {next && (
          <span className="text-xs font-semibold text-amber-200 bg-white/10 rounded-full px-3 py-1.5">
            {isBn
              ? `পরের আলো: আর ${toBanglaDigits(next.days - goodDays)} দিন`
              : `Next light: ${next.days - goodDays} more ${next.days - goodDays === 1 ? 'day' : 'days'}`}
          </span>
        )}
      </div>

      <svg viewBox="0 0 400 190" className="w-full max-w-2xl mx-auto h-auto" role="img" aria-label={isBn ? `রিকভারি পথ, মোট ${goodDays} দিন` : `Recovery path, ${goodDays} good days`}>
        <defs>
          <filter id="rpathGlow" x="-30%" y="-80%" width="160%" height="260%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>
        <path d={line} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 9" />
        {done > 0 && (
          <>
            <path d={line} pathLength={3} fill="none" stroke="#ff7a14" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${done} 3`} filter="url(#rpathGlow)" opacity="0.8" />
            <path className="rpath-line" d={line} pathLength={3} fill="none" stroke="#ffb057" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${done} 3`} />
          </>
        )}
        {STOPS.map((s) => {
          const lit = goodDays >= s.days;
          const above = s.y < 100;
          return (
            <g key={s.days}>
              {lit && <circle cx={s.x} cy={s.y} r="24" fill="#ff7a14" opacity="0.5" filter="url(#rpathGlow)" />}
              <circle
                cx={s.x}
                cy={s.y}
                r="17"
                fill={lit ? '#ff8a1f' : '#141414'}
                stroke={lit ? '#ffd9a8' : 'rgba(255,255,255,0.3)'}
                strokeWidth="2"
                strokeDasharray={lit ? undefined : '3 4'}
                className={next?.days === s.days ? 'rpath-next' : undefined}
              />
              <text x={s.x} y={s.y + 4.5} textAnchor="middle" fontSize="13" fontWeight="800" fill={lit ? '#1c0a00' : '#d6d3d1'}>
                {isBn ? toBanglaDigits(s.days) : s.days}
              </text>
              <text x={s.x} y={above ? s.y - 28 : s.y + 40} textAnchor="middle" fontSize="12" fontWeight="700" fill={lit ? '#ffd9a8' : '#a8a29e'}>
                {isBn ? s.bn : s.en}
              </text>
            </g>
          );
        })}
      </svg>
    </section>
  );
};
