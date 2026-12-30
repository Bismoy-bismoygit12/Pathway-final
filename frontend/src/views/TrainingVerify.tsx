'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from '@/lib/router';
import { Award } from '@/lib/icons';
import { useLanguage } from '../context/LanguageContext';
import { TrainingCertificate, training } from '../services/training';
import { card, field, heading, muted, primaryBtn } from '../components/training/shared';

/** Public page: anyone holding a certificate code can check that Pathway issued it. */
export const TrainingVerify: React.FC = () => {
  const { language, formatLocalizedDate } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const [searchParams] = useSearchParams();
  const [code, setCode] = useState(searchParams.get('code') || '');
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<TrainingCertificate | null>(null);
  const [notFound, setNotFound] = useState(false);

  const check = async (value: string) => {
    if (!value.trim()) return;
    setBusy(true);
    setFound(null);
    setNotFound(false);
    const res = await training.verify(value.trim());
    setBusy(false);
    if (res.ok) setFound(res.data.certificate);
    else setNotFound(true);
  };

  useEffect(() => {
    const initial = searchParams.get('code');
    if (initial) check(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="max-w-xl mx-auto space-y-5 py-6">
      <header className="space-y-2">
        <h1 className={`${heading} text-2xl sm:text-3xl flex items-center gap-2.5`}>
          <Award className="w-7 h-7 text-violet-600" />
          {L('Check a Pathway training certificate', 'Pathway ট্রেনিং সার্টিফিকেট যাচাই')}
        </h1>
        <p className={muted}>{L('Enter the code printed on the certificate.', 'সার্টিফিকেটে লেখা কোডটি দিন।')}</p>
      </header>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          check(code);
        }}
        className={`${card} space-y-3`}
      >
        <label htmlFor="certificate-code" className="text-sm font-semibold text-stone-900 dark:text-stone-100">{L('Certificate code', 'সার্টিফিকেটের কোড')}</label>
        <input id="certificate-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="PW-XXXX-XXXX" maxLength={20} autoComplete="off" className={`${field} font-mono uppercase`} />
        <button type="submit" disabled={busy || !code.trim()} className={primaryBtn}>{busy ? L('Checking...', 'দেখা হচ্ছে...') : L('Check', 'যাচাই করুন')}</button>
      </form>
      <div role="status">
        {found && (
          <div className={`${card} space-y-1.5 border-emerald-300 dark:border-emerald-400/30`}>
            <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{L('This certificate is real.', 'এই সার্টিফিকেটটি আসল।')}</p>
            <p className="text-lg font-bold text-stone-900 dark:text-stone-50">{found.holderName}</p>
            <p className={muted}>
              {found.trackTitle ? found.trackTitle[language] : found.trackKey} · {formatLocalizedDate(found.issuedAt)}
            </p>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {L('It records that a Pathway course was completed. It is not a government or professional licence.', 'এটি Pathway এর একটি কোর্স শেষ করার স্বীকৃতি। এটি সরকারি বা পেশাদার লাইসেন্স নয়।')}
            </p>
          </div>
        )}
        {notFound && <p className={`${card} text-sm font-semibold text-stone-800 dark:text-stone-200`}>{L('No certificate was found with this code. Please check the code and try again.', 'এই কোডে কোনো সার্টিফিকেট পাওয়া যায়নি। কোডটি মিলিয়ে আবার চেষ্টা করুন।')}</p>}
      </div>
    </div>
  );
};
