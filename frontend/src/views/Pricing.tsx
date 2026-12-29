'use client';

import React from 'react';
import { useNavigate } from '@/lib/router';
import { CheckCircle2, ShieldCheck, ArrowUpRight, LifeBuoy } from '@/lib/icons';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

type PlanId = 'free' | 'monthly' | 'annual';

interface PlanCard {
  id: PlanId;
  name: string;
  tagline: string;
  price: string;
  period: string;
  badge?: string;
  listTitle: string;
  features: string[];
  cta: string;
  featured?: boolean;
}

export const Pricing: React.FC = () => {
  const { language, t } = useLanguage();
  const { currentUser, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const isBn = language === 'bn';
  const isPremium = currentUser?.plan === 'premium';

  const premiumFeatures = isBn
    ? [
        'ফ্রি প্ল্যানের সবকিছু',
        'সীমাহীন এআই সঙ্গী, ব্যক্তিগত মেমোরিসহ',
        'ডাক্তারের দেওয়া লক্ষ্য সরাসরি আপনার তালিকায়',
        'সীমাহীন মেডিকেল রিপোর্ট আপলোড',
        'অগ্রগতির পিডিএফ রিপোর্ট ডাউনলোড',
      ]
    : [
        'Everything in Free',
        'Unlimited AI companion messages with private memory',
        'Doctor-prescribed goals direct from consultation',
        'Unlimited medical report uploads & lifestyle summaries',
        'Download printable PDF progress & milestone summaries',
      ];

  const plans: PlanCard[] = [
    {
      id: 'free',
      name: t('common.freePlan'),
      tagline: isBn ? 'প্রতিদিনের সুস্থতার প্রাথমিক সবকিছু' : 'The daily recovery essentials',
      price: isBn ? '৳০' : 'BDT 0',
      period: isBn ? '/ সবসময়' : '/ forever',
      listTitle: isBn ? 'যা যা পাবেন:' : 'What you get:',
      features: isBn
        ? [
            'প্রতিদিনের ২ মিনিটের ছোট লক্ষ্য ও অগ্রগতি',
            'বক্স ব্রিদিং ও ৫-৪-৩-২-১ গ্রাউন্ডিং টুল',
            'বাংলাদেশি সাইকিয়াট্রিস্ট খুঁজুন ও বুক করুন',
            'এআই সঙ্গীর সাথে দিনে ১০টি মেসেজ',
            '২টি পর্যন্ত মেডিকেল রিপোর্ট সংরক্ষণ',
            '২৪/৭ জাতীয় জরুরি হেল্পলাইন, সবসময় খোলা',
          ]
        : [
            'Daily 2-minute micro-goals & progress ring',
            'Box breathing and 5-4-3-2-1 grounding tools',
            'Find and book Bangladeshi psychiatrists',
            '10 daily messages with AI companion',
            'Store up to 2 medical reports',
            '24/7 National Emergency Helplines, never locked',
          ],
      cta: currentUser && !isPremium ? (isBn ? 'আপনার বর্তমান প্ল্যান' : 'Your Current Plan') : isBn ? 'ফ্রি শুরু করুন' : 'Start with Free',
    },
    {
      id: 'monthly',
      name: t('common.premiumPlan'),
      tagline: isBn ? 'মাসে মাসে, যখন খুশি বন্ধ করুন' : 'Month to month, cancel anytime',
      price: isBn ? '৳৫০' : 'BDT 50',
      period: isBn ? '/ মাস' : '/ month',
      badge: isBn ? 'সবচেয়ে জনপ্রিয়' : 'Most Popular',
      listTitle: isBn ? 'যা যা পাবেন:' : 'What you get:',
      features: [...premiumFeatures, isBn ? 'বিকাশ, নগদ বা কার্ডে পেমেন্ট' : 'Pay via bKash, Nagad, or Card'],
      cta: isPremium ? (isBn ? 'বর্তমান সক্রিয় প্ল্যান' : 'Current Active Plan') : isBn ? 'প্রিমিয়াম নিন' : 'Get Pathway Premium',
      featured: true,
    },
    {
      id: 'annual',
      name: isBn ? 'প্রিমিয়াম ১ বছর' : 'Premium 1 Year',
      tagline: isBn ? 'পুরো বছর, সবচেয়ে কম খরচে' : 'A full year at the lowest price',
      price: isBn ? '৳৫০০' : 'BDT 500',
      period: isBn ? '/ বছর' : '/ year',
      badge: isBn ? '১৭% সাশ্রয়' : 'Save 17%',
      listTitle: isBn ? 'যা যা পাবেন:' : 'What you get:',
      features: [...premiumFeatures, isBn ? 'মাসিকের তুলনায় ১০০ টাকা সাশ্রয়' : 'BDT 100 less than paying monthly'],
      cta: isBn ? '১ বছরের প্ল্যান নিন' : 'Get 1 Year',
    },
  ];

  const choosePlan = (id: PlanId | 'quarterly') => {
    if (!isAuthenticated) {
      navigate('/register');
      return;
    }
    if (id === 'free') navigate('/my-day');
    else navigate(`/subscription?cycle=${id}`);
  };

  return (
    <div className="max-w-6xl mx-auto px-1 sm:px-6 lg:px-8 py-8 sm:py-14 space-y-12 sm:space-y-16">
      <div className="text-center space-y-4">
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-stone-900 dark:text-white">
          {isBn ? 'সবার জন্য সাশ্রয়ী পরিকল্পনা' : 'Gentle Recovery Plans for Everyone'}
        </h1>
        <p className="text-stone-600 dark:text-stone-300 text-base sm:text-lg max-w-xl mx-auto">
          {isBn
            ? 'জরুরি সহায়তা সবসময় সবার জন্য সম্পূর্ণ ফ্রি। বাড়তি এআই মেমোরি ও সীমাহীন গাইডের জন্য মাত্র ৫০ টাকা।'
            : 'Emergency help is always 100% free. Upgrade for unlimited AI companionship and advanced report tools.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-5 items-stretch max-w-md lg:max-w-none mx-auto">
        {plans.map((plan) => (
          <article
            key={plan.id}
            className={`price-card ${plan.featured ? 'price-card-featured lg:-my-5' : ''} flex flex-col p-7 sm:p-8`}
          >
            <header className="relative space-y-1.5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-2xl sm:text-[1.7rem] font-bold text-stone-900 dark:text-white">{plan.name}</h2>
                {plan.badge && (
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                      plan.featured
                        ? 'bg-white/90 text-orange-700 dark:bg-black/35 dark:text-white dark:backdrop-blur'
                        : 'bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-200'
                    }`}
                  >
                    {plan.badge}
                  </span>
                )}
              </div>
              <p className={`text-sm ${plan.featured ? 'text-stone-700 dark:text-orange-50/80' : 'text-stone-500 dark:text-stone-400'}`}>
                {plan.tagline}
              </p>
            </header>

            <div className="relative mt-7 flex items-baseline gap-2">
              <span className="font-display text-4xl font-bold tracking-tight text-stone-900 dark:text-white">{plan.price}</span>
              <span className="text-sm text-stone-500 dark:text-stone-400">{plan.period}</span>
            </div>

            <div className="relative my-7 h-px bg-gradient-to-r from-transparent via-stone-300 dark:via-white/20 to-transparent" />

            <div className="relative flex-1">
              <p className="mb-4 text-sm font-semibold text-stone-900 dark:text-white">{plan.listTitle}</p>
              <ul className="space-y-3 text-sm text-stone-700 dark:text-stone-200">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-[18px] w-[18px] shrink-0 text-blue-600 dark:text-blue-400" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button onClick={() => choosePlan(plan.id)} className="price-cta group relative mt-8 cursor-pointer">
              <span className="flex-1 text-center">{plan.cta}</span>
              <span className="price-cta-arrow">
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:rotate-45" />
              </span>
            </button>
          </article>
        ))}
      </div>

      <p className="text-center text-sm text-stone-600 dark:text-stone-400">
        {isBn ? '৩ মাসের প্ল্যানও আছে, ১৩৫ টাকায় (১০% সাশ্রয়)। ' : 'There is also a 3-month plan for BDT 135 (save 10%). '}
        <button
          onClick={() => choosePlan('quarterly')}
          className="cursor-pointer font-semibold text-blue-700 dark:text-blue-400 underline-offset-4 hover:underline"
        >
          {isBn ? '৩ মাসের প্ল্যান নিন' : 'Choose 3 months'}
        </button>
      </p>

      <div className="flex items-center justify-center gap-2 text-center text-sm text-stone-500 dark:text-stone-400">
        <ShieldCheck className="h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
        <span>
          {isBn
            ? 'এক ক্লিকে যখন খুশি বাতিল করুন। ৭ দিনের মধ্যে সম্পূর্ণ টাকা ফেরত।'
            : 'Cancel anytime with 1-click. 100% money-back guarantee within 7 days.'}
        </span>
      </div>

      <section className="price-banner relative overflow-hidden rounded-[2rem] px-6 pt-12 pb-14 sm:pt-16 sm:pb-20 text-center">
        <div className="relative space-y-5">
          <h2 className="mx-auto max-w-2xl text-2xl sm:text-4xl font-bold text-stone-900 dark:text-white">
            {isBn ? 'কোন প্ল্যান নেবেন বুঝতে পারছেন না? ফ্রি দিয়েই শুরু করুন।' : 'Not sure which plan to pick? Start free and upgrade when you are ready.'}
          </h2>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => choosePlan('free')}
              className="cursor-pointer rounded-full bg-stone-900 dark:bg-white px-7 py-3.5 text-sm font-semibold text-white dark:text-stone-900 shadow-xl shadow-black/20 transition hover:-translate-y-0.5"
            >
              {isBn ? 'ফ্রি শুরু করুন' : 'Start with Free'}
            </button>
            <button
              onClick={() => navigate('/emergency')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-stone-900/20 dark:border-white/30 bg-white/40 dark:bg-black/20 px-7 py-3.5 text-sm font-semibold text-stone-900 dark:text-white backdrop-blur transition hover:-translate-y-0.5"
            >
              <LifeBuoy className="h-5 w-5" />
              {t('app.getHelpNow')}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
