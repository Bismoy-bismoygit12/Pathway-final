'use client';

import React from 'react';
import { Link } from '@/lib/router';
import { ArrowRight, Sparkles } from '@/lib/icons';
import { useLanguage } from '../context/LanguageContext';
import { useCms } from '../context/CmsContext';
import { resolveMediaUrl } from '../services/api';

export const Services: React.FC = () => {
  const { language } = useLanguage();
  const { sections } = useCms();
  const isBn = language === 'bn';

  const srv = sections.services || {};
  const list = Array.isArray(srv.services) ? srv.services : [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{isBn ? srv.badgeBn || 'সেবাসমূহ' : srv.badgeEn || 'Recovery & Clinical Services'}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
          {isBn ? srv.pageTitleBn || 'আমাদের সুস্থতা সেবাসমূহ' : srv.pageTitleEn || 'Compassionate Programs Built Around Your Pace'}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          {isBn ? srv.pageDescriptionBn : srv.pageDescriptionEn}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {list.map((item: any) => (
          <div
            key={item.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xs flex flex-col justify-between"
          >
            {item.imageUrl && (
              <img
                src={resolveMediaUrl(item.imageUrl)}
                alt={isBn ? item.titleBn : item.titleEn}
                className="w-full h-48 object-cover bg-slate-100"
              />
            )}
            <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <h2 className="font-bold text-lg text-slate-900 dark:text-white">
                  {isBn ? item.titleBn : item.titleEn}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {isBn ? item.descriptionBn : item.descriptionEn}
                </p>
              </div>
              {item.ctaLink && (
                <div className="pt-3">
                  <Link
                    to={item.ctaLink}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition"
                  >
                    <span>{isBn ? item.ctaLabelBn || 'আরও দেখুন' : item.ctaLabelEn || 'Explore'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
