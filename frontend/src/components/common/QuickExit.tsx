'use client';

import React, { useEffect, useRef } from 'react';
import { useNavigate } from '@/lib/router';
import { ShieldAlert, LogOut } from '@/lib/icons';
import { useLanguage } from '../../context/LanguageContext';
import { endSession } from '../../services/api';
import { setPublicComputerSession } from '../../services/auth';
import { flushVault, lockVault } from '../../services/patientVault';

// The header and floating buttons both listen for Esc x 3, so only the first one acts.
let exiting = false;

export const QuickExitButton: React.FC<{ variant?: 'header' | 'floating'; hasBottomNav?: boolean }> = ({
  variant = 'header',
  hasBottomNav = false
}) => {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const isBn = language === 'bn';
  const escapeCountRef = useRef(0);
  const escapeTimerRef = useRef<any>(null);

  const performQuickExit = async () => {
    if (exiting) return;
    exiting = true;
    // Hide the page at once, then sign out, so pressing Back or reopening the site shows nothing private.
    document.documentElement.style.visibility = 'hidden';
    window.addEventListener('pageshow', (e) => e.persisted && window.location.reload());
    const saved = flushVault();
    endSession();
    setPublicComputerSession(false);
    lockVault();
    sessionStorage.clear();
    // Let an answer saved a moment ago finish writing, but never hold up the exit.
    await Promise.race([saved, new Promise((resolve) => setTimeout(resolve, 150))]);
    // Overwrite history entry and redirect to neutral simulated weather report
    window.location.replace('/weather-forecast');
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        escapeCountRef.current += 1;
        if (escapeTimerRef.current) clearTimeout(escapeTimerRef.current);

        if (escapeCountRef.current >= 3) {
          performQuickExit();
        } else {
          escapeTimerRef.current = setTimeout(() => {
            escapeCountRef.current = 0;
          }, 1200);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (escapeTimerRef.current) clearTimeout(escapeTimerRef.current);
    };
  }, []);

  if (variant === 'floating') {
    return (
      <button
        onClick={performQuickExit}
        title="Quick Exit (or press Escape 3 times)"
        aria-label="Quick Exit website"
        className={`hidden sm:flex fixed ${
          hasBottomNav ? 'bottom-20 lg:bottom-4' : 'bottom-4'
        } left-4 z-40 items-center gap-2 bg-stone-800/90 hover:bg-stone-900 text-stone-100 text-xs font-medium px-3 py-2 rounded-full shadow-lg backdrop-blur transition-all focus:outline-none focus:ring-2 focus:ring-stone-400`}
      >
        <ShieldAlert className="w-4 h-4 text-amber-400" />
        <span>{t('app.quickExit')}</span>
        <span className="hidden md:inline text-[10px] bg-stone-700 px-1.5 py-0.5 rounded text-stone-300">Esc × 3</span>
      </button>
    );
  }

  return (
    <button
      onClick={performQuickExit}
      title={isBn ? 'ঝটপট প্রস্থান: সাথে সাথে নিরপেক্ষ আবহাওয়া পেজে যান (বা Esc ৩ বার চাপুন)' : 'Instantly switch to neutral weather page (or press Escape 3 times)'}
      aria-label={t('app.quickExit')}
      className={`inline-flex items-center justify-center gap-1.5 p-2 ${isBn ? '' : 'xl:px-3 xl:py-1.5'} rounded-full text-xs font-medium text-stone-700 hover:text-stone-900 dark:text-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-slate-700 bg-stone-100 hover:bg-stone-200 border border-stone-200 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer shrink-0`}
    >
      <ShieldAlert className="w-3.5 h-3.5 text-stone-500 dark:text-slate-300 shrink-0" />
      {/* Bangla labels make the header nav wider, so the header button stays icon-only in Bangla. */}
      <span className={`hidden ${isBn ? '' : 'xl:inline'} whitespace-nowrap`}>{t('app.quickExit')}</span>
    </button>
  );
};

export const QuickExit = QuickExitButton;
