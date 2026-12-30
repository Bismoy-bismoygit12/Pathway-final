'use client';

import React, { useEffect, useState } from 'react';
import { Link } from '@/lib/router';
import { ShieldCheck, Stethoscope } from '@/lib/icons';
import { useLanguage } from '../../context/LanguageContext';
import { AccessDoctor, training } from '../../services/training';
import { card, heading, muted } from './shared';

/** The user decides, doctor by doctor, who may see the training progress. Off until they switch it on. */
export const TrainingAccess: React.FC = () => {
  const { language, formatLocalizedDate } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);

  const [doctors, setDoctors] = useState<AccessDoctor[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    training.access().then((res) => {
      if (!alive) return;
      if (res.ok) setDoctors(res.data.doctors);
      else setError(res.error);
    });
    return () => {
      alive = false;
    };
  }, []);

  const toggle = async (doctor: AccessDoctor) => {
    setBusyId(doctor.doctorId);
    setError(null);
    const res = await training.setAccess(doctor.doctorId, !doctor.allowed);
    setBusyId(null);
    if (res.ok) setDoctors(res.data.doctors);
    else setError(res.error);
  };

  return (
    <section className={`${card} space-y-3`}>
      <h2 className={`${heading} text-base flex items-center gap-2`}>
        <ShieldCheck className="w-5 h-5 text-violet-600" />
        {L('Who can see my training', 'আমার ট্রেনিং কে দেখতে পাবেন')}
      </h2>
      <p className={muted}>
        {L(
          'Only you see this, unless you switch it on for a doctor you have a visit with. The doctor then sees your path, which days are finished and your certificate. Never what you wrote or asked the trainer. You can switch it off at any time, and it stops at once.',
          'এটি শুধু আপনি দেখেন, যদি না যে ডাক্তারের সঙ্গে আপনার ভিজিট আছে তাঁর জন্য চালু করেন। তখন ডাক্তার দেখবেন আপনার পথ, কোন কোন দিন শেষ হয়েছে এবং সার্টিফিকেট। আপনি কী লিখেছেন বা ট্রেইনারকে কী জিজ্ঞেস করেছেন তা কখনোই নয়। যেকোনো সময় বন্ধ করতে পারবেন, সঙ্গে সঙ্গে বন্ধ হবে।'
        )}
      </p>

      {doctors === null && !error && <p className={muted}>{L('Loading...', 'লোড হচ্ছে...')}</p>}
      {doctors?.length === 0 && (
        <p className={muted}>
          {L('You do not have a visit with a doctor yet. ', 'এখনো কোনো ডাক্তারের সঙ্গে আপনার ভিজিট নেই। ')}
          <Link to="/doctors" className="font-semibold underline text-violet-700 dark:text-violet-300">{L('Find a doctor', 'ডাক্তার খুঁজুন')}</Link>
        </p>
      )}
      <ul className="space-y-2.5">
        {(doctors || []).map((doctor) => (
          <li key={doctor.doctorId} className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 dark:border-white/10 px-4 py-3">
            <span className="min-w-0">
              <span className="flex items-center gap-2 font-semibold text-sm text-stone-900 dark:text-stone-100">
                <Stethoscope className="w-4 h-4 shrink-0 text-violet-600" />
                <span className="truncate">{doctor.name}</span>
              </span>
              <span className="block text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                {doctor.allowed
                  ? L(`Can see your training${doctor.allowedAt ? ` since ${formatLocalizedDate(doctor.allowedAt)}` : ''}`, `আপনার ট্রেনিং দেখতে পাচ্ছেন${doctor.allowedAt ? `, ${formatLocalizedDate(doctor.allowedAt)} থেকে` : ''}`)
                  : L('Cannot see your training', 'আপনার ট্রেনিং দেখতে পান না')}
              </span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={doctor.allowed}
              aria-label={L(`Let ${doctor.name} see my training`, `${doctor.name} কে আমার ট্রেনিং দেখতে দিন`)}
              disabled={busyId === doctor.doctorId}
              onClick={() => toggle(doctor)}
              className={`relative w-12 h-7 rounded-full shrink-0 transition disabled:opacity-50 ${doctor.allowed ? 'bg-violet-600' : 'bg-stone-300 dark:bg-white/20'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform ${doctor.allowed ? 'translate-x-5' : ''}`} />
            </button>
          </li>
        ))}
      </ul>
      {error && <p className="text-sm font-semibold text-rose-700 dark:text-rose-300" role="alert">{error}</p>}
    </section>
  );
};
