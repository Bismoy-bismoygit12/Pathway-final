'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Star } from '@/lib/icons';
import { api } from '../../services/api';

interface AdminReview {
  id: string;
  doctorId: string;
  doctorName: string;
  rating: number;
  comment: string;
  status: 'published' | 'hidden';
  createdAt: string;
}

/** Reviews patients left after a completed session. Admins can hide one; they never see who wrote it. */
export const AdminReviews: React.FC = () => {
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    const res = await api.get('/admin/reviews');
    if (res.success && Array.isArray(res.data?.reviews)) {
      setReviews(res.data.reviews);
      setError('');
    } else {
      setError(res.error || 'Failed to load reviews.');
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const setStatus = async (review: AdminReview, status: AdminReview['status']) => {
    setBusyId(review.id);
    const res = await api.patch(`/admin/reviews/${review.id}`, { status });
    setBusyId(null);
    if (res.success) setReviews((list) => list.map((r) => (r.id === review.id ? { ...r, status } : r)));
    else setError(res.error || 'Failed to update the review.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <Star className="w-6 h-6 text-blue-600" />
          <span>Doctor Reviews</span>
        </h1>
        <p className="text-xs text-slate-500">
          Left by patients after a completed session. Reviews are public without the patient&apos;s name. Hide one if it
          names a person, shares private details or is abusive.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="p-8 text-xs text-slate-500">Loading reviews...</div>
      ) : reviews.length === 0 && !error ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-500">
          No reviews yet.
        </div>
      ) : (
        <ul className="space-y-3">
          {reviews.map((review) => (
            <li
              key={review.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-bold">{review.doctorName}</span>
                  <span className="flex items-center gap-0.5" aria-label={`${review.rating} out of 5`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} weight="fill" className={`w-3.5 h-3.5 ${star <= review.rating ? 'text-amber-400' : 'text-slate-300 dark:text-slate-700'}`} />
                    ))}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                      review.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {review.status}
                  </span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words">
                  {review.comment || <span className="text-slate-400">No written comment.</span>}
                </p>
                <p className="text-[11px] text-slate-400">{new Date(review.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
              </div>
              <button
                type="button"
                disabled={busyId === review.id}
                onClick={() => setStatus(review, review.status === 'published' ? 'hidden' : 'published')}
                className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold disabled:opacity-50"
              >
                {review.status === 'published' ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                {review.status === 'published' ? 'Hide from public' : 'Show again'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
