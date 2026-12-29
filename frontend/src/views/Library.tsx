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
      tone: 'neon-orange',
      icon: BookOpen,
      title: isBn ? 'ছোট, শান্ত গাইড' : 'Short Guides',
      text: isBn ? 'তাড়না, ঘুম ও মন নিয়ে সহজ ভাষায় লেখা।' : 'Plain-language reads on urges, sleep and mood.',
      link: isBn ? 'গাইড পড়ুন' : 'Read the Guides',
      onOpen: () => openSection('guides'),
    },
    {
      key: 'tools',
      tone: 'neon-blue',
      icon: Wind,
      title: isBn ? 'শান্ত করার টুল' : 'Calming Tools',
      text: isBn ? 'বক্স ব্রিদিং ও ৫-৪-৩-২-১ গ্রাউন্ডিং, এখনই।' : 'Box breathing and 5-4-3-2-1 grounding, ready right now.',
      link: isBn ? 'টুল খুলুন' : 'Open a Tool',
      onOpen: () => openSection('guides', 'breathing'),
    },
    {
      key: 'journals',
      tone: 'neon-green',
      icon: LibraryIcon,
      title: isBn ? 'গবেষণা জার্নাল' : 'Research Journals',
      text: isBn ? 'Europe PMC ও DOAJ থেকে ওপেন-অ্যাক্সেস গবেষণা।' : 'Open-access papers from Europe PMC and DOAJ.',
      link: isBn ? 'জার্নাল খুঁজুন' : 'Browse Journals',
      onOpen: () => openSection('journals'),
    },
  ];

  const num = (n: number) => (isBn ? n.toLocaleString('bn-BD') : String(n));
  const metrics = [
    {
      key: 'tools',
      shift: 'md:mt-11',
      top: isBn ? 'শান্ত করার' : 'Calming tools',
      bottom: isBn ? 'টুল প্রস্তুত' : 'ready to use',
      value: num(2),
      big: true,
      onOpen: () => openSection('guides', 'breathing'),
      art: (
        <svg viewBox="0 0 220 120" fill="none" className="metric-art" aria-hidden="true">
          {Array.from({ length: 45 }).map((_, i) => {
            const a = Math.PI * (1 - i / 44);
            return (
              <line key={i} x1={110 + Math.cos(a) * 104} y1={122 - Math.sin(a) * 104} x2={110 + Math.cos(a) * 112} y2={122 - Math.sin(a) * 112} stroke="currentColor" strokeWidth="1" opacity={0.25 + 0.5 * Math.sin(a)} />
            );
          })}
          <line x1="110" y1="2" x2="110" y2="70" stroke="#ffffff" strokeWidth="1.2" opacity="0.85" />
        </svg>
      ),
    },
    {
      key: 'journals',
      shift: 'md:mt-24',
      top: isBn ? 'ফ্রি গবেষণা' : 'Free research',
      bottom: isBn ? 'জার্নাল' : 'journals to browse',
      value: num(FREE_JOURNALS.length),
      big: false,
      onOpen: () => openSection('journals'),
      art: (
        <svg viewBox="0 0 220 170" fill="none" preserveAspectRatio="none" className="metric-art" aria-hidden="true">
          {[32, 80, 118, 178].map((x) => (
            <line key={x} x1={x} y1={x === 118 ? 14 : 90} x2={x} y2="170" stroke="currentColor" strokeWidth="0.8" opacity="0.35" vectorEffect="non-scaling-stroke" />
          ))}
          <path d="M0 132 C 22 118, 40 110, 60 114 S 88 108, 98 60 S 110 6, 118 12 S 132 70, 150 92 S 196 96, 220 84" stroke="currentColor" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
        </svg>
      ),
      dots: [[53.6, 7]],
    },
    {
      key: 'guides',
      shift: 'md:mt-0',
      top: isBn ? 'ছোট গাইড' : 'Short guides',
      bottom: isBn ? 'পড়ার জন্য' : 'to read today',
      value: num(articlesList.length),
      big: true,
      onOpen: () => openSection('guides'),
      art: (
        <svg viewBox="0 0 220 150" fill="none" preserveAspectRatio="none" className="metric-art" aria-hidden="true">
          {[[32, 62], [84, 48], [136, 72], [188, 14]].map(([x, y]) => (
            <line key={x} x1={x} y1={y} x2={x} y2="150" stroke="currentColor" strokeWidth="0.8" opacity="0.35" vectorEffect="non-scaling-stroke" />
          ))}
          <path d="M0 104 C 12 80, 22 64, 32 62 S 62 44, 84 48 S 116 74, 136 72 S 168 44, 188 14 S 210 -14, 220 -22" stroke="currentColor" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
        </svg>
      ),
      dots: [[14.5, 41.3], [38.2, 32], [61.8, 48], [85.5, 9.3]],
    },
  ];

  return (
    <div className="dark ref-stage lib-stage max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 pt-8 sm:pt-12 pb-14 space-y-10 sm:space-y-14">
      <div className="space-y-3">
        <h1 className="font-sans text-3xl sm:text-[2.3rem] font-normal tracking-normal text-white">
          {isBn ? 'লাইব্রেরি' : 'Your Recovery Library'}
        </h1>
        <p className="text-sm text-neutral-400 max-w-sm leading-relaxed">
          {isBn
            ? 'ছোট, শান্ত গাইড, সহায়ক টুল এবং হাজার হাজার ফ্রি গবেষণা জার্নাল।'
            : 'Short, calm guides, calming tools, and thousands of free research journals on addiction recovery.'}
        </p>
        <p className="pt-3 text-sm text-neutral-400">{isBn ? 'যেখান থেকে খুশি শুরু করুন।' : 'Start wherever feels right today.'}</p>
      </div>

      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {shelves.map((shelf) => {
            const Icon = shelf.icon;
            return (
              <button key={shelf.key} onClick={shelf.onOpen} className={`neon-card ${shelf.tone} group text-left cursor-pointer`}>
                <span className="neon-icon">
                  <Icon weight="regular" className="w-[18px] h-[18px]" />
                </span>
                <h2 className="mt-5 font-sans text-[1.6rem] leading-tight font-normal tracking-normal text-white">{shelf.title}</h2>
                <p className="mt-2 text-[0.82rem] leading-snug text-neutral-300 max-w-[15rem]">{shelf.text}</p>
                <span className="mt-3.5 inline-flex items-center gap-1.5 text-[0.8rem] font-bold text-white">
                  {shelf.link}
                  <ArrowRight weight="bold" className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-x-7 gap-y-3 text-[0.8rem] text-neutral-400">
          <button
            onClick={() => setLowDataMode(!lowDataMode)}
            aria-pressed={lowDataMode}
            className={`inline-flex items-center gap-2 cursor-pointer transition hover:text-white ${lowDataMode ? 'text-amber-300' : ''}`}
          >
            <Wifi weight="regular" className="w-4 h-4" />
            {lowDataMode ? (isBn ? 'লো-ডেটা মোড চালু' : 'Low-Data Mode ON') : isBn ? 'লো-ডেটা মোড' : 'Low-Data Mode'}
          </button>
          <span className="inline-flex items-center gap-2"><Sparkles weight="regular" className="w-4 h-4" />{isBn ? 'পড়তে ফ্রি' : 'Free to Read'}</span>
          <span className="inline-flex items-center gap-2"><Smile weight="regular" className="w-4 h-4" />{isBn ? 'বাংলা ও ইংরেজি' : 'Bangla and English'}</span>
        </div>
      </div>

      <div className="metric-row grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-3xl mx-auto items-start md:pb-4">
        {metrics.map((m) => (
          <button key={m.key} onClick={m.onOpen} className={`metric-card ${m.shift} group cursor-pointer`}>
            <span className="relative z-10 block text-center text-[0.95rem] leading-snug">
              <span className="block text-[#e9a877]">{m.top}</span>
              <span className="block text-white">{m.bottom}</span>
            </span>
            <span className="metric-art-wrap">
              {m.art}
              {(m.dots || []).map(([x, y]) => (
                <i key={`${x}-${y}`} className="metric-dot" style={{ left: `${x}%`, top: `${y}%` }} />
              ))}
            </span>
            <span className={`metric-number ${m.big ? '' : 'metric-number-sm'}`}>{m.value}</span>
          </button>
        ))}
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
