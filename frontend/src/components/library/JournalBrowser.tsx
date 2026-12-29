'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, ExternalLink, Search, Loader2, X, Library as LibraryIcon, RefreshCw, Bookmark } from '@/lib/icons';
import {
  FREE_JOURNALS,
  JOURNAL_TOPICS,
  JournalArticle,
  searchFreeJournals,
} from '../../services/journals';

interface Props {
  isBn: boolean;
  lowDataMode: boolean;
}

const SAVED_KEY = 'pathway_saved_journals';

function loadSaved(): JournalArticle[] {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const JournalBrowser: React.FC<Props> = ({ isBn, lowDataMode }) => {
  const [topic, setTopic] = useState(JOURNAL_TOPICS[0].key);
  const [query, setQuery] = useState(JOURNAL_TOPICS[0].query);
  const [input, setInput] = useState('');
  const [articles, setArticles] = useState<JournalArticle[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [started, setStarted] = useState(!lowDataMode);
  const [open, setOpen] = useState<JournalArticle | null>(null);
  const [saved, setSaved] = useState<JournalArticle[]>(loadSaved);
  const [showSaved, setShowSaved] = useState(false);
  const requestId = useRef(0);

  const load = useCallback(async (q: string, p: number) => {
    const id = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const res = await searchFreeJournals(q, p);
      if (id !== requestId.current) return;
      setArticles((prev) => {
        if (p === 1) return res.articles;
        const ids = new Set(prev.map((a) => a.id));
        return [...prev, ...res.articles.filter((a) => !ids.has(a.id))];
      });
      setTotal(res.total);
      setHasMore(res.hasMore && res.articles.length > 0);
      setPage(p);
    } catch (e: any) {
      if (id !== requestId.current) return;
      setError(e?.message || 'Could not load journals.');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (started) load(query, 1);
  }, [query, started, load]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
    } catch {
      /* ignore */
    }
  }, [saved]);

  const isSaved = (id: string) => saved.some((a) => a.id === id);
  const toggleSave = (art: JournalArticle) =>
    setSaved((prev) => (prev.some((a) => a.id === art.id) ? prev.filter((a) => a.id !== art.id) : [art, ...prev]));

  const pickTopic = (key: string) => {
    const t = JOURNAL_TOPICS.find((x) => x.key === key);
    if (!t) return;
    setTopic(key);
    setInput('');
    setShowSaved(false);
    setStarted(true);
    setQuery(t.query);
  };

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q) return;
    setTopic('');
    setShowSaved(false);
    setStarted(true);
    setQuery(q);
  };

  const list = showSaved ? saved : articles;

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-emerald-50 to-blue-50 dark:from-stone-900 dark:to-slate-900 border border-emerald-100 dark:border-emerald-900/40 rounded-3xl p-6 space-y-2">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-emerald-700" />
          <h2 className="font-bold text-sm sm:text-base text-stone-900 dark:text-stone-100">
            {isBn ? 'ফ্রি গবেষণা জার্নাল' : 'Free Research Journals'}
          </h2>
        </div>
        <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
          {isBn
            ? 'Europe PMC ও DOAJ (Directory of Open Access Journals) থেকে হাজার হাজার ফ্রি, ওপেন-অ্যাক্সেস গবেষণা প্রবন্ধ। সব প্রবন্ধ বিনামূল্যে পুরোটা পড়া যায়।'
            : 'Thousands of free, open-access research papers from Europe PMC and DOAJ (Directory of Open Access Journals). Every paper here can be read in full at no cost.'}
        </p>
      </div>

      <form onSubmit={submitSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-4 top-3.5" />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isBn ? 'যেকোনো বিষয়ে জার্নাল খুঁজুন (ইংরেজিতে)...' : 'Search any topic, e.g. alcohol, gambling, CBT, opioids...'}
            className="w-full pl-11 pr-4 py-2.5 rounded-2xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-slate-900 text-xs sm:text-sm"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2.5 rounded-2xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 transition"
        >
          {isBn ? 'খুঁজুন' : 'Search'}
        </button>
      </form>

      <div className="flex items-center gap-1.5 overflow-x-auto text-xs pb-1">
        {JOURNAL_TOPICS.map((t) => (
          <button
            key={t.key}
            onClick={() => pickTopic(t.key)}
            className={`px-3 py-2 rounded-xl font-medium whitespace-nowrap transition ${
              topic === t.key && !showSaved
                ? 'bg-blue-700 text-white shadow-xs'
                : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300'
            }`}
          >
            {isBn ? t.labelBn : t.labelEn}
          </button>
        ))}
        <button
          onClick={() => setShowSaved(!showSaved)}
          className={`px-3 py-2 rounded-xl font-medium whitespace-nowrap transition inline-flex items-center gap-1 ${
            showSaved ? 'bg-emerald-700 text-white' : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
          {isBn ? `সংরক্ষিত (${saved.length})` : `Saved (${saved.length})`}
        </button>
      </div>

      {!started && !showSaved ? (
        <div className="bg-amber-50 border border-amber-200 rounded-3xl p-6 text-center space-y-3">
          <p className="text-xs text-amber-800">
            {isBn
              ? 'লো-ডেটা মোড চালু আছে। জার্নাল লোড করতে নিচের বাটনে চাপুন।'
              : 'Low-Data Mode is on. Tap below to load journals.'}
          </p>
          <button
            onClick={() => setStarted(true)}
            className="px-4 py-2 rounded-2xl bg-amber-600 text-white text-xs font-semibold"
          >
            {isBn ? 'জার্নাল লোড করুন' : 'Load journals'}
          </button>
        </div>
      ) : (
        <>
          {!showSaved && total > 0 && (
            <p className="text-[11px] text-stone-500">
              {isBn
                ? `প্রায় ${total.toLocaleString()} টি ফ্রি প্রবন্ধ পাওয়া গেছে। দেখানো হচ্ছে ${articles.length} টি।`
                : `About ${total.toLocaleString()} free papers found. Showing ${articles.length}.`}
            </p>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-xs text-red-700 flex items-center justify-between gap-3">
              <span>{error}</span>
              <button onClick={() => load(query, page)} className="inline-flex items-center gap-1 font-semibold">
                <RefreshCw className="w-3.5 h-3.5" /> {isBn ? 'আবার চেষ্টা' : 'Retry'}
              </button>
            </div>
          )}

          {list.length === 0 && !loading && !error && (
            <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-8 text-center text-xs text-stone-500">
              {showSaved
                ? isBn ? 'এখনও কোনো জার্নাল সংরক্ষণ করা হয়নি।' : 'You have not saved any papers yet.'
                : isBn ? 'কোনো প্রবন্ধ পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজুন।' : 'No papers found. Try another search word.'}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {list.map((art) => (
              <div
                key={art.id}
                className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-5 flex flex-col justify-between gap-3 hover:border-blue-300 transition"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 font-semibold">
                      {isBn ? 'ফ্রি' : 'Free'} · {art.source}
                    </span>
                    <div className="flex items-center gap-2">
                      {art.year && <span className="text-stone-400">{art.year}</span>}
                      <button
                        onClick={() => toggleSave(art)}
                        aria-label="Save"
                        className={`p-1 rounded-lg ${isSaved(art.id) ? 'text-blue-600' : 'text-stone-400'}`}
                      >
                        <Bookmark className={`w-4 h-4 ${isSaved(art.id) ? 'fill-blue-600' : ''}`} />
                      </button>
                    </div>
                  </div>
                  <h3 className="font-bold text-sm text-stone-900 dark:text-stone-100 line-clamp-3">{art.title}</h3>
                  {art.journal && <p className="text-[11px] italic text-blue-700 dark:text-blue-400 line-clamp-1">{art.journal}</p>}
                  {art.abstract && (
                    <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed line-clamp-3">{art.abstract}</p>
                  )}
                </div>
                <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setOpen(art)}
                    className="text-xs font-bold text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    {isBn ? 'সারাংশ পড়ুন' : 'Read summary'}
                  </button>
                  <a
                    href={art.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-emerald-700 hover:underline inline-flex items-center gap-1"
                  >
                    {isBn ? 'পুরো প্রবন্ধ' : 'Full paper'} <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>

          {loading && (
            <div className="flex items-center justify-center gap-2 text-xs text-stone-500 py-6">
              <Loader2 className="w-4 h-4 animate-spin" />
              {isBn ? 'জার্নাল লোড হচ্ছে...' : 'Loading journals...'}
            </div>
          )}

          {!showSaved && hasMore && !loading && (
            <div className="text-center">
              <button
                onClick={() => load(query, page + 1)}
                className="px-5 py-2.5 rounded-2xl border border-blue-300 text-blue-700 text-xs font-semibold hover:bg-blue-50 transition"
              >
                {isBn ? 'আরও জার্নাল দেখুন' : 'Load more papers'}
              </button>
            </div>
          )}
        </>
      )}

      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <LibraryIcon className="w-5 h-5 text-blue-700" />
          <h3 className="font-bold text-sm text-stone-900 dark:text-stone-100">
            {isBn ? 'ফ্রি জার্নাল ওয়েবসাইট' : 'Free open-access journals to explore'}
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {FREE_JOURNALS.map((j) => (
            <a
              key={j.url}
              href={j.url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 rounded-2xl border border-stone-200 dark:border-stone-800 hover:border-blue-300 transition flex items-start justify-between gap-2"
            >
              <span>
                <span className="block text-xs font-semibold text-stone-800 dark:text-stone-200">{j.name}</span>
                <span className="block text-[11px] text-stone-500">{j.publisher}</span>
              </span>
              <ExternalLink className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
            </a>
          ))}
        </div>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setOpen(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white dark:bg-stone-900 w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-bold text-base sm:text-lg text-stone-900 dark:text-stone-100">{open.title}</h3>
              <button onClick={() => setOpen(null)} aria-label="Close" className="p-1 text-stone-400 hover:text-stone-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-[11px] text-stone-500 space-y-1">
              {open.authors && <p>{open.authors}</p>}
              <p className="italic text-blue-700 dark:text-blue-400">
                {[open.journal, open.year].filter(Boolean).join(' · ')}
              </p>
              <p>{isBn ? 'উৎস' : 'Source'}: {open.source}{open.doi ? ` · DOI ${open.doi}` : ''}</p>
            </div>
            <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed whitespace-pre-line">
              {open.abstract || (isBn ? 'এই প্রবন্ধের সারাংশ পাওয়া যায়নি।' : 'No summary available for this paper.')}
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <a
                href={open.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-2xl bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                {isBn ? 'পুরো প্রবন্ধ ফ্রি পড়ুন' : 'Read the full paper free'} <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                onClick={() => toggleSave(open)}
                className="px-4 py-2.5 rounded-2xl border border-stone-300 dark:border-stone-700 text-xs font-semibold"
              >
                {isSaved(open.id) ? (isBn ? 'সংরক্ষিত ✓' : 'Saved ✓') : isBn ? 'সংরক্ষণ করুন' : 'Save for later'}
              </button>
            </div>
            <p className="text-[10px] text-stone-400">
              {isBn
                ? 'এই গবেষণাগুলো শিক্ষামূলক। চিকিৎসার সিদ্ধান্তের জন্য আপনার ডাক্তারের সাথে কথা বলুন।'
                : 'These research papers are for learning. Please talk to your doctor before making treatment decisions.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
