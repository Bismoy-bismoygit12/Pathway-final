'use client';

import React from 'react';
import { Link } from '@/lib/router';
import { Phone, Stethoscope, HeartHandshake, LifeBuoy, ShieldCheck } from '@/lib/icons';
import emergencyData from '../../data/emergency.json';
import type { ChatRisk } from '../../lib/risk';

interface Props {
  risk: ChatRisk;
  isBn: boolean;
  /** Narrow layout for the floating chat bubble. */
  compact?: boolean;
  onOpenHelp?: () => void;
}

/** "Karim", "Karim and Ammu", "Karim, Ammu and Rana". */
function joinNames(names: string[], isBn: boolean): string {
  if (names.length <= 1) return names[0] || '';
  const and = isBn ? ' ও ' : ' and ';
  return `${names.slice(0, -1).join(', ')}${and}${names[names.length - 1]}`;
}

/** One honest line about what happened with the SMS to trusted contacts, or nothing to say. */
function smsLine(risk: ChatRisk, isBn: boolean): { text: string; link?: boolean } | null {
  const names = joinNames(risk.sms.contactsNotified, isBn);
  switch (risk.sms.status) {
    case 'sent':
      return {
        text: isBn
          ? `আপনি আগে অনুমতি দিয়েছিলেন, তাই ${names} কে একটি ছোট SMS পাঠিয়েছি যেন আপনার খোঁজ নেন। SMS এ আপনার লেখা বা কোনো স্বাস্থ্য তথ্য নেই।`
          : `As you allowed earlier, I texted ${names} asking them to check on you. The SMS says nothing about what you wrote or about your health.`,
      };
    case 'pending':
      return {
        text: isBn
          ? 'আপনি আগে অনুমতি দিয়েছিলেন, তাই আপনার বিশ্বস্ত মানুষকে একটি ছোট SMS পাঠানো হচ্ছে।'
          : 'As you allowed earlier, a short SMS is on its way to your trusted contact.',
      };
    case 'cooldown':
      return {
        text: isBn
          ? 'আপনার বিশ্বস্ত মানুষকে গত ২৪ ঘণ্টায় একবার SMS পাঠানো হয়েছে, তাই আবার পাঠাইনি। চাইলে এখন নিজেই তাকে কল করুন।'
          : 'Your trusted contact already got an SMS in the last 24 hours, so I did not send another. You can call them yourself now.',
      };
    case 'failed':
    case 'gateway_off':
      return {
        text: isBn
          ? 'আপনার বিশ্বস্ত মানুষকে SMS পাঠানো যায়নি। অনুগ্রহ করে নিজেই তাকে কল করুন।'
          : 'I could not send the SMS to your trusted contact. Please call them yourself.',
      };
    case 'no_contacts':
      return {
        text: isBn
          ? 'চাইলে এমন সময়ে আপনার কাছের মানুষকে SMS যাবে, এটা প্রোফাইল থেকে চালু করতে পারেন।'
          : 'If you want, you can let Pathway text someone close to you at times like this.',
        link: true,
      };
    default:
      return null;
  }
}

export const RiskSupportCard: React.FC<Props> = ({ risk, isBn, compact = false, onOpenHelp }) => {
  if (risk.level === 'none') return null;
  const high = risk.level === 'high';
  const hotlines = emergencyData.hotlines.filter((h) => h.id === 'national-999' || h.id === 'kaan-pete-roi');
  const sms = high ? smsLine(risk, isBn) : null;
  const btn = `inline-flex items-center gap-1.5 rounded-xl font-semibold transition ${compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'}`;

  return (
    <div
      role={high ? 'alert' : 'note'}
      className={`w-full rounded-2xl border ${compact ? 'p-3 text-[11px]' : 'p-4 text-xs sm:text-sm'} space-y-2.5 ${
        high
          ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60 text-rose-950 dark:text-rose-100'
          : 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/60 text-blue-950 dark:text-blue-100'
      }`}
    >
      <p className="font-semibold flex items-center gap-1.5">
        {high ? <LifeBuoy className="w-4 h-4 shrink-0" /> : <HeartHandshake className="w-4 h-4 shrink-0" />}
        <span>
          {high
            ? isBn
              ? 'আপনি একা নন। এখনই সাহায্য নিন।'
              : 'You are not alone. Help is available right now.'
            : isBn
              ? 'একজন ডাক্তারের সাথে কথা বললে সাহায্য হতে পারে।'
              : 'Talking to a doctor could really help.'}
        </span>
      </p>

      <div className="flex flex-wrap gap-2">
        {high &&
          hotlines.map((h) => (
            <a key={h.id} href={`tel:${h.number}`} className={`${btn} bg-emerald-600 hover:bg-emerald-700 text-white`}>
              <Phone className="w-3.5 h-3.5" />
              <span>
                {h.id === 'national-999'
                  ? isBn
                    ? 'জরুরি 999'
                    : 'Emergency 999'
                  : isBn
                    ? 'কান পেতে রই'
                    : 'Kaan Pete Roi'}
              </span>
            </a>
          ))}
        <Link to="/doctors" className={`${btn} bg-blue-700 hover:bg-blue-800 text-white`}>
          <Stethoscope className="w-3.5 h-3.5" />
          <span>{isBn ? 'ডাক্তারের সাথে কথা বলুন' : 'Talk to a doctor'}</span>
        </Link>
        {high ? (
          onOpenHelp && (
            <button type="button" onClick={onOpenHelp} className={`${btn} border border-rose-300 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/40`}>
              <span>{isBn ? 'সব হেল্পলাইন' : 'All helplines'}</span>
            </button>
          )
        ) : (
          <Link to="/relapse-support" className={`${btn} border border-blue-300 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/40`}>
            <span>{isBn ? 'রিল্যাপস সাপোর্ট' : 'Relapse support'}</span>
          </Link>
        )}
      </div>

      {sms && (
        <p className="flex items-start gap-1.5 opacity-90">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            {sms.text}{' '}
            {sms.link && (
              <Link to="/me#trusted-contacts" className="underline font-semibold">
                {isBn ? 'প্রোফাইল খুলুন' : 'Open profile'}
              </Link>
            )}
          </span>
        </p>
      )}
    </div>
  );
};
