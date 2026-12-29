'use client';

import React from 'react';
import { Heart } from '@/lib/icons';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useVaultStatus } from '../../services/patientVault';
import { getTotals, hadSetbackToday, logSetback, undoSetbackToday, useRecoveryVersion } from '../../services/recovery';

/**
 * Lets a patient say a setback happened without losing anything. The count of good days stays,
 * every badge and the companion's look stay, and tomorrow simply adds to the same total.
 */
export const SetbackCard: React.FC = () => {
  const { currentUser } = useAuth();
  const { language, toBanglaDigits } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const vaultStatus = useVaultStatus();
  useRecoveryVersion();
  const userId = currentUser?.id;

  if (currentUser?.role !== 'patient' || vaultStatus !== 'ready') return null;

  const logged = hadSetbackToday(userId);
  const totals = getTotals(userId);
  const days = isBn ? toBanglaDigits(totals.goodDays) : String(totals.goodDays);

  return (
    <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 sm:p-8 space-y-3">
      <h2 className="font-bold text-base text-stone-900 dark:text-stone-100 flex items-center gap-2">
        <Heart className="w-4 h-4 text-rose-500" />
        {L('Did you use today?', 'আজ কি ব্যবহার হয়ে গেছে?')}
      </h2>

      {logged ? (
        <>
          <p className="text-sm text-stone-800 dark:text-stone-200 leading-relaxed font-semibold">
            {totals.goodDays > 0
              ? L(
                  `Thank you for being honest. You have had ${days} good ${totals.goodDays === 1 ? 'day' : 'days'} in total, and they are still yours. You do not start from zero.`,
                  `সত্যিটা বলার জন্য ধন্যবাদ। আপনার মোট ${days} দিন ভালো কেটেছে, সেগুলো আপনারই আছে। শূন্য থেকে শুরু করতে হবে না।`
                )
              : L(
                  'Thank you for being honest. Telling the truth is a real step, and nothing has been taken from you.',
                  'সত্যিটা বলার জন্য ধন্যবাদ। সত্যি বলাটাই একটা বড় পদক্ষেপ, আর আপনার কিছুই কেড়ে নেওয়া হয়নি।'
                )}
          </p>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            {L('Your points, badges and companion are all unchanged. Tomorrow adds to the same total.', 'আপনার পয়েন্ট, ব্যাজ আর সঙ্গী সব আগের মতোই আছে। কালকের দিন একই মোটের সাথে যোগ হবে।')}
          </p>
          <button type="button" onClick={() => undoSetbackToday(userId)} className="text-xs font-semibold underline underline-offset-2 text-stone-600 dark:text-stone-400 min-h-[36px]">
            {L('I tapped this by mistake', 'ভুল করে চাপ পড়েছে')}
          </button>
        </>
      ) : (
        <>
          <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
            {L(
              'You can tell us, and nothing will be taken away. Your good days, points and badges all stay. This note is private to you.',
              'বলতে পারেন, কিছুই হারাবে না। আপনার ভালো দিন, পয়েন্ট আর ব্যাজ সব থাকবে। এই তথ্য শুধু আপনার কাছেই থাকে।'
            )}
          </p>
          <button
            type="button"
            onClick={() => logSetback(userId)}
            className="min-h-[44px] px-5 rounded-full border border-stone-300 dark:border-stone-700 text-sm font-bold text-stone-800 dark:text-stone-100 hover:border-blue-500"
          >
            {L('Yes, and I want to keep going', 'হ্যাঁ, আর আমি এগিয়ে যেতে চাই')}
          </button>
        </>
      )}
    </div>
  );
};
