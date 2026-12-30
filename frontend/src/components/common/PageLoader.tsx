'use client';

import { LogoMark } from './Logo';

/** Calm full-area loader: the logo's sun pulses while a screen loads. */
export function PageLoader({ label = 'Loading...' }: { label?: string }) {
  return (
    <div role="status" className="min-h-[50vh] flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
      <LogoMark className="w-9 h-9 text-slate-900 dark:text-white loader-breathe" />
      <span className="text-xs font-medium">{label}</span>
    </div>
  );
}
