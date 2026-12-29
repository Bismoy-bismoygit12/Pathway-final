'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from '@/lib/router';
import { CheckCircle2, AlertCircle, MailCheck, Loader2 } from '@/lib/icons';
import { verifyEmailToken, verifyEmailCode, resendVerificationEmail } from '../services/auth';
import { useAuth } from '../context/AuthContext';
import { OtpInput } from '../components/common/OtpInput';
import { forgotPasswordSchema, validateForm } from '../lib/validation';

// Email verification with the 6-digit code (OTP) sent at signup.
// Old emails that still carry a ?token= link keep working.
export const VerifyEmail: React.FC = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const token = searchParams.get('token') || '';
  const initialEmail = (searchParams.get('email') || '').trim().toLowerCase();
  const introMessage = (location.state as { message?: string } | null)?.message || '';
  const { setAuthenticatedUser } = useAuth();
  const attemptedTokenRef = useRef<string | null>(null);

  const [status, setStatus] = useState<'idle' | 'verifying' | 'success' | 'error'>(token ? 'verifying' : 'idle');
  const [message, setMessage] = useState('');
  const [verifiedRole, setVerifiedRole] = useState<'patient' | 'doctor' | 'admin' | null>(null);

  const [email, setEmail] = useState(initialEmail);
  const [emailLocked, setEmailLocked] = useState(Boolean(initialEmail));
  const [otpError, setOtpError] = useState('');
  const [needsNewCode, setNeedsNewCode] = useState(false);
  const [otpKey, setOtpKey] = useState(0);
  const [info, setInfo] = useState(introMessage);

  // Legacy link verification
  useEffect(() => {
    if (!token || attemptedTokenRef.current === token) return;
    attemptedTokenRef.current = token;
    setStatus('verifying');
    verifyEmailToken(token).then((res) => {
      if (res.success && res.user) {
        setAuthenticatedUser(res.user);
        setVerifiedRole(res.user.role);
        setMessage(res.message || 'Your email has been verified.');
        setStatus('success');
      } else {
        setMessage(res.error || 'Verification link is invalid or expired. Request a new code below.');
        setStatus('error');
      }
    });
  }, [token, setAuthenticatedUser]);

  const confirmEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateForm(forgotPasswordSchema, { email });
    if (!check.ok) {
      setOtpError(check.firstError);
      return;
    }
    setOtpError('');
    setEmail(email.trim().toLowerCase());
    setEmailLocked(true);
  };

  const handleCode = async (code: string) => {
    if (status === 'verifying') return;
    setOtpError('');
    setInfo('');
    setStatus('verifying');
    const res = await verifyEmailCode(email, code);
    if (res.success && res.user) {
      setAuthenticatedUser(res.user);
      setVerifiedRole(res.user.role);
      setMessage(res.message || 'Your email has been verified.');
      setStatus('success');
      return;
    }
    setStatus('idle');
    setOtpError(res.error || 'Incorrect code.');
    if (res.code === 'OTP_LOCKED' || res.code === 'OTP_EXPIRED' || res.code === 'OTP_NOT_FOUND') {
      setNeedsNewCode(true);
    }
    // Clear the boxes so the user can type again
    setOtpKey((k) => k + 1);
  };

  const handleResend = async () => {
    setOtpError('');
    const res = await resendVerificationEmail(email);
    if (res.success) {
      setNeedsNewCode(false);
      setInfo(res.data?.message || 'A new verification code has been sent. Please check your inbox.');
    } else {
      setOtpError(res.error || 'Unable to send a new code.');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-8 text-center space-y-5 shadow-lg">
        {status === 'success' ? (
          <>
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-extrabold">Email Verified!</h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>
            <Link
              to={verifiedRole === 'doctor' ? '/dashboard/doctor' : '/dashboard/patient'}
              className="inline-block px-6 py-3 rounded-2xl bg-blue-700 text-white text-xs font-semibold"
            >
              Continue to Dashboard
            </Link>
          </>
        ) : token && status === 'verifying' ? (
          <>
            <Loader2 className="w-10 h-10 text-blue-600 mx-auto animate-spin" />
            <h1 className="text-xl font-bold">Verifying Your Email...</h1>
          </>
        ) : (
          <>
            <div className="w-14 h-14 rounded-full bg-blue-100 text-blue-700 mx-auto flex items-center justify-center">
              {status === 'error' ? <AlertCircle className="w-8 h-8 text-rose-600" /> : <MailCheck className="w-8 h-8" />}
            </div>
            <h1 className="text-xl font-bold">Verify Your Email</h1>
            {status === 'error' && message && <p className="text-xs text-rose-600">{message}</p>}

            {!emailLocked ? (
              <form onSubmit={confirmEmail} className="space-y-3 text-left pt-2">
                <label className="text-xs font-semibold block">Enter your registered email address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full p-3 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                />
                {otpError && <p className="text-xs text-rose-600">{otpError}</p>}
                <button type="submit" className="w-full py-3 rounded-xl bg-blue-700 text-white text-xs font-semibold">
                  Continue
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Enter the 6-digit code we sent to <strong className="break-all">{email}</strong>.
                </p>
                {info && (
                  <p className="text-xs text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-xl p-2.5">
                    {info}
                  </p>
                )}
                <OtpInput
                  key={otpKey}
                  onComplete={handleCode}
                  onResend={handleResend}
                  error={otpError}
                  isLocked={status === 'verifying'}
                />
                {status === 'verifying' && <Loader2 className="w-5 h-5 text-blue-600 mx-auto animate-spin" />}
                {needsNewCode && (
                  <button
                    type="button"
                    onClick={handleResend}
                    className="w-full py-2.5 rounded-xl bg-blue-700 text-white text-xs font-semibold"
                  >
                    Send a new code
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEmailLocked(false);
                    setOtpError('');
                    setInfo('');
                  }}
                  className="text-xs text-slate-500 hover:underline"
                >
                  Use a different email
                </button>
              </div>
            )}

            <Link to="/login" className="block text-xs text-slate-500 hover:underline pt-2">
              Back to Login
            </Link>
          </>
        )}
      </div>
    </div>
  );
};
