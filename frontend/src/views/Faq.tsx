'use client';

import React, { useState } from 'react';
import { Link } from '@/lib/router';
import { useLanguage } from '../context/LanguageContext';
import { useCms } from '../context/CmsContext';

// The earlier black-and-white hero with giant tilted F, A, Q letters. Set to true to show it above the list.
const SHOW_LETTER_HERO = false;

export const Faq: React.FC = () => {
  const { language, t } = useLanguage();
  const { sections, isLoading } = useCms();
  const isBn = language === 'bn';

  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const faqs = Array.isArray(sections.faqs)
    ? sections.faqs.filter((item: any) => item && (item.questionEn || item.questionBn))
    : [];

  return (
    <div className="dark ref-stage faq2-stage max-w-5xl mx-auto px-4 sm:px-8 pt-8 sm:pt-12 pb-10 sm:pb-14">
      {SHOW_LETTER_HERO ? (
        <section className="faq-hero no-reveal -mx-4 sm:-mx-8 -mt-8 sm:-mt-12 mb-8">
          <span aria-hidden="true" className="faq-letter faq-f">F</span>
          <span aria-hidden="true" className="faq-letter faq-a">A</span>
          <span aria-hidden="true" className="faq-letter faq-q">Q</span>
          <span aria-hidden="true" className="faq-grain" />
        </section>
      ) : null}

      <h1 className="faq2-title" aria-label={isBn ? 'সচরাচর জিজ্ঞাসা' : 'Frequently Asked Questions'}>
        {isBn ? 'জিজ্ঞাসা' : 'FAQ'}
      </h1>

      <section className="no-reveal mt-10 sm:mt-16">
        {isLoading && faqs.length === 0 ? (
          <p className="faq2-row px-6 py-8 text-sm text-white/70">{isBn ? 'লোড হচ্ছে...' : 'Loading FAQs...'}</p>
        ) : faqs.length === 0 ? (
          <p className="faq2-row px-6 py-8 text-sm text-white/70">{isBn ? 'এখনো কোনো প্রশ্ন প্রকাশ হয়নি।' : 'No FAQs published yet.'}</p>
        ) : (
          <ul className="space-y-3 sm:space-y-3.5">
            {faqs.map((faq: any, idx: number) => {
              const isOpen = openIdx === idx;
              return (
                <li key={faq.id || idx} className={`faq2-row ${isOpen ? 'faq2-open' : ''}`}>
                  <button type="button" aria-expanded={isOpen} onClick={() => setOpenIdx(isOpen ? null : idx)} className="faq2-btn">
                    <span className="faq2-question">{isBn ? faq.questionBn || faq.questionEn : faq.questionEn || faq.questionBn}</span>
                    <span aria-hidden="true" className="faq2-plus" />
                  </button>
                  <div className="faq2-answer">
                    <div className="overflow-hidden">
                      <p className="faq2-answer-text">{isBn ? faq.answerBn || faq.answerEn : faq.answerEn || faq.answerBn}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-1 text-sm text-white/60">
          <p>{isBn ? 'উত্তর পাননি? আমাদের লিখুন, আমরা সাহায্য করব।' : 'Did not find your answer? Write to us and we will help.'}</p>
          <div className="flex flex-wrap gap-3">
            <Link to="/contact" className="faq2-link">{isBn ? 'যোগাযোগ করুন' : 'Contact us'}</Link>
            <Link to="/emergency" className="faq2-link faq2-link-solid">{t('app.getHelpNow')}</Link>
          </div>
        </div>
      </section>
    </div>
  );
};
