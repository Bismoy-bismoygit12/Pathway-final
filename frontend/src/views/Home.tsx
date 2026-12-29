'use client';

import React, { useState, useEffect } from 'react';
import { Link } from '@/lib/router';
import {
  ShieldCheck,
  Sparkles,
  LifeBuoy,
  ArrowRight,
  Lock,
  Stethoscope,
  FlaskConical,
  Globe2,
  HeartHandshake,
  Quote
} from '@/lib/icons';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useCms } from '../context/CmsContext';
import { fetchDoctorsFromBackend } from '../services/doctors';
import { resolveMediaUrl } from '../services/api';
import { Doctor } from '../types';
import { GetHelpModal } from '../components/common/GetHelpModal';
import { LogoMark } from '../components/common/Logo';
import { HeroBackground } from '../components/home/HeroBackground';
import { HeroPharmaCarousel } from '../components/home/HeroPharmaCarousel';
import { useHeroPointer } from '../components/home/useHeroPointer';

// Splits a headline into words that fade up one after another.
const AnimatedWords: React.FC<{ text: string; startIndex?: number }> = ({ text, startIndex = 0 }) => (
  <>
    {String(text)
      .split(/(\s+)/)
      .map((part, i) =>
        /^\s+$/.test(part) ? (
          part
        ) : (
          <span key={i} className="hero-word" style={{ animationDelay: `${(startIndex + i / 2) * 90}ms` }}>
            {part}
          </span>
        )
      )}
  </>
);

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  ShieldCheck,
  FlaskConical,
  Globe2,
  HeartHandshake,
  Stethoscope,
  Sparkles,
};

export const Home: React.FC = () => {
  const { language, t } = useLanguage();
  const { isAuthenticated, currentUser } = useAuth();
  const { sections, isLoading: isCmsLoading } = useCms();
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [featuredDoctors, setFeaturedDoctors] = useState<Doctor[]>([]);
  const heroRef = useHeroPointer<HTMLElement>();

  const isBn = language === 'bn';
  const hp = sections.homepage || {};
  const articles = Array.isArray(sections.articles) ? sections.articles.slice(0, 3) : [];

  useEffect(() => {
    fetchDoctorsFromBackend().then((docs) => setFeaturedDoctors(docs.slice(0, 3)));
  }, []);

  const dashboardHref =
    currentUser?.role === 'admin'
      ? '/admin/dashboard'
      : currentUser?.role === 'doctor'
      ? '/dashboard/doctor'
      : '/dashboard/patient';

  const sectionOrder: { key: string; enabled: boolean }[] = Array.isArray(hp.sectionOrder)
    ? hp.sectionOrder
    : [
        { key: 'hero', enabled: true },
        { key: 'pillars', enabled: true },
        { key: 'metrics', enabled: true },
        { key: 'howItWorks', enabled: true },
        { key: 'doctors', enabled: true },
        { key: 'testimonials', enabled: true },
        { key: 'library', enabled: true },
        { key: 'bottomCta', enabled: true },
      ];

  const pillars = Array.isArray(hp.featurePillars) ? hp.featurePillars : [];
  const metrics = Array.isArray(hp.metricsBanner) ? hp.metricsBanner : [];
  const steps = Array.isArray(hp.howItWorksSteps) ? hp.howItWorksSteps : [];
  const testimonials = Array.isArray(hp.testimonials)
    ? hp.testimonials.filter((item: any) => item.enabled !== false)
    : [];
  const trustHighlights = Array.isArray(hp.trustHighlights) ? hp.trustHighlights : [];

  const sectionHead = (overline: string, heading: string, action?: React.ReactNode) => (
    <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 mb-8 sm:mb-10">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
          <span aria-hidden="true" className="h-px w-6 bg-gradient-to-r from-amber-400 to-orange-500" />
          {overline}
        </span>
        <h2 className="text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white">{heading}</h2>
      </div>
      {action}
    </div>
  );

  const moreLink = (to: string, label: string) => (
    <Link
      to={to}
      className="group inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.04] px-4 py-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-orange-400/60 hover:text-blue-600 dark:hover:text-blue-300 transition"
    >
      <span>{label}</span>
      <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
    </Link>
  );

  const renderBlock = (key: string) => {
    switch (key) {
      case 'hero':
        return (
          <section
            key="hero"
            ref={heroRef}
            className="hero-section no-reveal relative overflow-hidden rounded-[2rem] border border-slate-200/70 dark:border-white/[0.07] bg-gradient-to-b from-white via-orange-50/40 to-white dark:from-white/[0.045] dark:via-white/[0.015] dark:to-transparent pt-8 sm:pt-14 pb-10 sm:pb-16"
          >
            <div aria-hidden="true" className="hero-cursor-glow pointer-events-none absolute inset-0" />
            {/* The logo's own path, climbing toward the sun */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1200 600"
              preserveAspectRatio="xMidYMid slice"
              className="hero-trail pointer-events-none absolute inset-0 h-full w-full"
              fill="none"
            >
              <defs>
                <linearGradient id="hero-trail-stroke" x1="0" y1="1" x2="1" y2="0">
                  <stop offset="0" stopColor="#f97316" stopOpacity="0" />
                  <stop offset="0.45" stopColor="#f97316" stopOpacity="0.55" />
                  <stop offset="1" stopColor="#fbbf24" stopOpacity="0.9" />
                </linearGradient>
                <radialGradient id="hero-trail-sun">
                  <stop offset="0" stopColor="#fbbf24" stopOpacity="0.55" />
                  <stop offset="0.4" stopColor="#f97316" stopOpacity="0.22" />
                  <stop offset="1" stopColor="#f97316" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="1080" cy="70" r="260" fill="url(#hero-trail-sun)" />
              <path
                className="hero-trail-path"
                pathLength={1}
                d="M-40 585 C 240 560, 520 610, 600 470 S 560 230, 760 110 S 980 110, 1080 70"
                stroke="url(#hero-trail-stroke)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
            <div className="hero-parallax-far pointer-events-none absolute inset-0">
              <HeroBackground />
            </div>
            <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                <div className="lg:col-span-6 space-y-6 text-left">
                  <div className="hero-tag inline-flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full bg-white/80 dark:bg-white/[0.06] text-slate-700 dark:text-orange-100 text-xs font-semibold border border-orange-200 dark:border-orange-400/25 backdrop-blur">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-600 text-white">
                      <Sparkles className="w-3 h-3" weight="fill" />
                    </span>
                    <span>
                      {isBn
                        ? hp.heroTagBn || 'সহমর্মিতা ও ভরসার নতুন ঠিকানা'
                        : hp.heroTagEn || 'Better Support. Brighter Lives.'}
                    </span>
                  </div>

                  <h1 className="text-[2.5rem] sm:text-6xl xl:text-7xl font-bold text-slate-900 dark:text-white leading-[1.04]">
                    <AnimatedWords
                      text={isBn ? hp.heroHeadingLine1Bn || 'শান্ত পদক্ষেপে সুস্থতা।' : hp.heroHeadingLine1En || 'Better Support.'}
                    />
                    <br />
                    <span className="text-sunrise">
                      <AnimatedWords
                        startIndex={3}
                        text={isBn ? hp.heroHeadingHighlightBn || 'উজ্জ্বল আগামী।' : hp.heroHeadingHighlightEn || 'Brighter Lives.'}
                      />
                    </span>
                  </h1>

                  <p className="hero-fade text-slate-600 dark:text-slate-300 text-base lg:text-lg leading-relaxed max-w-xl">
                    {isBn
                      ? hp.heroDescriptionBn || 'মানসিক অস্থিরতা ও আসক্তি কাটিয়ে ওঠার প্রতিটি পদক্ষেপে আমরা আপনার পাশে আছি।'
                      : hp.heroDescriptionEn || 'Pathway provides compassionate recovery support, daily evidence-based habits, and verified psychiatric consultations across Bangladesh.'}
                  </p>

                  <div className="hero-fade hero-fade-late flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                    <Link
                      to={isAuthenticated ? dashboardHref : hp.primaryCtaLink || '/register'}
                      className="hero-cta-primary group px-7 py-4 rounded-2xl bg-blue-700 text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2.5"
                    >
                      <span>
                        {isAuthenticated
                          ? 'Go to Dashboard'
                          : isBn
                          ? hp.primaryCtaTextBn || 'শুরু করুন'
                          : hp.primaryCtaTextEn || 'Get Started'}
                      </span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1.5" />
                    </Link>

                    <button
                      onClick={() => setIsHelpOpen(true)}
                      className="hero-cta-help px-7 py-4 rounded-2xl border border-slate-300 dark:border-white/15 bg-white/70 dark:bg-white/[0.04] text-slate-900 dark:text-white hover:border-orange-400 dark:hover:border-orange-400/70 font-semibold text-sm sm:text-base transition flex items-center justify-center gap-2.5 cursor-pointer backdrop-blur"
                    >
                      <LifeBuoy className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      <span>{isBn ? hp.secondaryCtaTextBn || t('app.getHelpNow') : hp.secondaryCtaTextEn || t('app.getHelpNow')}</span>
                    </button>
                  </div>

                  {trustHighlights.length > 0 && (
                    <div className="pt-5 flex flex-wrap items-center gap-2">
                      {trustHighlights.map((item: any, idx: number) => (
                        <div
                          key={item.id || idx}
                          className="hero-trust flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
                          style={{ animationDelay: `${900 + idx * 140}ms` }}
                        >
                          {idx === 0 ? (
                            <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          ) : idx === 1 ? (
                            <Stethoscope className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          ) : (
                            <Lock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          )}
                          <span>{isBn ? item.textBn : item.textEn}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-6 w-full hero-tilt-wrap">
                  <div className="hero-tilt">
                    <HeroPharmaCarousel slides={hp.carouselSlides} isLoading={isCmsLoading} />
                    <div aria-hidden="true" className="hero-tilt-shine pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>
          </section>
        );

      case 'pillars':
        if (pillars.length === 0) return null;
        return (
          <section key="pillars" className="max-w-7xl mx-auto px-1 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {pillars.map((p: any) => {
                const Icon = ICON_MAP[p.icon] || ShieldCheck;
                return (
                  <div key={p.id} className="lux-card lux-card-hover p-6">
                    <div className="icon-tile w-12 h-12 mb-5">
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1.5">
                      {isBn ? p.titleBn : p.titleEn}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {isBn ? p.descriptionBn : p.descriptionEn}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        );

      case 'metrics':
        if (metrics.length === 0) return null;
        return (
          <section key="metrics" className="max-w-7xl mx-auto px-1 sm:px-6 lg:px-8">
            <div className="metrics-band relative overflow-hidden rounded-[2rem] px-6 py-9 sm:px-10 sm:py-12">
              <div className="relative grid grid-cols-2 md:grid-cols-4 gap-y-8 gap-x-4 text-center md:divide-x divide-white/15">
                {metrics.map((m: any) => (
                  <div key={m.id} className="px-2">
                    <div className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white mb-1.5">
                      {isBn ? m.valueBn : m.valueEn}
                    </div>
                    <div className="text-xs sm:text-sm font-medium text-orange-50/90">
                      {isBn ? m.labelBn : m.labelEn}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case 'howItWorks':
        if (steps.length === 0) return null;
        return (
          <section key="howItWorks" className="max-w-7xl mx-auto px-1 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10 sm:mb-12 space-y-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
                <span aria-hidden="true" className="h-px w-6 bg-gradient-to-r from-amber-400 to-orange-500" />
                {isBn ? hp.howItWorksOverlineBn || 'সহজ চার ধাপ' : hp.howItWorksOverlineEn || 'How It Works'}
              </span>
              <h2 className="text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white">
                {isBn ? hp.howItWorksHeadingBn || 'সুস্থতার পথে সহজ পদক্ষেপ' : hp.howItWorksHeadingEn || 'Four Gentle Steps Forward'}
              </h2>
              <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
                {isBn ? hp.howItWorksSubtitleBn : hp.howItWorksSubtitleEn}
              </p>
            </div>

            {/* The steps sit on one path, like the logo */}
            <ol className="steps-path relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8">
              {steps.map((st: any, idx: number) => (
                <li key={st.id || idx} className="relative pl-16 lg:pl-0 lg:pt-16">
                  <div className="step-node absolute left-0 top-0 flex h-11 w-11 items-center justify-center rounded-full font-display text-base font-bold text-white">
                    {st.stepNumber || idx + 1}
                  </div>
                  <h3 className="font-semibold text-lg text-slate-900 dark:text-white mb-1.5">
                    {isBn ? st.titleBn : st.titleEn}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {isBn ? st.descriptionBn : st.descriptionEn}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        );

      case 'doctors':
        return (
          <section key="doctors" className="max-w-7xl mx-auto px-1 sm:px-6 lg:px-8">
            {sectionHead(
              isBn ? hp.featuredDoctorsOverlineBn || 'বিশেষজ্ঞ চিকিৎসক' : hp.featuredDoctorsOverlineEn || 'Verified Care',
              isBn ? hp.featuredDoctorsHeadingBn || 'বিশেষজ্ঞ সাইকিয়াট্রিস্টবৃন্দ' : hp.featuredDoctorsHeadingEn || 'Meet Our Verified Psychiatrists',
              moreLink('/doctors', isBn ? 'সকল ডাক্তার দেখুন' : 'View all psychiatrists')
            )}

            {featuredDoctors.length === 0 ? (
              <div className="lux-card p-8 text-center text-sm text-slate-500">
                {isBn ? 'অনুমোদিত সাইকিয়াট্রিস্টদের তালিকা শীঘ্রই এখানে দেখা যাবে।' : 'Approved psychiatrists will appear here soon.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
                {featuredDoctors.map((doc) => (
                  <Link key={doc.id} to={`/doctors/${doc.id}`} className="lux-card lux-card-hover group p-5 flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="flex items-center gap-4">
                        <div className="relative shrink-0">
                          <img
                            src={resolveMediaUrl(doc.photo)}
                            alt={doc.name}
                            className="w-16 h-16 rounded-2xl object-cover bg-slate-100 ring-1 ring-black/5 dark:ring-white/10"
                          />
                          <span className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-white dark:ring-[#141110]">
                            <ShieldCheck className="w-3.5 h-3.5" weight="fill" />
                          </span>
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-base sm:text-lg text-slate-900 dark:text-white truncate">
                            {doc.name}
                          </h3>
                          <p className="text-xs text-slate-500 truncate">{doc.qualifications}</p>
                          <span className="text-xs text-blue-700 dark:text-blue-400 font-semibold">
                            {doc.experienceYears} {isBn ? 'বছরের অভিজ্ঞতা' : 'years experience'}
                          </span>
                        </div>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">{doc.about}</p>
                    </div>

                    <div className="pt-4 border-t border-slate-200/70 dark:border-white/[0.07] mt-5 flex items-center justify-between">
                      <div>
                        <span className="text-[11px] text-slate-400 block">{isBn ? 'পরামর্শ ফি' : 'Consultation Fee'}</span>
                        <span className="font-display font-bold text-lg text-slate-900 dark:text-white">৳{doc.feeBDT}</span>
                      </div>

                      <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold transition group-hover:bg-blue-600 dark:group-hover:bg-blue-500 dark:group-hover:text-white">
                        {t('doctors.viewProfile')}
                        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        );

      case 'testimonials':
        if (testimonials.length === 0) return null;
        return (
          <section key="testimonials" className="max-w-7xl mx-auto px-1 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
              {testimonials.map((item: any) => (
                <figure key={item.id} className="lux-card p-6 sm:p-8 space-y-4">
                  <Quote className="w-8 h-8 text-blue-500" weight="fill" />
                  <blockquote className="font-display text-lg sm:text-xl text-slate-800 dark:text-slate-100 leading-snug">
                    {isBn ? item.quoteBn : item.quoteEn}
                  </blockquote>
                  <figcaption className="pt-1 text-sm">
                    <span className="font-semibold text-slate-900 dark:text-white">{item.authorAlias}</span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">{isBn ? item.roleOrContextBn : item.roleOrContextEn}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        );

      case 'library':
        if (articles.length === 0) return null;
        return (
          <section key="library" className="max-w-7xl mx-auto px-1 sm:px-6 lg:px-8">
            {sectionHead(
              isBn ? hp.featuredLibraryOverlineBn || 'জ্ঞানের আলো' : hp.featuredLibraryOverlineEn || 'Educational Library',
              isBn ? hp.featuredLibraryHeadingBn || 'সহজ ভাষায় মন ও সুস্থতার পাঠ' : hp.featuredLibraryHeadingEn || 'Articles & Soothing Guides',
              moreLink('/library', isBn ? 'সব আর্টিকেল পড়ুন' : 'Browse full library')
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
              {articles.map((art: any) => (
                <Link key={art.id} to={`/library/${art.id}`} className="lux-card lux-card-hover p-6 flex flex-col justify-between group">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="px-2.5 py-1 rounded-full bg-orange-100 dark:bg-orange-500/15 text-orange-800 dark:text-orange-200 font-medium">
                        {isBn ? art.categoryBn : art.category}
                      </span>
                      <span>{isBn ? art.readTimeBn : art.readTimeEn}</span>
                    </div>
                    <h3 className="font-semibold text-lg text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-300 transition">
                      {isBn ? art.titleBn : art.titleEn}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
                      {isBn ? art.summaryBn : art.summaryEn}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-200/70 dark:border-white/[0.07] flex items-center justify-between text-sm text-blue-700 dark:text-blue-400 font-semibold">
                    <span>{isBn ? 'পড়ুন' : 'Read guide'}</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );

      case 'bottomCta':
        return (
          <section key="bottomCta" className="max-w-7xl mx-auto px-1 sm:px-6 lg:px-8">
            <div className="cta-sunrise relative overflow-hidden rounded-[2rem] px-6 py-14 sm:px-12 sm:py-20 text-center text-white">
              <div className="relative space-y-5">
                <LogoMark className="w-12 h-12 mx-auto text-white" />
                <h2 className="text-3xl sm:text-5xl font-bold max-w-2xl mx-auto">
                  {isBn ? hp.bottomCtaHeadingBn || 'আজই শুরু হোক আপনার নতুন সকাল' : hp.bottomCtaHeadingEn || 'Take Your First Gentle Step Today'}
                </h2>
                <p className="text-orange-50/85 text-sm sm:text-base max-w-lg mx-auto leading-relaxed">
                  {isBn ? hp.bottomCtaDescriptionBn : hp.bottomCtaDescriptionEn}
                </p>
                <div className="pt-3">
                  <Link
                    to={isAuthenticated ? dashboardHref : hp.bottomCtaButtonLink || '/register'}
                    className="group inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-white text-slate-900 hover:bg-orange-50 font-semibold text-sm sm:text-base shadow-xl shadow-black/30 transition"
                  >
                    <span>
                      {isAuthenticated
                        ? 'Open Dashboard'
                        : isBn
                        ? hp.bottomCtaButtonTextBn || t('nav.signup')
                        : hp.bottomCtaButtonTextEn || t('nav.signup')}
                    </span>
                    <ArrowRight className="w-4 h-4 text-blue-700 transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-16 sm:space-y-24 pb-16">
      {sectionOrder.filter((s) => s.enabled !== false).map((s) => renderBlock(s.key))}
      <GetHelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
    </div>
  );
};
