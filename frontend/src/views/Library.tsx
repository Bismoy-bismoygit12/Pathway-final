'use client';

import React, { useState } from 'react';
import { Link } from '@/lib/router';
import {
  Search,
  Bookmark,
  Sparkles,
  Wind,
  Smile,
  ArrowRight,
  Wifi,
  Headphones,
  BookOpen,
  Library as LibraryIcon
} from '@/lib/icons';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useCms } from '../context/CmsContext';
import { BreathingTool } from '../components/relaxation/BreathingTool';
import { GroundingTool } from '../components/relaxation/GroundingTool';
import { JournalBrowser } from '../components/library/JournalBrowser';
import { FREE_JOURNALS } from '../services/journals';

export const Library: React.FC = () => {
  const { language, t } = useLanguage();
  const { lowDataMode, setLowDataMode } = useTheme();
  const { sections } = useCms();
  const isBn = language === 'bn';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [libraryTab, setLibraryTab] = useState<'guides' | 'journals'>(() =>
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tab') === 'journals' ? 'journals' : 'guides'
  );
  const [activeRelaxationTool, setActiveRelaxationTool] = useState<'none' | 'breathing' | 'grounding'>('none');

  const articlesList: any[] = Array.isArray(sections.articles) ? sections.articles : [];
  const categories = ['all', ...Array.from(new Set(articlesList.map((a) => a.category).filter(Boolean)))];

  const filteredArticles = articlesList.filter((art) => {
    const matchesCat = selectedCategory === 'all' || art.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesQuery =
      !q ||
      String(art.titleEn || art.title || '').toLowerCase().includes(q) ||
      String(art.titleBn || '').includes(searchQuery) ||
      String(art.summaryEn || art.summary || '').toLowerCase().includes(q) ||
      (art.tags || []).some((tag: string) => tag.toLowerCase().includes(q));
    return matchesCat && matchesQuery;
  });

  const toggleBookmark = (id: string) => {
    setBookmarkedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const openSection = (tab: 'guides' | 'journals', tool: 'none' | 'breathing' = 'none') => {
    setLibraryTab(tab);
    setActiveRelaxationTool(tool);
    window.setTimeout(() => {
      document.getElementById(tool !== 'none' ? 'library-tools' : 'library-content')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  // The three shelves of the library. Every number is counted from real content.
  const shelves = [
    {
      key: 'guides',
      tone: 'glow-amber',
      icon: BookOpen,
      count: articlesList.length,
      unit: isBn ? 'টি গাইড' : articlesList.length === 1 ? 'guide' : 'guides',
      title: isBn ? 'ছোট, শান্ত গাইড' : 'Short, calm guides',
      text: isBn ? 'তাড়না, ঘুম ও মন নিয়ে সহজ ভাষায় লেখা।' : 'Plain-language reads on urges, sleep and mood.',
      link: isBn ? 'গাইড পড়ুন' : 'Read the guides',
      onOpen: () => openSection('guides'),
      art: (
        <svg viewBox="0 0 240 90" fill="none" preserveAspectRatio="none" className="glow-art" aria-hidden="true">
          <path d="M0 62 C 40 20, 70 22, 100 44 S 150 72, 180 40 S 220 8, 240 4" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          {[[36, 33], [100, 44], [166, 54], [214, 14]].map(([x, y]) => (
            <line key={x} x1={x} y1={y} x2={x} y2="90" stroke="currentColor" strokeWidth="0.75" opacity="0.45" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
      ),
    },
    {
      key: 'tools',
      tone: 'glow-orange',
      icon: Wind,
      count: 2,
      unit: isBn ? 'টি শান্ত করার টুল' : 'calming tools',
      title: isBn ? 'এখনই শান্ত হোন' : 'Calm down right now',
      text: isBn ? 'বক্স ব্রিদিং ও ৫-৪-৩-২-১ গ্রাউন্ডিং।' : 'Box breathing and 5-4-3-2-1 grounding.',
      link: isBn ? 'টুল খুলুন' : 'Open a tool',
      onOpen: () => openSection('guides', 'breathing'),
      art: (
        <svg viewBox="0 0 240 90" fill="none" className="glow-art" aria-hidden="true">
          {Array.from({ length: 41 }).map((_, i) => {
            const a = Math.PI * (1 - i / 40);
            const long = i % 5 === 0;
            const r1 = long ? 96 : 104;
            return (
              <line
                key={i}
                x1={120 + Math.cos(a) * r1}
                y1={118 - Math.sin(a) * r1}
                x2={120 + Math.cos(a) * 112}
                y2={118 - Math.sin(a) * 112}
                stroke="currentColor"
                strokeWidth={long ? 1.4 : 0.8}
                opacity={long ? 0.9 : 0.5}
              />
            );
          })}
          <line x1="120" y1="2" x2="120" y2="48" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      ),
    },
    {
      key: 'journals',
      tone: 'glow-ember',
      icon: LibraryIcon,
      count: FREE_JOURNALS.length,
      unit: isBn ? 'টি ফ্রি জার্নাল' : 'free journals',
      title: isBn ? 'ফ্রি গবেষণা জার্নাল' : 'Free research journals',
      text: isBn ? 'Europe PMC ও DOAJ থেকে ওপেন-অ্যাক্সেস গবেষণা।' : 'Open-access papers from Europe PMC and DOAJ.',
      link: isBn ? 'জার্নাল খুঁজুন' : 'Browse journals',
      onOpen: () => openSection('journals'),
      art: (
        <svg viewBox="0 0 240 90" fill="none" preserveAspectRatio="none" className="glow-art" aria-hidden="true">
          <path d="M0 74 C 40 70, 60 60, 84 58 S 104 52, 116 18 S 138 60, 160 62 S 210 56, 240 46" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          {[60, 116, 180].map((x) => (
            <line key={x} x1={x} y1="20" x2={x} y2="90" stroke="currentColor" strokeWidth="0.75" opacity="0.4" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
      ),
    },
  ];

  return (
    <div className="space-y-10 sm:space-y-12 pb-16 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 pt-2 sm:pt-6">
        <div className="space-y-3">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-stone-900 dark:text-white">
            {t('nav.library')}
          </h1>
          <p className="text-base sm:text-lg text-stone-600 dark:text-stone-300 max-w-xl">
            {isBn
              ? 'ছোট, শান্ত গাইড, সহায়ক টুল এবং হাজার হাজার ফ্রি গবেষণা জার্নাল।'
              : 'Short, calm guides, calming tools, and thousands of free research journals on addiction recovery.'}
          </p>
        </div>

        <button
          onClick={() => setLowDataMode(!lowDataMode)}
          aria-pressed={lowDataMode}
          className={`px-4 py-2.5 rounded-full border text-sm font-semibold transition flex items-center gap-2 shrink-0 cursor-pointer ${
            lowDataMode
              ? 'bg-amber-100 border-amber-300 text-amber-900 dark:bg-amber-400/15 dark:border-amber-400/40 dark:text-amber-200'
              : 'border-stone-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] text-stone-700 dark:text-stone-200 hover:border-orange-400/60'
          }`}
        >
          <Wifi className="w-4 h-4" />
          <span>{lowDataMode ? (isBn ? 'লো-ডেটা মোড চালু' : 'Low-Data Mode ON') : isBn ? 'লো-ডেটা মোড' : 'Low-Data Mode'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {shelves.map((shelf) => {
          const Icon = shelf.icon;
          return (
            <button key={shelf.key} onClick={shelf.onOpen} className={`glow-card ${shelf.tone} group text-left cursor-pointer`}>
              <span className="glow-card-icon">
                <Icon className="w-5 h-5" />
              </span>
              <div className="glow-card-figure">
                {shelf.art}
                <div className="relative flex items-baseline gap-2">
                  <span className="glow-number font-display">{isBn ? shelf.count.toLocaleString('bn-BD') : shelf.count}</span>
                  <span className="text-sm font-medium text-stone-700 dark:text-white/80">{shelf.unit}</span>
                </div>
              </div>
              <div className="relative space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-semibold text-stone-900 dark:text-white">{shelf.title}</h2>
                <p className="text-sm text-stone-600 dark:text-stone-300">{shelf.text}</p>
                <span className="inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-stone-900 dark:text-white">
                  {shelf.link}
                  <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div id="library-content" className="scroll-mt-24 flex gap-1 p-1 rounded-full border border-stone-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] w-full sm:w-fit">
        <button
          onClick={() => setLibraryTab('guides')}
          className={`flex-1 sm:flex-none px-5 py-2.5 rounded-full text-sm font-semibold transition cursor-pointer ${
            libraryTab === 'guides' ? 'bg-stone-900 dark:bg-white text-white dark:text-stone-900 shadow-md' : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
          }`}
        >
          {isBn ? 'গাইড ও টুল' : 'Guides & Tools'}
        </button>
        <button
          onClick={() => setLibraryTab('journals')}
          className={`flex-1 sm:flex-none px-5 py-2.5 rounded-full text-sm font-semibold transition cursor-pointer ${
            libraryTab === 'journals' ? 'bg-stone-900 dark:bg-white text-white dark:text-stone-900 shadow-md' : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
          }`}
        >
          {isBn ? 'ফ্রি গবেষণা জার্নাল' : 'Free Research Journals'}
        </button>
      </div>

      {libraryTab === 'journals' ? (
        <JournalBrowser isBn={isBn} lowDataMode={lowDataMode} />
      ) : (
      <>
      <div id="library-tools" className="lux-card scroll-mt-24 p-6 sm:p-7 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="icon-tile w-10 h-10"><Sparkles className="w-5 h-5" /></span>
            <h2 className="font-semibold text-lg sm:text-xl text-stone-900 dark:text-stone-100">
              {isBn ? 'শান্ত করার টুল' : 'Interactive Calming Tools'}
            </h2>
          </div>
          {activeRelaxationTool !== 'none' && (
            <button onClick={() => setActiveRelaxationTool('none')} className="text-sm text-stone-500 dark:text-stone-400 hover:underline cursor-pointer">
              {isBn ? 'টুল লুকান' : 'Hide tool'}
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setActiveRelaxationTool(activeRelaxationTool === 'breathing' ? 'none' : 'breathing')}
            className={`px-5 py-3 rounded-full text-sm font-semibold transition flex items-center gap-2 cursor-pointer ${
              activeRelaxationTool === 'breathing'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-600/30 border border-orange-500'
                : 'bg-white/70 dark:bg-white/[0.04] text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-white/10 hover:border-orange-400/60'
            }`}
          >
            <Wind className="w-5 h-5" />
            <span>{isBn ? 'বক্স ব্রিদিং' : 'Guided Box Breathing Player'}</span>
          </button>

          <button
            onClick={() => setActiveRelaxationTool(activeRelaxationTool === 'grounding' ? 'none' : 'grounding')}
            className={`px-5 py-3 rounded-full text-sm font-semibold transition flex items-center gap-2 cursor-pointer ${
              activeRelaxationTool === 'grounding'
                ? 'bg-orange-500 text-white shadow-md shadow-orange-600/30 border border-orange-500'
                : 'bg-white/70 dark:bg-white/[0.04] text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-white/10 hover:border-orange-400/60'
            }`}
          >
            <Smile className="w-5 h-5" />
            <span>{isBn ? '৫-৪-৩-২-১ গ্রাউন্ডিং' : '5-4-3-2-1 Sensory Grounding Tool'}</span>
          </button>
        </div>

        {activeRelaxationTool === 'breathing' && <BreathingTool />}
        {activeRelaxationTool === 'grounding' && <GroundingTool />}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-5 h-5 text-stone-400 absolute left-4 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isBn ? 'গাইড খুঁজুন: তাড়না, ঘুম, পুষ্টি...' : 'Search guides by title, urge, sleep, nutrition...'}
            className="w-full pl-12 pr-4 py-3 rounded-full border border-stone-300 dark:border-white/10 bg-white dark:bg-white/[0.04] text-sm"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto text-sm pb-1 sm:pb-0">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2.5 rounded-full capitalize font-medium whitespace-nowrap transition cursor-pointer border ${
                selectedCategory === cat
                  ? 'bg-orange-500 border-orange-500 text-white shadow-md shadow-orange-600/30'
                  : 'border-stone-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] text-stone-600 dark:text-stone-300 hover:border-orange-400/60'
              }`}
            >
              {cat === 'all' ? (isBn ? 'সব গাইড' : 'All Guides') : cat}
            </button>
          ))}
        </div>
      </div>

      {filteredArticles.length === 0 ? (
        <div className="lux-card p-10 text-center text-sm text-stone-500 dark:text-stone-400">
          {isBn ? 'এই খোঁজে কোনো গাইড মেলেনি। অন্য শব্দ দিয়ে চেষ্টা করুন।' : 'No guides match this search. Try another word or category.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredArticles.map((art) => {
            const isBookmarked = bookmarkedIds.includes(art.id);
            return (
              <div
                key={art.id}
                className="guide-card group flex flex-col justify-between space-y-4 p-6"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="px-2.5 py-1 rounded-full bg-orange-100 dark:bg-orange-500/15 text-orange-800 dark:text-orange-200 font-medium text-xs">
                      {isBn ? art.categoryBn : art.category}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-stone-500 dark:text-stone-400 text-xs">{isBn ? art.readTimeBn : art.readTimeEn}</span>
                      <button
                        onClick={() => toggleBookmark(art.id)}
                        aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark this guide'}
                        aria-pressed={isBookmarked}
                        className={`p-1.5 rounded-full cursor-pointer transition hover:bg-stone-900/5 dark:hover:bg-white/10 ${isBookmarked ? 'text-blue-600' : 'text-stone-400'}`}
                      >
                        <Bookmark weight={isBookmarked ? 'fill' : 'duotone'} className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="font-semibold text-lg sm:text-xl text-stone-900 dark:text-stone-100">
                    {isBn ? art.titleBn : art.titleEn}
                  </h3>

                  <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed line-clamp-3">
                    {isBn ? art.summaryBn : art.summaryEn}
                  </p>
                </div>

                <div className="relative pt-4 border-t border-stone-200/70 dark:border-white/[0.08] flex items-center justify-between">
                  {art.audioPlaceholder && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-blue-700 dark:text-blue-300 font-semibold">
                      <Headphones className="w-4 h-4" />
                      <span>Audio guide</span>
                    </span>
                  )}
                  <Link
                    to={`/library/${art.id}`}
                    className="text-sm font-semibold text-stone-900 dark:text-white inline-flex items-center gap-1.5 ml-auto"
                  >
                    <span>{isBn ? 'পড়ুন' : 'Read Article'}</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </>
      )}
    </div>
  );
};
