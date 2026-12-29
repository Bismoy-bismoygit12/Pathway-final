'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Play, Pause, Sparkles, Award } from '@/lib/icons';
import { useLanguage } from '../../context/LanguageContext';
import { resolveMediaUrl } from '../../services/api';

import imgLabFile from '../../assets/images/pharma_microscope_lab_1794420573618.webp';
import imgCapsulesFile from '../../assets/images/pharma_capsules_tablets_1794420574939.webp';
import imgVialsFile from '../../assets/images/pharma_sterile_vials_1794420574478.webp';
import imgScientistFile from '../../assets/images/pharma_scientist_research_1794420574894.webp';
import imgSyrupFile from '../../assets/images/pharma_syrup_formulation_1794420612985.webp';

export interface CarouselSlideInput {
  id: string;
  enabled?: boolean;
  image?: string;
  imageUrl?: string;
  altTextEn?: string;
  altTextBn?: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  badgeEn: string;
  badgeBn: string;
  statEn: string;
  statBn: string;
  statLabelEn: string;
  statLabelBn: string;
}

const imgLab = imgLabFile.src;
const imgCapsules = imgCapsulesFile.src;
const imgVials = imgVialsFile.src;
const imgScientist = imgScientistFile.src;
const imgSyrup = imgSyrupFile.src;

const FALLBACK_IMAGES = [imgLab, imgCapsules, imgVials, imgScientist, imgSyrup];

const DEFAULT_SLIDES: CarouselSlideInput[] = [
  {
    id: 'lab-research',
    image: imgLab,
    titleEn: 'Evidence-Based Recovery & Diagnostic Standards',
    titleBn: 'উন্নত বৈজ্ঞানিক গবেষণা ও আধুনিক রোগ নির্ণয়',
    subtitleEn: 'High-precision care and verified clinical support',
    subtitleBn: 'নির্ভুল মানদণ্ড এবং বিজ্ঞানভিত্তিক স্বাস্থ্যসেবা',
    badgeEn: 'Clinical Science',
    badgeBn: 'ক্লিনিক্যাল সায়েন্স',
    statEn: '100%',
    statBn: '১০০%',
    statLabelEn: 'Confidential',
    statLabelBn: 'সম্পূর্ণ গোপনীয়',
  },
];

export const HeroPharmaCarousel: React.FC<{ slides?: CarouselSlideInput[]; isLoading?: boolean }> = ({
  slides,
  isLoading = false,
}) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';

  const enabledSlides = Array.isArray(slides)
    ? slides.filter((s) => s && s.enabled !== false)
    : [];
  const activeSlides = enabledSlides.length > 0 ? enabledSlides : DEFAULT_SLIDES;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef<any>(null);
  // Images that finished loading (or fell back). Only the visible slide and the one after it are
  // requested, so the first image never competes with the rest of the carousel for bandwidth.
  const [readyKeys, setReadyKeys] = useState<Set<string>>(new Set());
  const [requestedKeys, setRequestedKeys] = useState<Set<string>>(new Set());

  const slideKey = (idx: number) => {
    const slide = activeSlides[idx];
    return `${slide?.id || idx}|${slide?.imageUrl || slide?.image || ''}`;
  };
  const currentKey = slideKey(currentIndex);
  const nextKey = slideKey((currentIndex + 1) % activeSlides.length);
  const isCurrentReady = readyKeys.has(currentKey);
  const isNextReady = readyKeys.has(nextKey);

  useEffect(() => {
    if (isLoading) return;
    setRequestedKeys((prev) => {
      const wanted = isCurrentReady ? [currentKey, nextKey] : [currentKey];
      return wanted.every((k) => prev.has(k)) ? prev : new Set([...prev, ...wanted]);
    });
  }, [isLoading, currentKey, nextKey, isCurrentReady]);

  const markReady = (key: string) =>
    setReadyKeys((prev) => (prev.has(key) ? prev : new Set(prev).add(key)));

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % activeSlides.length);
  }, [activeSlides.length]);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + activeSlides.length) % activeSlides.length);
  }, [activeSlides.length]);

  useEffect(() => {
    if (currentIndex >= activeSlides.length) {
      setCurrentIndex(0);
    }
  }, [activeSlides.length, currentIndex]);

  useEffect(() => {
    // Auto-advance waits for the next image, so the slideshow never moves to an empty slide.
    if (isPaused || activeSlides.length <= 1 || !isNextReady) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(nextSlide, 4500);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPaused, nextSlide, activeSlides.length, isNextReady]);

  const current = activeSlides[currentIndex] || activeSlides[0];

  // Wait for the CMS before picking an image, otherwise visitors download a default photo that is
  // replaced a moment later.
  if (isLoading) {
    return (
      <div
        className="relative w-full rounded-3xl overflow-hidden shadow-2xl shadow-blue-900/10 border border-blue-100/80 dark:border-blue-900/40"
        aria-hidden="true"
      >
        <div className="aspect-[4/4.2] sm:aspect-16/10 lg:aspect-4/3 min-h-[280px] sm:min-h-[320px] w-full bg-slate-200 dark:bg-slate-800 animate-pulse" />
      </div>
    );
  }

  return (
    <div
      className="relative w-full rounded-3xl overflow-hidden shadow-2xl shadow-blue-900/10 border border-blue-100/80 dark:border-blue-900/40 bg-white dark:bg-slate-900 select-none group"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      role="region"
      aria-roledescription="carousel"
      aria-label="Pathway Care Highlights"
    >
      <div className="relative aspect-[4/4.2] sm:aspect-16/10 lg:aspect-4/3 min-h-[280px] sm:min-h-[320px] w-full overflow-hidden bg-slate-950">
        {activeSlides.map((slide, idx) => {
          const isActive = idx === currentIndex;
          const rawImg = slide.imageUrl || slide.image;
          const key = slideKey(idx);
          const imgSrc = rawImg ? resolveMediaUrl(rawImg) : FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length];
          return (
            <div
              key={slide.id || idx}
              className={`absolute inset-0 transition-opacity duration-700 ${
                isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
              aria-hidden={!isActive}
            >
              {!readyKeys.has(key) && <div className="absolute inset-0 bg-slate-800 animate-pulse" />}
              {requestedKeys.has(key) && (
                <img
                  src={imgSrc}
                  alt={isBn ? slide.altTextBn || slide.titleBn : slide.altTextEn || slide.titleEn}
                  fetchPriority={isActive ? 'high' : 'low'}
                  decoding="async"
                  onLoad={() => markReady(key)}
                  onError={(e) => {
                    const fallback = FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length];
                    if (e.currentTarget.dataset.fallback) {
                      markReady(key);
                      return;
                    }
                    e.currentTarget.dataset.fallback = 'true';
                    e.currentTarget.src = fallback;
                  }}
                  className={`relative w-full h-full object-cover transition-opacity duration-300 ${
                    readyKeys.has(key) ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-slate-900/10 pointer-events-none" />
            </div>
          );
        })}

        <div className="hero-parallax-near absolute top-3 left-3 sm:top-4 sm:left-4 z-20 flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-blue-200/80 shadow-lg text-[11px] sm:text-xs font-semibold text-blue-900 dark:text-blue-200 max-w-[calc(100%-1.5rem)] sm:max-w-[60%]">
          <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          <span className="truncate">{isBn ? current.badgeBn : current.badgeEn}</span>
        </div>

        <div className="hero-parallax-near absolute top-4 right-4 z-20 hidden sm:flex items-center gap-2.5 px-3.5 py-1.5 rounded-2xl bg-blue-700/90 text-white backdrop-blur-md shadow-lg border border-blue-400/30">
          <Award className="w-4 h-4 text-cyan-300" />
          <div className="text-left">
            <div className="text-xs font-black leading-tight">{isBn ? current.statBn : current.statEn}</div>
            <div className="text-[10px] text-blue-100 leading-tight">{isBn ? current.statLabelBn : current.statLabelEn}</div>
          </div>
        </div>

        <div className="absolute bottom-12 sm:bottom-14 inset-x-0 px-4 sm:px-6 z-20 pointer-events-none text-left">
          <div className="max-w-xl space-y-1 sm:space-y-1.5">
            <h3 className="text-base sm:text-xl md:text-2xl font-extrabold text-white tracking-tight leading-snug">
              {isBn ? current.titleBn : current.titleEn}
            </h3>
            <p className="text-xs sm:text-sm text-slate-200 line-clamp-2 leading-relaxed">
              {isBn ? current.subtitleBn : current.subtitleEn}
            </p>
          </div>
        </div>

        {activeSlides.length > 1 && (
          <>
            <button
              onClick={prevSlide}
              aria-label="Previous slide"
              className="absolute left-2 sm:left-3 top-[38%] sm:top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/80 hover:bg-white text-blue-900 shadow-lg flex items-center justify-center transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <button
              onClick={nextSlide}
              aria-label="Next slide"
              className="absolute right-2 sm:right-3 top-[38%] sm:top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/80 hover:bg-white text-blue-900 shadow-lg flex items-center justify-center transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </>
        )}

        <div className="absolute bottom-3 inset-x-0 z-20 px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-1.5 bg-slate-950/40 backdrop-blur-md px-3 py-1.5 rounded-full">
            {activeSlides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`transition-all rounded-full cursor-pointer ${
                  idx === currentIndex ? 'w-6 h-2 bg-blue-500' : 'w-2 h-2 bg-white/50'
                }`}
              />
            ))}
          </div>

          <button
            onClick={() => setIsPaused(!isPaused)}
            aria-label={isPaused ? 'Resume slideshow' : 'Pause slideshow'}
            className="w-7 h-7 rounded-full bg-slate-950/50 text-white flex items-center justify-center cursor-pointer"
          >
            {isPaused ? <Play className="w-3 h-3 fill-white" /> : <Pause className="w-3 h-3 fill-white" />}
          </button>
        </div>
      </div>
    </div>
  );
};
