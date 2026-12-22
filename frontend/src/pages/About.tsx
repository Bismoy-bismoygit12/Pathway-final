import React, { useEffect, useState } from 'react';
import { Heart, ShieldCheck, Stethoscope, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useCms } from '../context/CmsContext';
import { resolveMediaUrl } from '../services/api';
import defaultHero from '../assets/images/about_hero_kind_conversation.webp';

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  ShieldCheck,
  Stethoscope,
  Heart,
  Sparkles,
};

export const About: React.FC = () => {
  const { language } = useLanguage();
  const { sections, isLoading } = useCms();
  const isBn = language === 'bn';

  const ab = sections.about || {};
  const cards = Array.isArray(ab.cards) ? ab.cards.filter((c: any) => c && c.enabled !== false) : [];
  const [imgSrc, setImgSrc] = useState<string>(defaultHero);

  useEffect(() => {
    setImgSrc(ab.heroImageUrl ? resolveMediaUrl(ab.heroImageUrl) : defaultHero);
  }, [ab.heroImageUrl]);

  if (isLoading && !sections.about) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-xs text-stone-500">
        {isBn ? 'লোড হচ্ছে...' : 'Loading page...'}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-semibold">
          <Heart className="w-3.5 h-3.5 text-rose-500" />
          <span>{isBn ? ab.badgeBn || ab.badgeEn || 'আমাদের দর্শন' : ab.badgeEn || ab.badgeBn || 'Our Mission'}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 dark:text-stone-100">
          {isBn
            ? ab.pageTitleBn || ab.pageTitleEn || 'লজ্জা নয়, সহমর্মিতাই সুস্থতার শুরু'
            : ab.pageTitleEn || ab.pageTitleBn || 'Healing Begins with Kind Understanding'}
        </h1>
        <p className="text-stone-600 dark:text-stone-300 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
          {isBn
            ? ab.pageDescriptionBn || ab.pageDescriptionEn || 'পাথওয়ে একটি নিরাপদ ও আধুনিক প্ল্যাটফর্ম।'
            : ab.pageDescriptionEn || ab.pageDescriptionBn || 'Pathway was created to remove shame, fear, and secrecy from recovery.'}
        </p>
      </div>

      <div className="rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
        <img
          src={imgSrc}
          alt={
            imgSrc === defaultHero
              ? isBn
                ? 'সূর্যোদয়ের আলোয় নদীর ধারে বেঞ্চে বসে দুজন মানুষ আন্তরিকভাবে কথা বলছেন'
                : 'Two people sharing a kind conversation on a riverside bench in warm morning light'
              : isBn
                ? ab.pageTitleBn || ab.pageTitleEn || 'Pathway'
                : ab.pageTitleEn || ab.pageTitleBn || 'Pathway'
          }
          onError={() => {
            if (imgSrc !== defaultHero) {
              setImgSrc(defaultHero);
            }
          }}
          className="w-full h-64 sm:h-96 object-cover object-[50%_30%]"
        />
      </div>

      {(ab.missionTitleEn || ab.missionTitleBn || ab.visionTitleEn || ab.visionTitleBn) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-3xl p-6 space-y-2">
            <h2 className="font-bold text-base text-blue-900 dark:text-blue-200">
              {isBn ? ab.missionTitleBn || ab.missionTitleEn : ab.missionTitleEn || ab.missionTitleBn}
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {isBn ? ab.missionBodyBn || ab.missionBodyEn : ab.missionBodyEn || ab.missionBodyBn}
            </p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-2">
            <h2 className="font-bold text-base text-slate-900 dark:text-white">
              {isBn ? ab.visionTitleBn || ab.visionTitleEn : ab.visionTitleEn || ab.visionTitleBn}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {isBn ? ab.visionBodyBn || ab.visionBodyEn : ab.visionBodyEn || ab.visionBodyBn}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        {cards.map((card: any, idx: number) => {
          const Icon = ICON_MAP[card.icon] || ShieldCheck;
          return (
            <div key={card.id || idx} className="bg-white dark:bg-stone-900 p-6 rounded-3xl border border-stone-200 dark:border-stone-800 space-y-3">
              <Icon className="w-6 h-6 text-blue-600" />
              <h3 className="font-bold text-base text-stone-900 dark:text-stone-100">
                {isBn ? card.titleBn || card.titleEn : card.titleEn || card.titleBn}
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                {isBn ? card.descriptionBn || card.descriptionEn : card.descriptionEn || card.descriptionBn}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
