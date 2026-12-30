'use client';

import React, { useState } from 'react';
import { Check, Lightbulb, ShieldCheck, X } from '@/lib/icons';
import { card, heading, muted, primaryBtn } from './shared';

/** The start page: what the training gives, what it does not, and who sees what. Nothing starts before a yes. */
export const TrainingIntro: React.FC<{ isBn: boolean; busy: boolean; onAgree: () => void }> = ({ isBn, busy, onAgree }) => {
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const [agreed, setAgreed] = useState(false);

  const gives = [
    L('A few questions and a small try-out to find paths that suit you. You choose the path.', 'কয়েকটি প্রশ্ন ও একটি ছোট try-out দিয়ে আপনার সঙ্গে মেলে এমন পথ খোঁজা। পথ আপনি নিজে বেছে নেবেন।'),
    L('One short lesson a day (10 to 20 minutes), with a task and a small quiz.', 'প্রতিদিন একটি ছোট লেসন (১০-২০ মিনিট), সঙ্গে একটি টাস্ক ও ছোট কুইজ।'),
    L('An AI trainer that explains the lesson and gives feedback on your work, at any hour.', 'একটি AI ট্রেইনার, যে লেসন বুঝিয়ে দেয় এবং আপনার কাজে ফিডব্যাক দেয়, দিনের যেকোনো সময়।'),
    L('A certificate from Pathway when you finish every lesson.', 'সব লেসন শেষ হলে Pathway এর একটি সার্টিফিকেট।'),
  ];
  const doesNot = [
    L('No promise of a job or income. We show a direction and help you practise.', 'চাকরি বা আয়ের কোনো নিশ্চয়তা নেই। আমরা দিক দেখাই ও অনুশীলনে সাহায্য করি।'),
    L('This is not treatment. It does not replace your doctor, medicine or counselling.', 'এটি চিকিৎসা নয়। ডাক্তার, ওষুধ বা কাউন্সেলিং এর বদলে নয়।'),
    L('The trainer is an AI, not a person. It can be wrong.', 'ট্রেইনার একটি AI, মানুষ নয়। এর ভুল হতে পারে।'),
    L('The certificate is not a government or professional licence.', 'সার্টিফিকেট সরকারি বা পেশাদার লাইসেন্স নয়।'),
    L('The suggested paths are a suggestion, not a verdict.', 'প্রস্তাবিত পথগুলো পরামর্শ মাত্র, চূড়ান্ত রায় নয়।'),
  ];
  const privacy = [
    L('Your progress is saved in your Pathway account so you can continue on any device.', 'আপনার অগ্রগতি Pathway অ্যাকাউন্টে রাখা হয়, যাতে যেকোনো ডিভাইস থেকে চালিয়ে যেতে পারেন।'),
    L('No doctor sees your training unless you switch it on for that doctor. You can switch it off at any time.', 'আপনি নিজে চালু না করলে কোনো ডাক্তার আপনার ট্রেনিং দেখতে পান না। যেকোনো সময় বন্ধ করতে পারবেন।'),
    L('What you write for a task is read by the AI trainer to give feedback. Please do not write private health details there.', 'টাস্কে যা লেখেন তা ফিডব্যাক দেওয়ার জন্য AI ট্রেইনার পড়ে। সেখানে ব্যক্তিগত স্বাস্থ্যের তথ্য লিখবেন না।'),
    L('Missing a day takes nothing away. You can pause and come back whenever you like.', 'একদিন বাদ পড়লে কিছুই হারায় না। যখন খুশি থামিয়ে আবার ফিরতে পারবেন।'),
  ];

  const list = (items: string[], Icon: typeof Check, tone: string) => (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5 text-sm text-stone-800 dark:text-stone-200 leading-relaxed">
          <Icon className={`w-4 h-4 mt-1 shrink-0 ${tone}`} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className={`${heading} text-2xl sm:text-3xl flex items-center gap-2.5`}>
          <Lightbulb className="w-7 h-7 text-violet-600" />
          {L('Pathway training', 'Pathway ট্রেনিং')}
        </h1>
        <p className={muted}>
          {L(
            'Find something you are good at and learn it a little every day, next to your recovery. Please read this page before you start.',
            'নিজের ভালো লাগার একটি দিক খুঁজে নিন এবং সেরে ওঠার পাশাপাশি প্রতিদিন একটু করে শিখুন। শুরুর আগে এই পাতাটি পড়ে নিন।'
          )}
        </p>
      </header>

      <section className={`${card} space-y-3`}>
        <h2 className={`${heading} text-base`}>{L('What you get', 'আপনি কী পাবেন')}</h2>
        {list(gives, Check, 'text-emerald-600')}
      </section>
      <section className={`${card} space-y-3`}>
        <h2 className={`${heading} text-base`}>{L('What we do not promise', 'আমরা যা কথা দিচ্ছি না')}</h2>
        {list(doesNot, X, 'text-stone-500')}
      </section>
      <section className={`${card} space-y-3`}>
        <h2 className={`${heading} text-base`}>{L('Your information', 'আপনার তথ্য')}</h2>
        {list(privacy, ShieldCheck, 'text-violet-600')}
      </section>

      <label className="flex items-start gap-3 text-sm font-semibold text-stone-900 dark:text-stone-100 cursor-pointer">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 w-5 h-5 accent-violet-600" />
        <span>{L('I have read this and I want to start.', 'আমি এটি পড়েছি এবং শুরু করতে চাই।')}</span>
      </label>
      <button type="button" disabled={!agreed || busy} onClick={onAgree} className={primaryBtn}>
        {L('Start', 'শুরু করুন')}
      </button>
    </div>
  );
};
