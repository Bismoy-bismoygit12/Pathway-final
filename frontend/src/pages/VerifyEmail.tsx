import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, MailCheck, Loader2 } from 'lucide-react';
import { verifyEmailToken, resendVerificationEmail } from '../services/auth';
import { useAuth } from '../context/AuthContext';
import { forgotPasswordSchema, validateForm } from '../lib/validation';

export const VerifyEmail: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const { setAuthenticatedUser } = useAuth();
  const attemptedTokenRef = useRef<string | null>(null);

  const [status, setStatus] = useState<'idle' | 'verifying' | 'success' | 'error'>(token ? 'verifying' : 'idle');
  const [message, setMessage] = useState('');
  const [verifiedRole, setVerifiedRole] = useState<'patient' | 'doctor' | 'admin' | null>(null);

  const [resendEmail, setResendEmail] = useState('');
  const [resendFeedback, setResendFeedback] = useState('');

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
        setMessage(res.error || 'Verification link is invalid or expired.');
        setStatus('error');
      }
    });
  }, [token, setAuthenticatedUser]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateForm(forgotPasswordSchema, { email: resendEmail });
    if (!check.ok) {
      setResendFeedback(check.firstError);
      return;
    }
    const res = await resendVerificationEmail(resendEmail.trim());
    setResendFeedback(
      res.success
        ? res.data?.message || 'Verification email requested.'
        : res.error || 'Unable to send verification email.'
    );
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-8 text-center space-y-5 shadow-lg">
        {status === 'verifying' && (
          <>
            <Loader2 className="w-10 h-10 text-blue-600 mx-auto animate-spin" />
            <h1 className="text-xl font-bold">Verifying Your Email...</h1>
          </>
        )}

        {status === 'success' && (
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
        )}

        {(status === 'error' || status === 'idle') && (
          <>
            <div className="w-14 h-14 rounded-full bg-blue-100 text-blue-700 mx-auto flex items-center justify-center">
              {status === 'error' ? <AlertCircle className="w-8 h-8 text-rose-600" /> : <MailCheck className="w-8 h-8" />}
            </div>
            <h1 className="text-xl font-bold">
              {status === 'error' ? 'Verification Link Issue' : 'Resend Verification Email'}
            </h1>
            {message && <p className="text-xs text-rose-600">{message}</p>}

            <form onSubmit={handleResend} className="space-y-3 text-left pt-2">
              <label className="text-xs font-semibold block">Enter your registered email address</label>
              <input
                type="email"
                required
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full p-3 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
              />
              <button type="submit" className="w-full py-3 rounded-xl bg-blue-700 text-white text-xs font-semibold">
                Send Verification Link
              </button>
            </form>

            {resendFeedback && (
              <p className="text-xs text-blue-700 dark:text-blue-300">{resendFeedback}</p>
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
