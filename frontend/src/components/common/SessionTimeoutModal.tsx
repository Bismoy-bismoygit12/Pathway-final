'use client';

import React, { useState, useEffect } from 'react';
import { Clock } from '@/lib/icons';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const SessionTimeoutModal: React.FC = () => {
  const { currentUser, isPublicComputer, sessionTimeoutWarning, extendSession, logout } = useAuth();
  const { language } = useLanguage();
  const initialSeconds = isPublicComputer ? 30 : 60;
  const [countdown, setCountdown] = useState(initialSeconds);

  const logoutRedirect = currentUser?.role === 'admin' ? '/admin/login' : '/home';

  useEffect(() => {
    if (!sessionTimeoutWarning) return;
    setCountdown(initialSeconds);
    const timer = setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [sessionTimeoutWarning, initialSeconds]);

  useEffect(() => {
    if (sessionTimeoutWarning && countdown <= 0) {
      logout(logoutRedirect);
    }
  }, [sessionTimeoutWarning, countdown, logout, logoutRedirect]);

  if (!sessionTimeoutWarning) return null;

  const isBn = language === 'bn';

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="session-timeout-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/70 backdrop-blur-sm"
    >
      <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-stone-200 dark:border-stone-800 text-center">
        <div className="w-14 h-14 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center mb-4">
          <Clock className="w-7 h-7 animate-pulse" />
        </div>

        <h3 id="session-timeout-title" className="text-xl font-bold text-stone-900 dark:text-stone-100">
          {isBn ? 'আপনি কি এখনো আমাদের সাথে আছেন?' : 'Are you still with us?'}
        </h3>

        <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 mt-2 leading-relaxed">
          {isBn
            ? `আপনার গোপনীয়তার স্বার্থে আরও ${countdown} সেকেন্ডের মধ্যে স্বয়ংক্রিয়ভাবে লগ আউট হয়ে যাবে।`
            : `For your privacy and security, you will be automatically logged out in ${countdown} seconds.`}
        </p>

        <div className="mt-6 flex flex-col sm:flex-row items-center gap-3 justify-center">
          <button
            type="button"
            onClick={() => logout(logoutRedirect)}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 text-xs sm:text-sm font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
          >
            {isBn ? 'এখনই লগ আউট' : 'Log out now'}
          </button>
          <button
            type="button"
            onClick={extendSession}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold shadow-sm transition"
          >
            {isBn ? 'লগ ইন থাকুন' : 'Stay logged in'}
          </button>
        </div>
      </div>
    </div>
  );
};
