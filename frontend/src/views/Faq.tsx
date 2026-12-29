'use client';

import React, { useState } from 'react';
import { Link } from '@/lib/router';
import { Plus } from '@/lib/icons';
import { useLanguage } from '../context/LanguageContext';
import { useCms } from '../context/CmsContext';

export const Faq: React.FC = () => {
  const { language, t } = useLanguage();
  const { sections, isLoading } = useCms();
  const isBn = language === 'bn';

  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const faqs = Array.isArray(sections.faqs)
    ? sections.faqs.filter((item: any) => item && (item.questionEn || item.questionBn))
    : [];
  const num = (n: number) => (isBn ? n.toLocaleString('bn-BD', { minimumIntegerDigits: 2 }) : String(n).padStart(2, '0'));

  return (
    <div className="dark ref-stage faq-stage max-w-5xl mx-auto">
      <section className="faq-hero no-reveal">
        <h1 className="sr-only">{isBn ? 'সচরাচর জিজ্ঞাসা' : 'Frequently Asked Questions'}</h1>
        <span aria-hidden="true" className="faq-letter faq-f">F</span>
        <span aria-hidden="true" className="faq-letter faq-a">A</span>
        <span aria-hidden="true" className="faq-letter faq-q">Q</span>
        <span aria-hidden="true" className="faq-grain" />

        <p className="faq-note faq-note-left">
          {isBn
            ? 'পাথওয়ের সচরাচর জিজ্ঞাসায় স্বাগতম। গোপনীয়তা, ডাক্তার পরামর্শ ও আরোগ্য প্রক্রিয়া নিয়ে সবচেয়ে বেশি আসা প্রশ্নের সহজ উত্তর এখানে।'
            : 'Welcome to the Pathway FAQ, where we answer the most common questions about privacy, doctor booking, and our support tools.'}
        </p>
        <p className="faq-note faq-note-right">
          {isBn
            ? 'নতুন কিছু শুরু করলে মনে প্রশ্ন আসা স্বাভাবিক। নিচের তালিকা থেকে যেকোনো প্রশ্নে চাপ দিন, উত্তরটা পরিষ্কার ও সহজ ভাষায় পাবেন।'
            : 'Starting something new can be filled with questions, and clear, kind answers help. Pick any question in the list below to read how Pathway works, in plain language.'}
        </p>
      </section>

      <section className="no-reveal px-5 sm:px-10 pb-12 sm:pb-16">
        {isLoading && faqs.length === 0 ? (
          <p className="border-t border-white/20 py-10 text-center text-sm text-white/60">{isBn ? 'লোড হচ্ছে...' : 'Loading FAQs...'}</p>
        ) : faqs.length === 0 ? (
          <p className="border-t border-white/20 py-10 text-center text-sm text-white/60">{isBn ? 'এখনো কোনো প্রশ্ন প্রকাশ হয়নি।' : 'No FAQs published yet.'}</p>
        ) : (
          <ul className="border-b border-white/20">
            {faqs.map((faq: any, idx: number) => {
              const isOpen = openIdx === idx;
              return (
                <li key={faq.id || idx} className={`faq-row ${isOpen ? 'faq-row-open' : ''}`}>
                  <button type="button" aria-expanded={isOpen} onClick={() => setOpenIdx(isOpen ? null : idx)} className="faq-q-btn">
                    <span className="faq-num">{num(idx + 1)}</span>
                    <span className="flex-1">{isBn ? faq.questionBn || faq.questionEn : faq.questionEn || faq.questionBn}</span>
                    <span className="faq-plus">
                      <Plus weight="regular" className="w-4 h-4" />
                    </span>
                  </button>
                  <div className="faq-answer">
                    <div className="overflow-hidden">
                      <p className="faq-answer-text">{isBn ? faq.answerBn || faq.answerEn : faq.answerEn || faq.answerBn}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-white/70">
          <p>{isBn ? 'উত্তর পাননি? আমাদের লিখুন, আমরা সাহায্য করব।' : 'Did not find your answer? Write to us and we will help.'}</p>
          <div className="flex flex-wrap gap-3">
            <Link to="/contact" className="faq-btn">{isBn ? 'যোগাযোগ করুন' : 'Contact us'}</Link>
            <Link to="/emergency" className="faq-btn faq-btn-solid">{t('app.getHelpNow')}</Link>
          </div>
        </div>
      </section>
    </div>
  );
};
