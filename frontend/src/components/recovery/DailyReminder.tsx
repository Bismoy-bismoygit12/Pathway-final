'use client';

import React, { useEffect, useState } from 'react';
import { useNavigate } from '@/lib/router';
import { Bell, X } from '@/lib/icons';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useVaultStatus } from '../../services/patientVault';
import {
  dueReminder,
  getRecovery,
  markReminderShown,
  setReminder,
  useCompanionLook,
  useRecoveryVersion
} from '../../services/recovery';
import { MascotAvatar } from '../chat/ChatMascot';

/**
 * Shows the daily reminder at the time the patient picked: a small card, and a browser
 * notification when they allowed one. At most two a day, and none once the check-in is done.
 */
export const DailyReminderWatcher: React.FC = () => {
  const { currentUser } = useAuth();
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const navigate = useNavigate();
  const vaultStatus = useVaultStatus();
  const look = useCompanionLook();
  const [visible, setVisible] = useState(false);
  const userId = currentUser?.role === 'patient' ? currentUser.id : null;

  const title = isBn ? 'আজ কেমন আছেন?' : 'How are you today?';
  const body = isBn ? '৩০ সেকেন্ডের চেক-ইন আপনার জন্য অপেক্ষা করছে।' : 'Your 30-second check-in is waiting for you.';

  useEffect(() => {
    if (!userId || vaultStatus !== 'ready') return;
    const check = () => {
      const due = dueReminder(userId);
      if (!due) return;
      markReminderShown(userId, due);
      setVisible(true);
      if (document.visibilityState !== 'visible' && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification('Pathway', { body: `${title} ${body}`, tag: 'pathway-daily-checkin' });
        } catch {
          /* some phones only allow notifications from an installed app */
        }
      }
    };
    check();
    const timer = window.setInterval(check, 30000);
    return () => window.clearInterval(timer);
  }, [userId, vaultStatus, title, body]);

  if (!visible || !userId) return null;

  return (
    <div role="status" className="fixed top-20 inset-x-3 sm:inset-x-auto sm:right-5 z-40 sm:w-80 rounded-3xl bg-white dark:bg-stone-900 border border-violet-200 dark:border-white/10 shadow-2xl p-4 flex items-start gap-3 anim-rise">
      <MascotAvatar look={look} className="w-12 h-12 shrink-0" />
      <div className="flex-1 min-w-0 space-y-2">
        <div className="font-bold text-sm text-stone-900 dark:text-stone-50">{title}</div>
        <p className="text-xs text-stone-600 dark:text-stone-400">{body}</p>
        <button
          type="button"
          onClick={() => {
            setVisible(false);
            navigate('/dashboard/patient');
          }}
          className="min-h-[40px] px-4 rounded-full bg-violet-600 text-white text-xs font-bold"
        >
          {isBn ? 'চেক-ইন করুন' : 'Check in'}
        </button>
      </div>
      <button type="button" onClick={() => setVisible(false)} aria-label={isBn ? 'বন্ধ করুন' : 'Dismiss'} className="w-9 h-9 rounded-full flex items-center justify-center text-stone-500 shrink-0">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

/** Lets the patient choose whether to be reminded, and when. One or two times a day, never more. */
export const DailyReminderSettings: React.FC = () => {
  const { currentUser } = useAuth();
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const vaultStatus = useVaultStatus();
  useRecoveryVersion();
  const [permission, setPermission] = useState<string>(() => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission));
  const userId = currentUser?.id;

  if (currentUser?.role !== 'patient' || vaultStatus !== 'ready') return null;

  const reminder = getRecovery(userId).reminder;
  const save = (next: Partial<typeof reminder>) => setReminder(userId, { ...reminder, ...next });
  const setTime = (index: number, value: string) => {
    if (!value) return;
    const times = [...reminder.times];
    times[index] = value;
    save({ times });
  };

  const field = 'rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2 text-sm';

  return (
    <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <Bell className="w-4 h-4 text-violet-600" />
            {L('Daily check-in reminder', 'প্রতিদিনের চেক-ইন রিমাইন্ডার')}
          </h2>
          <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            {L(
              'A gentle nudge at the time you choose. Never more than two a day, and none after you have checked in.',
              'আপনার বেছে নেওয়া সময়ে একটা হালকা মনে করিয়ে দেওয়া। দিনে দুইবারের বেশি নয়, আর চেক-ইন হয়ে গেলে আর নয়।'
            )}
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-sm font-semibold shrink-0 min-h-[44px]">
          <input type="checkbox" checked={reminder.enabled} onChange={(e) => save({ enabled: e.target.checked })} className="w-5 h-5 accent-violet-600" />
          {reminder.enabled ? L('On', 'চালু') : L('Off', 'বন্ধ')}
        </label>
      </div>

      {reminder.enabled && (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 space-y-1">
              <span className="block">{L('Time', 'সময়')}</span>
              <input type="time" value={reminder.times[0] || '20:00'} onChange={(e) => setTime(0, e.target.value)} className={field} />
            </label>
            {reminder.times.length > 1 ? (
              <>
                <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 space-y-1">
                  <span className="block">{L('Second time', 'দ্বিতীয় সময়')}</span>
                  <input type="time" value={reminder.times[1]} onChange={(e) => setTime(1, e.target.value)} className={field} />
                </label>
                <button type="button" onClick={() => save({ times: reminder.times.slice(0, 1) })} className="min-h-[40px] text-xs font-bold underline underline-offset-2">
                  {L('Remove second time', 'দ্বিতীয় সময় বাদ দিন')}
                </button>
              </>
            ) : (
              <button type="button" onClick={() => save({ times: [reminder.times[0] || '20:00', '09:00'] })} className="min-h-[40px] text-xs font-bold underline underline-offset-2">
                {L('Add a second time', 'আরেকটি সময় যোগ করুন')}
              </button>
            )}
          </div>

          {permission === 'default' && (
            <button
              type="button"
              onClick={() => Notification.requestPermission().then(setPermission)}
              className="min-h-[44px] px-5 rounded-full border border-stone-300 dark:border-stone-700 text-sm font-bold"
            >
              {L('Also allow phone or browser notifications', 'ফোন বা ব্রাউজার নোটিফিকেশনও চালু করুন')}
            </button>
          )}
          <p className="text-xs text-stone-600 dark:text-stone-400">
            {permission === 'denied'
              ? L('Notifications are blocked in your browser, so the reminder shows inside Pathway only.', 'আপনার ব্রাউজারে নোটিফিকেশন বন্ধ, তাই রিমাইন্ডার শুধু Pathway-এর ভেতরে দেখাবে।')
              : L('The reminder shows while Pathway is open on this device.', 'এই ডিভাইসে Pathway খোলা থাকলে রিমাইন্ডার দেখাবে।')}
          </p>
        </>
      )}
    </div>
  );
};
