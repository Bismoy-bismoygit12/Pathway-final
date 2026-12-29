'use client';

import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';

const GOAL = 20;
const CELLS = 16;

const nextCell = (not: number) => {
  let n = not;
  while (n === not) n = Math.floor(Math.random() * CELLS);
  return n;
};

/** A slow game for restless hands: tap the light. No clock, no score to lose. */
export const CalmGame: React.FC = () => {
  const { language, toBanglaDigits } = useLanguage();
  const isBn = language === 'bn';
  const [lit, setLit] = useState(5);
  const [count, setCount] = useState(0);
  const finished = count >= GOAL;

  return (
    <div className="space-y-4 text-center">
      <p className="text-sm text-stone-700 dark:text-stone-300">
        {finished
          ? isBn ? 'সুন্দর। হাত আর মন দুটোই একটু শান্ত হলো।' : 'Lovely. Your hands and mind had a short rest.'
          : isBn ? 'যে ঘরে আলো জ্বলছে সেটায় ট্যাপ করুন। তাড়া নেই।' : 'Tap the light. There is no rush.'}
      </p>
      <div className="grid grid-cols-4 gap-2.5 max-w-[17rem] mx-auto">
        {Array.from({ length: CELLS }, (_, i) => (
          <button
            key={i}
            type="button"
            disabled={finished}
            onClick={() => {
              if (i !== lit) return;
              setCount((c) => c + 1);
              setLit(nextCell(i));
            }}
            aria-label={i === lit && !finished ? (isBn ? 'আলো' : 'Light') : isBn ? 'খালি ঘর' : 'Empty'}
            className={`aspect-square rounded-2xl transition-all duration-300 ${
              i === lit && !finished
                ? 'bg-gradient-to-br from-amber-300 to-orange-500 shadow-lg shadow-orange-500/40 scale-105'
                : 'bg-stone-200/80 dark:bg-white/[0.07]'
            }`}
          />
        ))}
      </div>
      <div className="text-sm font-bold text-violet-700 dark:text-violet-300">
        {isBn ? `${toBanglaDigits(Math.min(count, GOAL))} / ${toBanglaDigits(GOAL)}` : `${Math.min(count, GOAL)} / ${GOAL}`}
      </div>
      {finished && (
        <button
          type="button"
          onClick={() => setCount(0)}
          className="min-h-[44px] px-5 rounded-full border border-stone-300 dark:border-white/15 text-sm font-semibold"
        >
          {isBn ? 'আবার খেলুন' : 'Play again'}
        </button>
      )}
    </div>
  );
};
