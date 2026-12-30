'use client';

import React from 'react';
import { Link } from '@/lib/router';
import { LifeBuoy, Stethoscope } from '@/lib/icons';
import type { SafetyNotice } from '../../services/training';
import { RiskSupportCard } from '../chat/RiskSupportCard';

export const card = 'bg-white dark:bg-white/[0.04] border border-stone-200/80 dark:border-white/[0.08] rounded-3xl p-5 sm:p-6';
export const field =
  'w-full rounded-2xl border border-stone-300 dark:border-white/15 bg-white dark:bg-black/30 px-4 py-3 text-sm text-stone-900 dark:text-stone-50';
export const primaryBtn =
  'min-h-[44px] px-5 rounded-full bg-violet-600 hover:bg-violet-700 text-white font-bold text-sm disabled:opacity-50 inline-flex items-center justify-center gap-2 transition';
export const quietBtn =
  'min-h-[44px] px-5 rounded-full border border-stone-300 dark:border-white/15 font-bold text-sm text-stone-800 dark:text-stone-100 hover:bg-stone-900/[0.04] dark:hover:bg-white/[0.06] disabled:opacity-50 inline-flex items-center justify-center gap-2 transition';
export const heading = 'font-extrabold tracking-tight text-stone-900 dark:text-stone-50';
export const muted = 'text-sm text-stone-600 dark:text-stone-400 leading-relaxed';

/**
 * Shown in place of the trainer's answer when someone writes about relapse or hurting themselves.
 * The lesson steps aside and the two ways to a person come first.
 */
export const SafetyPanel: React.FC<{ notice: SafetyNotice; isBn: boolean; onClose?: () => void }> = ({ notice, isBn, onClose }) => (
  <div role="alert" className="rounded-3xl border border-emerald-300 dark:border-emerald-400/30 bg-emerald-50 dark:bg-emerald-500/10 p-5 space-y-4">
    <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-100 leading-relaxed">{notice.message}</p>
    {/* The same help card the AI Helper chat shows: helplines, a doctor, and what happened with the SMS. */}
    {notice.risk && notice.risk.level !== 'none' && <RiskSupportCard risk={notice.risk} isBn={isBn} />}
    <div className="flex flex-wrap gap-3">
      <Link to={notice.links.emergency} className="min-h-[44px] px-5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm inline-flex items-center gap-2">
        <LifeBuoy className="w-5 h-5" />
        {isBn ? 'Emergency পাতায় যান' : 'Open the Emergency page'}
      </Link>
      <Link to={notice.links.visits} className="min-h-[44px] px-5 rounded-full border border-emerald-700/40 text-emerald-900 dark:text-emerald-100 font-bold text-sm inline-flex items-center gap-2">
        <Stethoscope className="w-5 h-5" />
        {isBn ? 'আমার ভিজিট' : 'My visits'}
      </Link>
    </div>
    {onClose && (
      <button type="button" onClick={onClose} className="text-xs font-semibold underline text-emerald-900/80 dark:text-emerald-100/80">
        {isBn ? 'লেসনে ফিরে যান' : 'Back to the lesson'}
      </button>
    )}
  </div>
);
