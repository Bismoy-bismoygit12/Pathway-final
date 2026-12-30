'use client';

import React from 'react';
import { useNavigate } from '@/lib/router';
import { CheckCircle2, ShieldCheck, ArrowUpRight } from '@/lib/icons';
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
      tagline: isBn ? 'সবচেয়ে জনপ্রিয়, যখন খুশি বন্ধ করুন' : 'Most popular, cancel anytime',
      price: isBn ? '৳৫০' : 'BDT 50',
      period: isBn ? '/ মাস' : '/ month',
      listTitle: isBn ? 'যা যা পাবেন:' : 'What you get:',
      features: [...premiumFeatures, isBn ? 'বিকাশ, নগদ বা কার্ডে পেমেন্ট' : 'Pay via bKash, Nagad, or Card'],
      cta: isPremium ? (isBn ? 'বর্তমান সক্রিয় প্ল্যান' : 'Current Active Plan') : isBn ? 'প্রিমিয়াম নিন' : 'Get Pathway Premium',
      featured: true,
    },
    {
      id: 'annual',
      name: isBn ? 'প্রিমিয়াম ১ বছর' : 'Premium 1 Year',
      tagline: isBn ? 'পুরো বছর, ১৭% সাশ্রয়' : 'A full year, save 17%',
      price: isBn ? '৳৫০০' : 'BDT 500',
      period: isBn ? '/ বছর' : '/ year',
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
    <div className="dark ref-stage ref-grid max-w-5xl mx-auto">
      <div className="px-4 sm:px-8 pt-10 sm:pt-14 text-center space-y-2">
        <h1 className="font-sans text-2xl sm:text-3xl font-medium tracking-normal text-white">
          {isBn ? 'সবার জন্য সাশ্রয়ী পরিকল্পনা' : 'Gentle Recovery Plans for Everyone'}
        </h1>
        <p className="text-sm text-neutral-400 max-w-md mx-auto">
          {isBn ? 'জরুরি সহায়তা সবসময় সবার জন্য সম্পূর্ণ ফ্রি।' : 'Emergency help is always 100% free.'}
        </p>
      </div>

      <div className="px-4 sm:px-8 pt-12 sm:pt-16 grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-4 lg:gap-5 items-stretch max-w-sm md:max-w-none mx-auto">
        {plans.map((plan) => (
          <article key={plan.id} className={`price-card ${plan.featured ? 'price-card-featured md:-mt-6' : ''} flex flex-col px-5 pt-5 pb-5 sm:px-6`}>
            <h2 className="font-sans text-[1.35rem] leading-tight font-medium tracking-normal text-white">{plan.name}</h2>
            <p className={`mt-1 text-[0.8rem] ${plan.featured ? 'text-orange-100/85' : 'text-neutral-400'}`}>{plan.tagline}</p>

            <div className="mt-6 flex items-baseline gap-1.5">
              <span className="font-sans text-[1.4rem] font-bold tracking-normal text-white">{plan.price}</span>
              <span className="text-[0.72rem] text-neutral-300">{plan.period}</span>
            </div>

            <div className="mt-7 mb-7 h-px bg-white/15" />

            <div className="flex-1">
              <p className="mb-3.5 text-[0.82rem] font-bold text-white">{plan.listTitle}</p>
              <ul className="space-y-2.5 text-[0.82rem] leading-snug text-neutral-200">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2">
                    <CheckCircle2 weight="regular" className="mt-px h-[15px] w-[15px] shrink-0 text-neutral-300" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button onClick={() => choosePlan(plan.id)} className="price-cta group mt-7 cursor-pointer">
              <span className="flex-1 text-center">{plan.cta}</span>
              <span className="price-cta-arrow">
                <ArrowUpRight weight="bold" className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-45" />
              </span>
            </button>
          </article>
        ))}
      </div>

      <div className="px-4 sm:px-8 pt-8 space-y-2 text-center text-[0.8rem] text-neutral-400">
        <p>
          {isBn ? '৩ মাসের প্ল্যানও আছে, ১৩৫ টাকায় (১০% সাশ্রয়)। ' : 'There is also a 3-month plan for BDT 135 (save 10%). '}
          <button onClick={() => choosePlan('quarterly')} className="cursor-pointer font-semibold text-white underline underline-offset-4 hover:text-orange-300">
            {isBn ? '৩ মাসের প্ল্যান নিন' : 'Choose 3 months'}
          </button>
        </p>
        <p className="flex items-center justify-center gap-1.5">
          <ShieldCheck weight="regular" className="h-4 w-4 shrink-0" />
          {isBn ? 'এক ক্লিকে যখন খুশি বাতিল করুন। ৭ দিনের মধ্যে সম্পূর্ণ টাকা ফেরত।' : 'Cancel anytime with 1-click. 100% money-back guarantee within 7 days.'}
        </p>
      </div>

      <section className="price-banner mt-10 px-6 pt-24 pb-12 sm:pt-28 sm:pb-14 text-center">
        <button onClick={() => choosePlan('free')} className="group cursor-pointer font-sans text-xl sm:text-[1.7rem] leading-snug font-medium tracking-normal text-white">
          {isBn ? 'কোন প্ল্যান নেবেন বুঝতে পারছেন না?' : 'Not sure which plan to pick?'}
          <br />
          <span className="underline-offset-8 group-hover:underline">{isBn ? 'ফ্রি দিয়েই শুরু করুন' : 'Start free and upgrade when you are ready'}</span>
        </button>
      </section>
    </div>
  );
};
