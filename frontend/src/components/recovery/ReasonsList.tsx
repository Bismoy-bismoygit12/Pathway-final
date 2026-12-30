'use client';

import React, { useEffect, useState } from 'react';
import { Trash2 } from '@/lib/icons';
import { useLanguage } from '../../context/LanguageContext';
import { readPrivateFile } from '../../services/privateMedia';
import type { Reason } from '../../services/recovery';

type UserId = string | number | null | undefined;

/** Opens a locked photo or voice note for as long as it is on screen. */
function usePrivateUrl(userId: UserId, reason: Reason): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (reason.kind === 'text') return;
    let made: string | null = null;
    let gone = false;
    readPrivateFile(userId, reason.id).then((blob) => {
      if (gone || !blob) return;
      made = URL.createObjectURL(blob);
      setUrl(made);
    });
    return () => {
      gone = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [userId, reason.id, reason.kind]);
  return url;
}

const ReasonCard: React.FC<{ userId: UserId; reason: Reason; onRemove?: (id: string) => void }> = ({ userId, reason, onRemove }) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const url = usePrivateUrl(userId, reason);

  return (
    <li className="relative rounded-2xl border border-stone-200 dark:border-white/10 bg-white dark:bg-white/[0.04] p-4 space-y-2">
      {reason.kind === 'photo' &&
        (url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={reason.text || (isBn ? 'আমার কারণ' : 'My reason')} className="w-full max-h-64 object-cover rounded-xl" />
        ) : (
          <div className="h-32 rounded-xl bg-stone-100 dark:bg-white/5" />
        ))}
      {reason.kind === 'voice' && (url ? <audio controls src={url} className="w-full" /> : <div className="h-10 rounded-xl bg-stone-100 dark:bg-white/5" />)}
      {reason.text && (
        <p className={`text-stone-900 dark:text-stone-50 leading-relaxed break-words ${reason.kind === 'text' ? 'text-base font-semibold' : 'text-sm'}`}>
          {reason.text}
        </p>
      )}
      {onRemove && (
        <button
          type="button"
          onClick={() => onRemove(reason.id)}
          aria-label={isBn ? 'মুছে ফেলুন' : 'Remove'}
          className="absolute top-2 right-2 w-9 h-9 rounded-full bg-white/90 dark:bg-black/60 border border-stone-200 dark:border-white/10 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-rose-600"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </li>
  );
};

export const ReasonsList: React.FC<{ userId: UserId; reasons: Reason[]; onRemove?: (id: string) => void }> = ({ userId, reasons, onRemove }) => (
  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
    {reasons.map((r) => (
      <ReasonCard key={r.id} userId={userId} reason={r} onRemove={onRemove} />
    ))}
  </ul>
);
