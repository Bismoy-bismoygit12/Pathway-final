'use client';

import React, { useState } from 'react';
import { Link, useSearchParams } from '@/lib/router';
import { CheckCircle2, AlertCircle } from '@/lib/icons';
import { resetPasswordWithToken } from '../services/auth';
import { FieldError } from '../components/common/FieldError';
import { resetPasswordSchema, validateForm, type FieldErrors } from '../lib/validation';

export const ResetPassword: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!token) {
      setError('Missing reset token.');
      return;
    }
    const check = validateForm(resetPasswordSchema, { password, confirmPassword: confirm });
    if (!check.ok) {
      setFieldErrors(check.errors);
      setError(check.firstError);
      return;
    }
    setFieldErrors({});
    const res = await resetPasswordWithToken({ token, password, password_confirm: confirm });
    if (res.success) {
      setDone(true);
    } else {
      setError(res.error || 'Failed to reset password.');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-8 space-y-5 shadow-lg">
        <h1 className="text-xl font-bold text-center">Set a New Password</h1>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {done ? (
          <div className="text-center space-y-3 text-xs">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <p>Your password has been updated.</p>
            <Link to="/login" className="inline-block px-5 py-2.5 rounded-xl bg-blue-700 text-white font-semibold">
              Sign In Now
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="font-semibold block mb-1">New Password (min 8 chars)</label>
              <input aria-invalid={!!fieldErrors.password} type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-3 rounded-xl border dark:border-slate-700" />
              <FieldError message={fieldErrors.password} />
            </div>
            <div>
              <label className="font-semibold block mb-1">Confirm New Password</label>
              <input aria-invalid={!!fieldErrors.confirmPassword} type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className="w-full p-3 rounded-xl border dark:border-slate-700" />
              <FieldError message={fieldErrors.confirmPassword} />
            </div>
            <button type="submit" className="w-full py-3 rounded-xl bg-blue-700 text-white font-semibold">
              Update Password
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
