import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Sparkles,
  LifeBuoy,
  ArrowRight,
  Lock,
  ChevronRight,
  Stethoscope,
  Smile,
  FlaskConical,
  Globe2,
  HeartHandshake,
  Quote
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useCms } from '../context/CmsContext';
import { fetchDoctorsFromBackend } from '../services/doctors';
import { resolveMediaUrl } from '../services/api';
import { Doctor } from '../types';
import { GetHelpModal } from '../components/common/GetHelpModal';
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

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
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

  const renderBlock = (key: string) => {
    switch (key) {
      case 'hero':
        return (
          <section
            key="hero"
            ref={heroRef}
            className="hero-section relative overflow-hidden pt-6 sm:pt-10 pb-8 sm:pb-16 bg-gradient-to-b from-blue-50/60 via-slate-50/50 to-white dark:from-slate-900/60 dark:via-slate-900/40 dark:to-slate-950 rounded-3xl"
          >
            <div aria-hidden="true" className="hero-cursor-glow pointer-events-none absolute inset-0" />
            <div className="hero-parallax-far pointer-events-none absolute inset-0">
              <HeroBackground />
            </div>
            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <div className="lg:col-span-6 space-y-6 text-left">
                  <div className="hero-tag inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-100/80 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 text-xs font-semibold border border-blue-200/80 dark:border-blue-800">
                    <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                    <span>
                      {isBn
                        ? hp.heroTagBn || 'সহমর্মিতা ও ভরসার নতুন ঠিকানা'
                        : hp.heroTagEn || 'Better Support. Brighter Lives.'}
                    </span>
                  </div>

                  <h1 className="text-3xl sm:text-5xl xl:text-6xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-[1.15]">
                    <AnimatedWords
                      text={isBn ? hp.heroHeadingLine1Bn || 'শান্ত পদক্ষেপে সুস্থতা।' : hp.heroHeadingLine1En || 'Better Support.'}
                    />
                    <br />
                    <span className="text-blue-600 dark:text-blue-400">
                      <AnimatedWords
                        startIndex={3}
                        text={isBn ? hp.heroHeadingHighlightBn || 'উজ্জ্বল আগামী।' : hp.heroHeadingHighlightEn || 'Brighter Lives.'}
                      />
                    </span>
                  </h1>

                  <p className="hero-fade text-slate-600 dark:text-slate-300 text-sm sm:text-base lg:text-lg leading-relaxed max-w-xl">
                    {isBn
                      ? hp.heroDescriptionBn || 'মানসিক অস্থিরতা ও আসক্তি কাটিয়ে ওঠার প্রতিটি পদক্ষেপে আমরা আপনার পাশে আছি।'
                      : hp.heroDescriptionEn || 'Pathway provides compassionate recovery support, daily evidence-based habits, and verified psychiatric consultations across Bangladesh.'}
                  </p>

                  <div className="hero-fade hero-fade-late flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                    <Link
                      to={isAuthenticated ? dashboardHref : hp.primaryCtaLink || '/register'}
                      className="hero-cta-primary group px-6 py-3.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm sm:text-base shadow-lg shadow-blue-700/25 transition flex items-center justify-center gap-2"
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
                      className="hero-cta-help px-6 py-3.5 rounded-xl border border-blue-600 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/50 font-semibold text-sm sm:text-base transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <LifeBuoy className="w-4 h-4 text-blue-600" />
                      <span>{isBn ? hp.secondaryCtaTextBn || t('app.getHelpNow') : hp.secondaryCtaTextEn || t('app.getHelpNow')}</span>
                    </button>
                  </div>

                  {trustHighlights.length > 0 && (
                    <div className="pt-4 flex flex-wrap items-center gap-y-2 gap-x-5 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200/80 dark:border-slate-800">
                      {trustHighlights.map((item: any, idx: number) => (
                        <div key={item.id || idx} className="hero-trust flex items-center gap-1.5 font-medium" style={{ animationDelay: `${900 + idx * 140}ms` }}>
                          {idx === 0 ? (
                            <ShieldCheck className="w-4 h-4 text-blue-600" />
                          ) : idx === 1 ? (
                            <Stethoscope className="w-4 h-4 text-blue-600" />
                          ) : (
                            <Lock className="w-4 h-4 text-blue-600" />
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
          <section key="pillars" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {pillars.map((p: any) => {
                const Icon = ICON_MAP[p.icon] || ShieldCheck;
                return (
                  <div
                    key={p.id}
                    className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs transition hover:-translate-y-1"
                  >
                    <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4">
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">
                      {isBn ? p.titleBn : p.titleEn}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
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
          <section key="metrics" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-800 text-white p-8 sm:p-10 shadow-xl">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 text-center md:divide-x divide-blue-500/30">
                {metrics.map((m: any) => (
                  <div key={m.id} className="px-2">
                    <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-1">
                      {isBn ? m.valueBn : m.valueEn}
                    </div>
                    <div className="text-xs sm:text-sm font-medium text-blue-100">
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
          <section key="howItWorks" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                {isBn ? hp.howItWorksOverlineBn || 'সহজ চার ধাপ' : hp.howItWorksOverlineEn || 'How It Works'}
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                {isBn ? hp.howItWorksHeadingBn || 'সুস্থতার পথে সহজ পদক্ষেপ' : hp.howItWorksHeadingEn || 'Four Gentle Steps Forward'}
              </h2>
              <p className="text-slate-600 dark:text-slate-400 text-sm">
                {isBn ? hp.howItWorksSubtitleBn : hp.howItWorksSubtitleEn}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {steps.map((st: any, idx: number) => (
                <div
                  key={st.id || idx}
                  className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-bold flex items-center justify-center">
                    {st.stepNumber || idx + 1}
                  </div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    {isBn ? st.titleBn : st.titleEn}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {isBn ? st.descriptionBn : st.descriptionEn}
                  </p>
                </div>
              ))}
            </div>
          </section>
        );

      case 'doctors':
        return (
          <section key="doctors" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  {isBn ? hp.featuredDoctorsOverlineBn || 'বিশেষজ্ঞ চিকিৎসক' : hp.featuredDoctorsOverlineEn || 'Verified Care'}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  {isBn ? hp.featuredDoctorsHeadingBn || 'বিশেষজ্ঞ সাইকিয়াট্রিস্টবৃন্দ' : hp.featuredDoctorsHeadingEn || 'Meet Our Verified Psychiatrists'}
                </h2>
              </div>

              <Link
                to="/doctors"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline"
              >
                <span>{isBn ? 'সকল ডাক্তার দেখুন' : 'View all psychiatrists'}</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            {featuredDoctors.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">
                Approved psychiatrists will appear here once connected to the backend database.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {featuredDoctors.map((doc) => (
                  <div
                    key={doc.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between hover:border-blue-300 transition"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center gap-3.5">
                        <img
                          src={resolveMediaUrl(doc.photo)}
                          alt={doc.name}
                          className="w-14 h-14 rounded-2xl object-cover bg-slate-100 border border-slate-200"
                        />
                        <div>
                          <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                            {doc.name}
                          </h3>
                          <p className="text-xs text-slate-500">{doc.qualifications}</p>
                          <span className="text-[11px] text-blue-700 dark:text-blue-400 font-semibold">
                            {doc.experienceYears} {isBn ? 'বছরের অভিজ্ঞতা' : 'years experience'}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{doc.about}</p>
                    </div>

                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mt-4 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-slate-400 block">{isBn ? 'পরামর্শ ফি' : 'Consultation Fee'}</span>
                        <span className="font-extrabold text-sm text-slate-900 dark:text-white">৳{doc.feeBDT}</span>
                      </div>

                      <Link
                        to={`/doctors/${doc.id}`}
                        className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition"
                      >
                        {t('doctors.viewProfile')}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        );

      case 'testimonials':
        if (testimonials.length === 0) return null;
        return (
          <section key="testimonials" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {testimonials.map((item: any) => (
                <div
                  key={item.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xs space-y-3"
                >
                  <Quote className="w-6 h-6 text-blue-600 opacity-70" />
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed italic">
                    "{isBn ? item.quoteBn : item.quoteEn}"
                  </p>
                  <div className="pt-2 text-xs">
                    <span className="font-bold text-slate-900 dark:text-white">{item.authorAlias}</span>
                    <span className="text-slate-400"> • {isBn ? item.roleOrContextBn : item.roleOrContextEn}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      case 'library':
        if (articles.length === 0) return null;
        return (
          <section key="library" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  {isBn ? hp.featuredLibraryOverlineBn || 'জ্ঞানের আলো' : hp.featuredLibraryOverlineEn || 'Educational Library'}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  {isBn ? hp.featuredLibraryHeadingBn || 'সহজ ভাষায় মন ও সুস্থতার পাঠ' : hp.featuredLibraryHeadingEn || 'Articles & Soothing Guides'}
                </h2>
              </div>

              <Link
                to="/library"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline"
              >
                <span>{isBn ? 'সব আর্টিকেল পড়ুন' : 'Browse full library'}</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {articles.map((art: any) => (
                <Link
                  key={art.id}
                  to={`/library/${art.id}`}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs hover:border-blue-300 transition flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-700 font-medium">
                        {isBn ? art.categoryBn : art.category}
                      </span>
                      <span>{isBn ? art.readTimeBn : art.readTimeEn}</span>
                    </div>
                    <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-blue-600 transition">
                      {isBn ? art.titleBn : art.titleEn}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
                      {isBn ? art.summaryBn : art.summaryEn}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-blue-700 font-semibold">
                    <span>{isBn ? 'পড়ুন' : 'Read guide'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );

      case 'bottomCta':
        return (
          <section key="bottomCta" className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="bg-gradient-to-tr from-blue-900 via-blue-800 to-indigo-900 text-white rounded-3xl p-8 sm:p-12 shadow-xl space-y-4">
              <Smile className="w-10 h-10 mx-auto text-blue-200" />
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {isBn ? hp.bottomCtaHeadingBn || 'আজই শুরু হোক আপনার নতুন সকাল' : hp.bottomCtaHeadingEn || 'Take Your First Gentle Step Today'}
              </h2>
              <p className="text-blue-100 text-xs sm:text-sm max-w-lg mx-auto leading-relaxed">
                {isBn ? hp.bottomCtaDescriptionBn : hp.bottomCtaDescriptionEn}
              </p>
              <div className="pt-2">
                <Link
                  to={isAuthenticated ? dashboardHref : hp.bottomCtaButtonLink || '/register'}
                  className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-white text-blue-900 hover:bg-blue-50 font-bold text-sm shadow-md transition"
                >
                  <span>
                    {isAuthenticated
                      ? 'Open Dashboard'
                      : isBn
                      ? hp.bottomCtaButtonTextBn || t('nav.signup')
                      : hp.bottomCtaButtonTextEn || t('nav.signup')}
                  </span>
                  <ArrowRight className="w-4 h-4 text-blue-700" />
                </Link>
              </div>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-16 sm:space-y-20 pb-16">
      {sectionOrder.filter((s) => s.enabled !== false).map((s) => renderBlock(s.key))}
      <GetHelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
    </div>
  );
};
