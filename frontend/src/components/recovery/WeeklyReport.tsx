'use client';

import React, { useState } from 'react';
import { CheckCircle2, Lock, Wallet } from '@/lib/icons';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { RecoveryTotals, getRecovery, getWeeklyReport, setDailySpend, useRecoveryVersion } from '../../services/recovery';

const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_BN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহ', 'শুক্র', 'শনি'];

/** The last seven days in a few plain numbers. Money saved appears only from an amount the patient enters. */
export const WeeklyReport: React.FC<{ totals: RecoveryTotals }> = ({ totals }) => {
  const { currentUser } = useAuth();
  const { language, toBanglaDigits, formatBDT } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const n = (v: number | string) => (isBn ? toBanglaDigits(v) : String(v));
  const userId = currentUser?.id;
  useRecoveryVersion();

  const report = getWeeklyReport(userId);
  const dailySpend = getRecovery(userId).dailySpend;
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState('');

  const saveAmount = (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    setDailySpend(userId, Number.isFinite(value) && value > 0 ? value : null);
    setEditing(false);
  };

  const stats = [
    { label: L('Good days', 'ভালো দিন'), value: `${n(report.goodDays)} / ${n(7)}` },
    { label: L('Goals finished', 'শেষ করা লক্ষ্য'), value: n(report.goalsDone) },
    {
      label: L('Average craving', 'গড় ক্রেভিং'),
      value: report.averageCraving === null ? L('No check-ins', 'চেক-ইন নেই') : `${n(report.averageCraving)} / ${n(10)}`
    },
    {
      label: L('Cravings you rode out', 'পার করা ক্রেভিং'),
      value: report.cravingMoments ? `${n(report.cravingsEased)} / ${n(report.cravingMoments)}` : n(0)
    }
  ];

  const headline =
    report.goodDays >= 5
      ? L('A strong week. You showed up again and again.', 'দারুণ একটা সপ্তাহ। আপনি বারবার ফিরে এসেছেন।')
      : report.goodDays >= 1
        ? L('You showed up this week. That counts.', 'এই সপ্তাহে আপনি এসেছেন। এটাই বড় কথা।')
        : L('A new week starts with one small step, whenever you are ready.', 'নতুন সপ্তাহ শুরু হয় একটা ছোট পদক্ষেপ দিয়ে, যখন আপনি প্রস্তুত।');

  return (
    <section className="bg-white dark:bg-white/[0.04] border border-stone-200/80 dark:border-white/[0.08] rounded-3xl p-5 sm:p-6 space-y-5">
      <div>
        <h2 className="font-extrabold text-lg text-stone-900 dark:text-stone-50">{L('Your week', 'আপনার সপ্তাহ')}</h2>
        <p className="text-sm text-stone-600 dark:text-stone-400">{headline}</p>
      </div>

      <ol className="grid grid-cols-7 gap-1.5 sm:gap-2" aria-label={L('Last seven days', 'গত সাত দিন')}>
        {report.days.map((d) => {
          const [y, m, day] = d.date.split('-').map(Number);
          const weekday = new Date(y, m - 1, day).getDay();
          return (
            <li key={d.date} className="flex flex-col items-center gap-1.5">
              <span
                className={`w-full aspect-square max-w-[3rem] rounded-2xl flex items-center justify-center ${
                  d.good
                    ? 'bg-gradient-to-br from-amber-300 to-orange-500 text-[#1c0a00]'
                    : 'bg-stone-100 dark:bg-white/[0.06] text-stone-400'
                }`}
                title={d.good ? L('Good day', 'ভালো দিন') : L('Rest day', 'বিশ্রামের দিন')}
              >
                {d.good ? <CheckCircle2 className="w-5 h-5" /> : <span className="w-1.5 h-1.5 rounded-full bg-current" />}
              </span>
              <span className="text-[11px] font-semibold text-stone-600 dark:text-stone-400">{isBn ? DAYS_BN[weekday] : DAYS_EN[weekday]}</span>
            </li>
          );
        })}
      </ol>

      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl bg-stone-50 dark:bg-white/[0.04] border border-stone-200/70 dark:border-white/[0.06] p-3.5">
            <dt className="text-xs text-stone-600 dark:text-stone-400">{s.label}</dt>
            <dd className="text-lg font-extrabold text-stone-900 dark:text-stone-50 mt-0.5">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-400/20 p-4 space-y-3">
        <div className="flex items-center gap-2 font-bold text-sm text-emerald-900 dark:text-emerald-200">
          <Wallet className="w-5 h-5" />
          {L('Money kept', 'বেঁচে যাওয়া টাকা')}
        </div>

        {dailySpend && !editing ? (
          <>
            <div className="flex flex-wrap gap-x-8 gap-y-2">
              <div>
                <div className="text-2xl font-extrabold text-emerald-800 dark:text-emerald-200">{formatBDT(report.moneySavedWeek || 0)}</div>
                <div className="text-xs text-emerald-900/80 dark:text-emerald-200/80">{L('this week', 'এই সপ্তাহে')}</div>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-emerald-800 dark:text-emerald-200">{formatBDT(dailySpend * totals.goodDays)}</div>
                <div className="text-xs text-emerald-900/80 dark:text-emerald-200/80">{L('over all your good days', 'আপনার সব ভালো দিন মিলিয়ে')}</div>
              </div>
            </div>
            <p className="text-xs text-emerald-900/80 dark:text-emerald-200/80">
              {L(
                `An estimate: ${formatBDT(dailySpend)} a day, the amount you entered, times your good days.`,
                `আনুমানিক হিসাব: দিনে ${formatBDT(dailySpend)} (আপনার দেওয়া অঙ্ক) গুণ আপনার ভালো দিন।`
              )}{' '}
              <button
                type="button"
                onClick={() => {
                  setAmount(String(dailySpend));
                  setEditing(true);
                }}
                className="font-bold underline underline-offset-2"
              >
                {L('Change', 'বদলান')}
              </button>
            </p>
          </>
        ) : (
          <form onSubmit={saveAmount} className="space-y-2.5">
            <label htmlFor="daily-spend" className="block text-sm text-emerald-900 dark:text-emerald-100">
              {L(
                'If you like, enter roughly how much you used to spend in a day. We will show what stays in your pocket.',
                'চাইলে লিখুন, আগে দিনে মোটামুটি কত টাকা খরচ হতো। কত টাকা আপনার পকেটে থাকছে তা আমরা দেখাব।'
              )}
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="daily-spend"
                type="number"
                inputMode="numeric"
                min={0}
                max={1000000}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={L('Taka per day', 'দিনে কত টাকা')}
                className="flex-1 min-w-[9rem] rounded-full border border-emerald-300 dark:border-emerald-400/30 bg-white dark:bg-black/30 px-4 py-2.5 text-sm text-stone-900 dark:text-stone-50"
              />
              <button type="submit" className="min-h-[44px] px-5 rounded-full bg-emerald-600 text-white font-bold text-sm">
                {L('Save', 'রেখে দিন')}
              </button>
              {editing && (
                <button type="button" onClick={() => setEditing(false)} className="min-h-[44px] px-4 rounded-full border border-emerald-300 dark:border-emerald-400/30 font-bold text-sm">
                  {L('Cancel', 'বাতিল')}
                </button>
              )}
            </div>
            <p className="text-xs text-emerald-900/80 dark:text-emerald-200/80">
              {L('Optional. Leave it empty to hide this.', 'ঐচ্ছিক। ফাঁকা রাখলে এই অংশ দেখানো হবে না।')}
            </p>
          </form>
        )}
      </div>

      <p className="inline-flex items-center gap-1.5 text-xs text-stone-600 dark:text-stone-400">
        <Lock className="w-3.5 h-3.5" />
        {L('This report is made on your device from your private data.', 'এই রিপোর্ট আপনার ডিভাইসেই, আপনার গোপন তথ্য থেকে তৈরি।')}
      </p>
    </section>
  );
};
