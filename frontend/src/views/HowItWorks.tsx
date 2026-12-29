'use client';

import React from 'react';
import { Link } from '@/lib/router';
import { ArrowRight, Settings, Wind, Stethoscope } from '@/lib/icons';
import { useLanguage } from '../context/LanguageContext';

export const HowItWorks: React.FC = () => {
  const { language, t } = useLanguage();
  const isBn = language === 'bn';

  const steps = [
    {
      icon: Settings,
      label: isBn ? 'ধাপ ১:' : 'Step 1:',
      title: isBn ? 'ব্যক্তিগত পছন্দ নির্ধারণ' : 'Set your preferences',
      text: isBn
        ? 'কোন সময়ে তাড়না বাড়ে (যেমন সন্ধ্যার ক্লান্তি বা কাজের চাপ) আর কোন কাজে মন শান্ত হয়, তা জানান। ডাক্তার দেখানোর সময় আপনি নিজে চালু না করলে এটি কারও সাথে শেয়ার হয় না।'
        : 'Tell us what triggers you notice (like evening fatigue or work stress) and your favourite calm activities. We never share this with anyone unless you choose to toggle it on during a doctor visit.',
    },
    {
      icon: Wind,
      label: isBn ? 'ধাপ ২:' : 'Step 2:',
      title: isBn ? '২ মিনিটের ছোট অভ্যাস' : '2-minute calm habits',
      text: isBn
        ? 'প্রতিদিন সকালে বা সন্ধ্যায় My Day খুলুন। বক্স ব্রিদিং করুন, মন দিয়ে এক গ্লাস পানি খান, বা একটু খোলা হাওয়ায় যান। একদিন বাদ পড়লে আপনার স্ট্রিক মুছে যায় না।'
        : 'Open My Day each morning or evening. Complete a box breathing exercise, drink a mindful glass of water, or step into fresh air. Missing a day does not delete your streak.',
    },
    {
      icon: Stethoscope,
      label: isBn ? 'ধাপ ৩:' : 'Step 3:',
      title: isBn ? 'বিশেষজ্ঞ ডাক্তারের সাথে দেখা' : 'Meet your doctor',
      text: isBn
        ? 'আরও গভীর চিকিৎসা পরামর্শ বা ধীরে ধীরে কমানোর পরিকল্পনার জন্য প্রস্তুত মনে হলে, যাচাইকৃত সাইকিয়াট্রিস্টের সাথে অনলাইন ভিডিও বা চেম্বার ভিজিট বুক করুন।'
        : 'When you feel ready for deeper medical review or tapering advice, book an online video consultation or in-person visit with our verified psychiatrists.',
    },
  ];

  return (
    <div className="dark ref-stage tl-stage max-w-4xl mx-auto px-3 sm:px-8 pt-10 sm:pt-14 pb-12">
      <div className="text-center space-y-3 px-2">
        <h1 className="text-2xl sm:text-4xl font-extrabold uppercase tracking-tight text-white">
          {isBn ? 'পাথওয়ে যেভাবে আপনার পাশে থাকে' : 'How Pathway Gently Supports You'}
        </h1>
        <p className="text-neutral-400 text-sm sm:text-base max-w-xl mx-auto">
          {isBn
            ? 'প্রতিদিনের ছোট মুহূর্তগুলো দিয়েই তৈরি হয় বড় পরিবর্তন।'
            : 'Explore the daily rhythms, clinical safety net, and calm tools available to you.'}
        </p>
      </div>

      <ol className="tl mt-6 sm:mt-8">
        {steps.map((step, index) => (
          <li key={step.label} className="tl-item">
            <div className="tl-node-wrap">
              <span className="tl-node">{isBn ? (index + 1).toLocaleString('bn-BD', { minimumIntegerDigits: 2 }) : `0${index + 1}`}</span>
            </div>
            <div className="tl-card-edge">
              <article className="tl-card">
                <div className="flex items-start justify-between gap-4">
                  <span className="tl-icon">
                    <step.icon weight="regular" className="w-6 h-6 sm:w-7 sm:h-7" />
                  </span>
                  <span aria-hidden="true" className="tl-rule" />
                </div>
                <h2 className="tl-heading">
                  {step.label}
                  <br />
                  <span className="tl-heading-sub">{step.title}</span>
                </h2>
                <p className="mt-3 text-[0.8rem] sm:text-sm leading-relaxed text-neutral-400">{step.text}</p>
                <span aria-hidden="true" className="tl-dots" />
                <span aria-hidden="true" className="tl-corner" />
              </article>
            </div>
          </li>
        ))}
      </ol>

      <div className="text-center pt-6">
        <Link to="/register" className="tl-cta">
          <span>{t('nav.signup')}</span>
          <ArrowRight weight="bold" className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};
