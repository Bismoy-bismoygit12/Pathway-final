'use client';

import React, { useState } from 'react';
import { Award, Printer } from '@/lib/icons';
import { useLanguage } from '../../context/LanguageContext';
import { SafetyNotice, Text2, TrainingState, isSafety, training } from '../../services/training';
import { SafetyPanel, card, field, heading, muted, primaryBtn, quietBtn } from './shared';

/**
 * Step 6. After the last lesson the user explains their final work in their own words, then gets the
 * certificate. The certificate never mentions recovery, and it says plainly that it is not a licence.
 */
export const TrainingCertificateCard: React.FC<{ state: TrainingState; onState: (state: TrainingState) => void }> = ({ state, onState }) => {
  const { language, formatLocalizedDate } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const pick = (t: Text2) => t[language];

  const [explanation, setExplanation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [safety, setSafety] = useState<SafetyNotice | null>(null);

  const track = state.tracks.find((t) => t.key === state.enrollment?.trackKey);
  const certificate = state.certificate;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await training.certificate(explanation, language);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    if (isSafety(res.data)) return setSafety(res.data);
    setNote(res.data.note);
    onState(res.data.state);
  };

  if (certificate && track) {
    return (
      <section className="space-y-3">
        <div id="training-certificate" className="rounded-3xl border-2 border-violet-600/60 bg-white text-stone-900 p-6 sm:p-10 text-center space-y-3 print:border-stone-800">
          <Award className="w-10 h-10 mx-auto text-violet-600" />
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-stone-500">{L('Pathway training', 'Pathway ট্রেনিং')}</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{L('Certificate of completion', 'কোর্স সমাপ্তির সার্টিফিকেট')}</h2>
          <p className="text-sm text-stone-600">{L('This certifies that', 'এই মর্মে প্রত্যয়ন করা যাচ্ছে যে')}</p>
          <p className="text-xl sm:text-2xl font-bold">{certificate.holderName}</p>
          <p className="text-sm text-stone-700 leading-relaxed">
            {L(`completed every lesson of the course "${pick(track.title)}".`, `"${pick(track.title)}" কোর্সের সব লেসন শেষ করেছেন।`)}
          </p>
          <p className="text-sm text-stone-600">{formatLocalizedDate(certificate.issuedAt)}</p>
          <p className="text-xs text-stone-500">
            {L('Check code: ', 'যাচাইয়ের কোড: ')}
            <span className="font-mono font-bold text-stone-800">{certificate.code}</span>
          </p>
          <p className="text-[11px] text-stone-500 leading-relaxed max-w-md mx-auto">
            {L(
              'This is a record that a Pathway course was completed. It is not a government or professional licence.',
              'এটি Pathway এর একটি কোর্স শেষ করার স্বীকৃতি। এটি সরকারি বা পেশাদার লাইসেন্স নয়।'
            )}
          </p>
        </div>
        {note && <p className="text-sm text-violet-900 dark:text-violet-100 bg-violet-50 dark:bg-violet-500/10 border border-violet-200 dark:border-violet-400/20 rounded-2xl px-4 py-3 leading-relaxed">{note}</p>}
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <button type="button" onClick={() => window.print()} className={quietBtn}>
            <Printer className="w-4 h-4" />
            {L('Print or save as PDF', 'প্রিন্ট করুন বা PDF হিসেবে রাখুন')}
          </button>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {L('Anyone can check the code at ', 'যে কেউ কোডটি যাচাই করতে পারবেন: ')}
            <span className="font-mono">/training/verify</span>
          </p>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={submit} className={`${card} space-y-3 border-violet-300 dark:border-violet-400/30`}>
      <h2 className={`${heading} text-base flex items-center gap-2`}>
        <Award className="w-5 h-5 text-violet-600" />
        {L('Your certificate', 'আপনার সার্টিফিকেট')}
      </h2>
      {safety && <SafetyPanel notice={safety} isBn={isBn} onClose={() => setSafety(null)} />}
      <p className={muted}>
        {L(
          'You finished every lesson. One last step: in your own words, explain your final work. What did you make, how did you make it and what would you do differently next time?',
          'আপনি সব লেসন শেষ করেছেন। শেষ একটি ধাপ: নিজের ভাষায় আপনার শেষ কাজটি বুঝিয়ে বলুন। কী বানিয়েছেন, কীভাবে বানিয়েছেন এবং পরের বার কী আলাদা করবেন?'
        )}
      </p>
      <label htmlFor="certificate-explanation" className="sr-only">{L('Explain your final work', 'আপনার শেষ কাজ বুঝিয়ে বলুন')}</label>
      <textarea id="certificate-explanation" rows={5} maxLength={4000} value={explanation} onChange={(e) => setExplanation(e.target.value)} className={field} />
      {error && <p className="text-sm font-semibold text-rose-700 dark:text-rose-300" role="alert">{error}</p>}
      <button type="submit" disabled={busy || explanation.trim().length < 80} className={primaryBtn}>
        {busy ? L('One moment...', 'একটু অপেক্ষা করুন...') : L('Get my certificate', 'আমার সার্টিফিকেট নিন')}
      </button>
      <p className="text-xs text-stone-500 dark:text-stone-400">{L('At least a few sentences (80 characters).', 'অন্তত কয়েকটি বাক্য (৮০ অক্ষর)।')}</p>
    </form>
  );
};
