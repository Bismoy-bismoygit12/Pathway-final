'use client';

import React, { useEffect } from 'react';
import { Lock } from '@/lib/icons';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { unlockVault, useVaultStatus } from '../../services/patientVault';

/** Shows its children only once the patient's private data on this device is open. */
export const VaultGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const status = useVaultStatus();
  const userId = currentUser?.role === 'patient' ? currentUser.id : null;

  useEffect(() => {
    if (status !== 'unavailable' || !userId) return;
    const retry = () => unlockVault(userId);
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [status, userId]);

  if (!userId || status === 'ready') return <>{children}</>;

  if (status !== 'unavailable') {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-xs text-stone-500">
        {isBn ? 'লোড হচ্ছে...' : 'Loading...'}
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="p-6 rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-center space-y-3"
    >
      <Lock className="w-6 h-6 mx-auto text-stone-500" />
      <p className="text-sm text-stone-700 dark:text-stone-300">
        {isBn
          ? 'আপনার ব্যক্তিগত লক্ষ্য ও উত্তরগুলো এখন খোলা যাচ্ছে না। সেগুলো এই ডিভাইসে নিরাপদে আছে। ইন্টারনেট দেখে আবার চেষ্টা করুন।'
          : 'Your private goals and answers could not be opened right now. They are still safe on this device. Check your internet and try again.'}
      </p>
      <button
        type="button"
        onClick={() => unlockVault(userId)}
        className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
      >
        {isBn ? 'আবার চেষ্টা করুন' : 'Try again'}
      </button>
    </div>
  );
};
