'use client';

import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';

interface SharedTraining {
  sharedSince: string;
  training: {
    status: string;
    track: { key: string; title: { en: string; bn: string } } | null;
    startedAt: string | null;
    pausedAt: string | null;
    progress: { daysDone: number; totalDays: number; percent: number; level: number | null; lastCompletedAt: string | null };
    days: { day: number; level: number; title: { en: string; bn: string }; status: 'done' | 'not_done'; completedAt: string | null; quizTries: number }[];
    certificate: { issuedAt: string } | null;
  };
}

/**
 * Doctor's view of a patient's Pathway training. The server answers only while the patient has
 * switched sharing on for this doctor; otherwise this says so and shows nothing.
 */
export const PatientTrainingSummary: React.FC<{ patientId: number }> = ({ patientId }) => {
  const { language, formatLocalizedDate, toBanglaDigits } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const [data, setData] = useState<SharedTraining | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setData(null);
    setMessage(null);
    api.get(`/doctor/me/patients/${patientId}/training`).then((res) => {
      if (!alive) return;
      setLoading(false);
      if (res.success && res.data?.training) setData(res.data as SharedTraining);
      else if (res.code === 'TRAINING_NOT_SHARED') setMessage(L('The patient has not shared their Pathway training with you.', 'রোগী তাঁর Pathway ট্রেনিং আপনার সঙ্গে শেয়ার করেননি।'));
      else setMessage(res.error || L('Training progress could not be loaded.', 'ট্রেনিং এর অগ্রগতি লোড করা যায়নি।'));
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId]);

  const statusText: Record<string, string> = {
    not_started: L('Not started', 'শুরু করেননি'),
    discovery: L('Choosing a path', 'পথ বাছাই করছেন'),
    active: L('Active', 'চলছে'),
    paused: L('Paused by the patient', 'রোগী থামিয়ে রেখেছেন'),
    completed: L('Completed', 'শেষ হয়েছে'),
  };

  return (
    <div>
      <h4 className="font-bold uppercase text-[11px] text-slate-400 mb-2">{L('Pathway training (shared by the patient)', 'Pathway ট্রেনিং (রোগীর শেয়ার করা)')}</h4>
      {loading ? (
        <p className="text-slate-400">{L('Loading...', 'লোড হচ্ছে...')}</p>
      ) : !data ? (
        <p className="text-slate-400">{message}</p>
      ) : (
        <div className="space-y-2">
          <p>
            <span className="font-semibold">{data.training.track ? data.training.track.title[language] : L('No path chosen yet', 'এখনো পথ বাছেননি')}</span>
            {' · '}
            {statusText[data.training.status] || data.training.status}
          </p>
          <p>
            {L(
              `${data.training.progress.daysDone} of ${data.training.progress.totalDays} lessons finished (${data.training.progress.percent}%)`,
              `${toBanglaDigits(data.training.progress.totalDays)}টির মধ্যে ${toBanglaDigits(data.training.progress.daysDone)}টি লেসন শেষ (${toBanglaDigits(data.training.progress.percent)}%)`
            )}
            {data.training.progress.lastCompletedAt ? ` · ${L('last on', 'সর্বশেষ')} ${formatLocalizedDate(data.training.progress.lastCompletedAt)}` : ''}
          </p>
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div className="h-full bg-violet-600" style={{ width: `${data.training.progress.percent}%` }} />
          </div>
          {data.training.days.length > 0 && (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl bg-slate-50 dark:bg-slate-800 px-3">
              {data.training.days.map((d) => (
                <li key={d.day} className="py-1.5 flex items-center justify-between gap-3">
                  <span className="truncate">
                    {L(`Day ${d.day}`, `${toBanglaDigits(d.day)} নম্বর দিন`)}: {d.title[language]}
                  </span>
                  <span className={`shrink-0 font-semibold ${d.status === 'done' ? 'text-emerald-600' : 'text-slate-400'}`}>
                    {d.status === 'done' ? (d.completedAt ? formatLocalizedDate(d.completedAt) : L('Done', 'শেষ')) : L('Not yet', 'এখনো নয়')}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {data.training.certificate && (
            <p className="font-semibold text-emerald-700 dark:text-emerald-400">
              {L('Certificate received on', 'সার্টিফিকেট পেয়েছেন')} {formatLocalizedDate(data.training.certificate.issuedAt)}
            </p>
          )}
          <p className="text-[11px] text-slate-400">
            {L(
              'Shared since ' + formatLocalizedDate(data.sharedSince) + '. Only progress is shared, not what the patient wrote. The patient can stop sharing at any time.',
              formatLocalizedDate(data.sharedSince) + ' থেকে শেয়ার করা। শুধু অগ্রগতি শেয়ার হয়, রোগী কী লিখেছেন তা নয়। রোগী যেকোনো সময় শেয়ার বন্ধ করতে পারেন।'
            )}
          </p>
        </div>
      )}
    </div>
  );
};
