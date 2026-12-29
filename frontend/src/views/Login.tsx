'use client';

import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from '@/lib/router';
import {
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  MailCheck,
  CheckCircle2
} from '@/lib/icons';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { LogoMark } from '../components/common/Logo';
import { FieldError } from '../components/common/FieldError';
import { loginSchema, validateForm, type FieldErrors } from '../lib/validation';
import { fetchEmailVerificationConfig, resendVerificationEmail } from '../services/auth';

export const Login: React.FC = () => {
  const { language, t } = useLanguage();
  const isBn = language === 'bn';
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isPublicComputer, setIsPublicComputer] = useState(false);

  const [emailVerificationRequired, setEmailVerificationRequired] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (new URLSearchParams(location.search).get('suspended') === '1') {
      setErrorMsg('Your account has been suspended. Please contact support.');
    }
  }, [location.search]);

  useEffect(() => {
    let active = true;
    fetchEmailVerificationConfig().then((required) => {
      if (active) setEmailVerificationRequired(required);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setResendMessage('');
    setNeedsVerification(false);

    if (!email.trim() || !password) {
      setErrorMsg(isBn ? 'ইমেইল এবং পাসওয়ার্ড দিন।' : 'Please enter your email and password.');
      return;
    }
    const check = validateForm(loginSchema, { email, password });
    if (!check.ok) {
      setFieldErrors(check.errors);
      setErrorMsg(check.firstError);
      return;
    }
    setFieldErrors({});

    setLoading(true);
    const res = await login(email.trim(), password, isPublicComputer);
    setLoading(false);

    if (res.success && res.user) {
      const from = (location.state as any)?.from?.pathname;
      if (from && !from.startsWith('/admin')) {
        navigate(from, { replace: true });
      } else if (res.user.role === 'doctor') {
        navigate('/dashboard/doctor', { replace: true });
      } else {
        navigate('/dashboard/patient', { replace: true });
      }
    } else {
      if (res.code === 'EMAIL_NOT_VERIFIED' && !emailVerificationRequired) {
        setErrorMsg(t('auth.wrongPasswordError'));
        return;
      }
      setErrorMsg(res.error || t('auth.wrongPasswordError'));
      if (emailVerificationRequired && res.code === 'EMAIL_NOT_VERIFIED') {
        setNeedsVerification(true);
      }
    }
  };

  const handleResend = async () => {
    if (!emailVerificationRequired || !email.trim()) return;
    const res = await resendVerificationEmail(email.trim());
    if (res.success) {
      setResendMessage(res.data?.message || 'A new verification code has been sent. Please check your inbox.');
    } else {
      setErrorMsg(res.error || 'Unable to send verification email.');
      setResendMessage('');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-12 sm:py-20">
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 sm:p-9 shadow-lg space-y-6">
        <div className="text-center space-y-2">
          <LogoMark className="w-12 h-12 mx-auto text-stone-900 dark:text-white" title="Pathway" />
          <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
            {t('auth.loginTitle')}
          </h1>
          <p className="text-xs text-stone-500">
            Sign in to your Patient or Doctor account
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl text-xs bg-amber-50 text-amber-900 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-200 space-y-2">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed">{errorMsg}</div>
            </div>
            {emailVerificationRequired && needsVerification && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <Link
                  to={`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-blue-700 dark:text-blue-300 underline"
                >
                  <MailCheck className="w-3.5 h-3.5" />
                  <span>Enter verification code</span>
                </Link>
                <button
                  type="button"
                  onClick={handleResend}
                  className="font-semibold text-blue-700 dark:text-blue-300 underline"
                >
                  Send a new code
                </button>
              </div>
            )}
          </div>
        )}

        {emailVerificationRequired && resendMessage && (
          <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 text-xs text-blue-800 dark:text-blue-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{resendMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <input aria-invalid={!!fieldErrors.email}
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-2xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-slate-900 px-4 py-3 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <FieldError message={fieldErrors.email} />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                {t('auth.password')}
              </label>
              <Link to="/forgot-password" className="text-xs text-blue-700 dark:text-blue-400 hover:underline font-medium">
                {t('auth.forgotPassword')}
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-2xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-slate-900 px-4 py-3 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3.5 text-stone-400 hover:text-stone-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-start gap-2 cursor-pointer text-xs text-stone-600 dark:text-stone-300 pt-1">
            <input
              type="checkbox"
              checked={isPublicComputer}
              onChange={(e) => setIsPublicComputer(e.target.checked)}
              className="w-4 h-4 rounded text-blue-600 mt-0.5"
            />
            <span>{t('auth.publicComputer')}</span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs sm:text-sm shadow-md transition flex items-center justify-center gap-2 disabled:opacity-40"
          >
            <span>{loading ? 'Signing in...' : t('nav.login')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="space-y-2 text-center pt-3 border-t border-stone-100 dark:border-stone-800 text-xs text-stone-500">
          <div>
            <span>{t('auth.noAccount')} </span>
            <Link to="/register" className="font-semibold text-blue-700 dark:text-blue-400 hover:underline">
              Create Patient Account
            </Link>
          </div>
          <div>
            <span>Are you a psychiatrist? </span>
            <Link to="/register/doctor" className="font-semibold text-blue-700 dark:text-blue-400 hover:underline">
              Apply as a Doctor
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
