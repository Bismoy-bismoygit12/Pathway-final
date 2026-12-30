'use client';

import React, { useState } from 'react';
import { Link } from '@/lib/router';
import { KeyRound, ArrowRight, CheckCircle2 } from '@/lib/icons';
import { requestPasswordReset } from '../services/auth';
import { FieldError } from '../components/common/FieldError';
import { forgotPasswordSchema, validateForm } from '../lib/validation';

export const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sentMessage, setSentMessage] = useState('');
  const [emailError, setEmailError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateForm(forgotPasswordSchema, { email });
    if (!check.ok) {
      setEmailError(check.errors.email || check.firstError);
      return;
    }
    setEmailError('');
    setLoading(true);
    const res = await requestPasswordReset(email.trim());
    setLoading(false);
    setSentMessage(
      res.data?.message || 'If an account exists for that email address, a password reset link has been sent.'
    );
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-8 space-y-6 shadow-lg">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 mx-auto flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold">Reset Your Password</h1>
          <p className="text-xs text-slate-500">Enter your email address to receive a single-use reset link.</p>
        </div>

        {sentMessage ? (
          <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 text-xs text-blue-900 dark:text-blue-200 space-y-3 text-center">
            <CheckCircle2 className="w-6 h-6 text-blue-600 mx-auto" />
            <p>{sentMessage}</p>
            <Link to="/login" className="inline-block font-semibold underline">
              Back to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase mb-1">Email Address</label>
              <input aria-invalid={!!emailError}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full p-3 rounded-2xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
              <FieldError message={emailError} />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-2xl bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-2"
            >
              <span>{loading ? 'Sending...' : 'Send Reset Link'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
