'use client';

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from '@/lib/router';
import { ArrowRight, Eye, EyeOff, MailCheck, AlertCircle, ShieldCheck, CheckCircle2 } from '@/lib/icons';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { LogoMark } from '../components/common/Logo';
import { fetchEmailVerificationConfig } from '../services/auth';
import { PasswordMeter } from '../components/common/PasswordMeter';
import { FieldError } from '../components/common/FieldError';
import { sanitizePhoneInput, signUpSchema, validateForm, type FieldErrors } from '../lib/validation';

export const SignUp: React.FC = () => {
  const { t } = useLanguage();
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isOver18, setIsOver18] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [emailVerificationRequired, setEmailVerificationRequired] = useState(true);
  const [submittedRequiresVerification, setSubmittedRequiresVerification] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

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

    const check = validateForm(signUpSchema, { fullName, email, phone: phone.trim(), city, password, confirmPassword });
    if (!check.ok) {
      setFieldErrors(check.errors);
      setErrorMsg(check.firstError);
      return;
    }
    setFieldErrors({});
    if (!isOver18 || !agreedTerms) {
      setErrorMsg('Please confirm you are 18+ and accept the Terms & Privacy Policy.');
      return;
    }

    setLoading(true);
    const res = await register({
      full_name: check.data.fullName,
      email: check.data.email.toLowerCase(),
      phone: check.data.phone || undefined,
      city: check.data.city || undefined,
      password,
      password_confirm: confirmPassword,
    });
    setLoading(false);

    if (res.success) {
      const reqVerify = res.requiresEmailVerification !== false && emailVerificationRequired;
      if (reqVerify) {
        // Go straight to the code entry screen
        const registeredEmail = check.data.email.toLowerCase();
        navigate(`/verify-email?email=${encodeURIComponent(registeredEmail)}`, {
          state: { message: res.message || 'Account created! We sent a 6-digit verification code to your email.' },
        });
        return;
      }
      setSubmittedRequiresVerification(reqVerify);
      setSuccessMsg(
        res.message ||
          (reqVerify
            ? 'Account created! Please check your email inbox to verify your email address.'
            : 'Account created successfully! You can sign in right away.')
      );
    } else {
      setErrorMsg(res.error || 'Registration failed.');
    }
  };

  if (successMsg) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-8 text-center space-y-5 shadow-lg">
          <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 mx-auto flex items-center justify-center">
            {submittedRequiresVerification ? <MailCheck className="w-8 h-8" /> : <CheckCircle2 className="w-8 h-8" />}
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {submittedRequiresVerification ? 'Check Your Email Inbox' : 'Account Created'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {successMsg}
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/login" className="px-6 py-3 rounded-2xl bg-blue-700 text-white text-xs font-semibold">
              Go to Login
            </Link>
            {submittedRequiresVerification && (
              <Link to="/verify-email" className="px-6 py-3 rounded-2xl border border-slate-300 text-xs font-semibold">
                Enter Verification Code
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 sm:p-9 shadow-lg space-y-6">
        <div className="text-center space-y-2">
          <LogoMark className="w-12 h-12 mx-auto text-stone-900 dark:text-white" title="Pathway" />
          <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
            Create Your Patient Account
          </h1>
          <p className="text-xs text-stone-500">
            Private, encrypted, and verified via email before dashboard access.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 rounded-2xl text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Full Name *</label>
            <input aria-invalid={!!fieldErrors.fullName}
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your name or preferred display name"
              className="w-full rounded-2xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-slate-900 px-4 py-3 text-sm"
            />
            <FieldError message={fieldErrors.fullName} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Email Address *</label>
              <input aria-invalid={!!fieldErrors.email}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-2xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-slate-900 px-4 py-3 text-sm"
              />
              <FieldError message={fieldErrors.email} />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Phone (Optional)</label>
              <input aria-invalid={!!fieldErrors.phone} inputMode="numeric" maxLength={11}
                type="tel"
                value={phone}
                onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
                placeholder="017XXXXXXXX"
                className="w-full rounded-2xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-slate-900 px-4 py-3 text-sm"
              />
              <FieldError message={fieldErrors.phone} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1">City (Optional)</label>
            <input aria-invalid={!!fieldErrors.city}
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Dhaka"
              className="w-full rounded-2xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-slate-900 px-4 py-3 text-sm"
            />
            <FieldError message={fieldErrors.city} />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Password *</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-2xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-slate-900 px-4 py-3 text-sm pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3.5 text-stone-400"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <PasswordMeter password={password} />
            <FieldError message={fieldErrors.password} />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1">Confirm Password *</label>
            <input aria-invalid={!!fieldErrors.confirmPassword}
              type={showPassword ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-2xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-slate-900 px-4 py-3 text-sm"
            />
            <FieldError message={fieldErrors.confirmPassword} />
          </div>

          <div className="space-y-2.5 pt-1 text-xs">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={isOver18}
                onChange={(e) => setIsOver18(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 mt-0.5"
              />
              <span>{t('auth.ageCheck')} *</span>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={agreedTerms}
                onChange={(e) => setAgreedTerms(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 mt-0.5"
              />
              <span>
                I agree to the{' '}
                <Link to="/terms" className="text-blue-700 underline">Terms of Service</Link> and{' '}
                <Link to="/privacy" className="text-blue-700 underline">Privacy Policy</Link>. *
              </span>
            </label>
          </div>

          {emailVerificationRequired && (
            <div className="p-3 bg-blue-50/60 dark:bg-blue-950/20 border border-blue-100 rounded-2xl flex items-center gap-2 text-xs text-blue-800 dark:text-blue-200">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>We will email you a 6-digit verification code to confirm your email address.</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm shadow-md transition flex items-center justify-center gap-2 disabled:opacity-40"
          >
            <span>{loading ? 'Creating account...' : 'Create Account'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center pt-2 border-t border-stone-100 dark:border-stone-800 text-xs text-stone-500 space-y-1">
          <div>
            Already registered? <Link to="/login" className="font-semibold text-blue-700 hover:underline">Log In</Link>
          </div>
          <div>
            Are you a psychiatrist or doctor?{' '}
            <Link to="/register/doctor" className="font-semibold text-blue-700 hover:underline">
              Register as a Doctor
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
