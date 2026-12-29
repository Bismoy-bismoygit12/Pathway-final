'use client';

import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from '@/lib/icons';
import { useLanguage } from '../context/LanguageContext';
import { useCms } from '../context/CmsContext';

export const Faq: React.FC = () => {
  const { language } = useLanguage();
  const { sections, isLoading } = useCms();
  const isBn = language === 'bn';

  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const faqs = Array.isArray(sections.faqs)
    ? sections.faqs.filter((item: any) => item && (item.questionEn || item.questionBn))
    : [];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-semibold">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>{isBn ? 'সচরাচর জিজ্ঞাসা' : 'Frequently Asked Questions'}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 dark:text-stone-100">
          {isBn ? 'আপনার মনে থাকা প্রশ্নগুলোর উত্তর' : 'Clear, Kind Answers'}
        </h1>
        <p className="text-stone-600 dark:text-stone-400 text-sm">
          {isBn
            ? 'গোপনীয়তা, ডাক্তার পরামর্শ ও আরোগ্য প্রক্রিয়া সম্পর্কে সহজ ব্যাখ্যা।'
            : 'Everything you need to know about privacy, doctor booking, and our support tools.'}
        </p>
      </div>

      {isLoading && faqs.length === 0 ? (
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-8 text-center text-xs text-stone-500">
          {isBn ? 'লোড হচ্ছে...' : 'Loading FAQs...'}
        </div>
      ) : faqs.length === 0 ? (
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-8 text-center text-xs text-stone-500">
          No FAQs published yet.
        </div>
      ) : (
        <div className="space-y-3">
          {faqs.map((faq: any, idx: number) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={faq.id || idx}
                className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl overflow-hidden transition"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-stone-900 dark:text-stone-100 focus:outline-none"
                >
                  <span>{isBn ? faq.questionBn || faq.questionEn : faq.questionEn || faq.questionBn}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-stone-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-blue-600' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed border-t border-stone-100 dark:border-stone-800 pt-3">
                    {isBn ? faq.answerBn || faq.answerEn : faq.answerEn || faq.answerBn}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
