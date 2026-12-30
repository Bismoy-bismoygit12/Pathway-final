'use client';

import React from 'react';
import { useParams, Link } from '@/lib/router';
import { ArrowLeft, Clock } from '@/lib/icons';
import { useLanguage } from '../context/LanguageContext';
import { useCms } from '../context/CmsContext';
import { resolveMediaUrl } from '../services/api';

export const ArticleDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { language } = useLanguage();
  const { sections } = useCms();
  const isBn = language === 'bn';

  const articlesList: any[] = Array.isArray(sections.articles) ? sections.articles : [];
  const article = articlesList.find((a) => a.id === id || a.slug === id);

  if (!article) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center space-y-4">
        <h2 className="text-xl font-bold">Article not found</h2>
        <Link to="/library" className="text-xs font-semibold text-blue-700 underline">
          Return to Library
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div>
        <Link
          to="/library"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-900 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Library</span>
        </Link>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 font-semibold">
            {isBn ? article.categoryBn : article.category}
          </span>
          <span className="text-stone-400">&bull;</span>
          <span className="text-stone-500 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            <span>{isBn ? article.readTimeBn : article.readTimeEn}</span>
          </span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight leading-tight">
          {isBn ? article.titleBn : article.titleEn}
        </h1>

        <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed font-medium">
          {isBn ? article.summaryBn : article.summaryEn}
        </p>
      </div>

      {article.featuredImageUrl && (
        <img
          src={resolveMediaUrl(article.featuredImageUrl)}
          alt={isBn ? article.titleBn : article.titleEn}
          className="w-full h-64 object-cover rounded-3xl border border-slate-200 dark:border-slate-800"
        />
      )}

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 sm:p-9 shadow-xs space-y-6 text-sm sm:text-base leading-relaxed text-stone-800 dark:text-stone-200">
        <div className="whitespace-pre-wrap font-sans space-y-4">
          {isBn ? article.contentBn : article.contentEn}
        </div>

        <div className="pt-6 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center gap-2">
          {(article.tags || []).map((tag: string) => (
            <span
              key={tag}
              className="text-xs px-3 py-1 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300"
            >
              #{tag}
            </span>
          ))}
        </div>
      </div>

      <div className="p-6 rounded-3xl bg-stone-100 dark:bg-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div>
          <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100">
            Need to talk through this feeling?
          </h4>
          <p className="text-xs text-stone-500">
            Our Pathway AI companion or verified psychiatrists are ready to support you.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/chat" className="px-4 py-2 rounded-xl bg-blue-700 text-white font-semibold text-xs">
            Open AI Chat
          </Link>
          <Link to="/doctors" className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-semibold">
            Find Doctor
          </Link>
        </div>
      </div>
    </div>
  );
};
