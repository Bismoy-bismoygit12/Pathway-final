'use client';

import React, { useState } from 'react';
import { Navigate, useNavigate } from '@/lib/router';
import { Shield, Lock, AlertCircle, ArrowRight, MailCheck } from '@/lib/icons';
import { useAuth } from '../../context/AuthContext';
import { OtpInput } from '../../components/common/OtpInput';
import { resendVerificationEmail, verifyAdminCode } from '../../services/auth';
import { FieldError } from '../../components/common/FieldError';
import { loginSchema, validateForm, type FieldErrors } from '../../lib/validation';

export const AdminLogin: React.FC = () => {
  const { currentUser, isAuthenticated, loginAdmin, setAuthenticatedUser } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  // New admins must enter the code emailed when the Super Admin added them
  const [needsCode, setNeedsCode] = useState(false);
  const [codeInfo, setCodeInfo] = useState('');
  const [otpKey, setOtpKey] = useState(0);

  if (isAuthenticated && currentUser?.role === 'admin') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const check = validateForm(loginSchema, { email, password });
    if (!check.ok) {
      setFieldErrors(check.errors);
      setError(check.firstError);
      return;
    }
    setFieldErrors({});
    setLoading(true);
    const res = await loginAdmin(email.trim(), password);
    setLoading(false);

    if (res.success && res.user?.role === 'admin') {
      navigate('/admin/dashboard', { replace: true });
    } else if (res.code === 'ADMIN_EMAIL_NOT_VERIFIED') {
      setNeedsCode(true);
      setCodeInfo(res.error || 'Enter the 6-digit verification code sent to your email.');
    } else {
      setError(res.error || 'Invalid administrator credentials.');
    }
  };

  const handleCode = async (code: string) => {
    if (loading) return;
    setError('');
    setLoading(true);
    const res = await verifyAdminCode(email.trim(), password, code);
    setLoading(false);
    if (res.success && res.user?.role === 'admin') {
      setAuthenticatedUser(res.user);
      navigate('/admin/dashboard', { replace: true });
      return;
    }
    setError(res.error || 'Incorrect code.');
    setOtpKey((k) => k + 1);
  };

  const handleResendCode = async () => {
    setError('');
    const res = await resendVerificationEmail(email.trim());
    if (res.success) {
      setCodeInfo('A new verification code has been sent to your email.');
    } else {
      setError(res.error || 'Unable to send a new code.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-6 shadow-2xl">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/40 text-blue-400 mx-auto flex items-center justify-center">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold">Pathway Admin Portal</h1>
          <p className="text-xs text-slate-400">Restricted Super Admin & Platform Administration</p>
        </div>

        {error && (
          <div className="p-3 rounded-2xl bg-rose-950/60 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {needsCode ? (
          <div className="space-y-4 text-xs text-center">
            <div className="w-10 h-10 rounded-full bg-blue-600/20 text-blue-300 mx-auto flex items-center justify-center">
              <MailCheck className="w-5 h-5" />
            </div>
            <p className="text-slate-300 leading-relaxed">
              {codeInfo} <span className="block mt-1">Code sent to <strong className="text-white break-all">{email.trim()}</strong></span>
            </p>
            <OtpInput key={otpKey} onComplete={handleCode} onResend={handleResendCode} isLocked={loading} />
            {loading && <p className="text-slate-400">Verifying...</p>}
            <button
              type="button"
              onClick={() => {
                setNeedsCode(false);
                setError('');
              }}
              className="text-slate-400 hover:underline"
            >
              Back to sign in
            </button>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-300 uppercase tracking-wider mb-1">
              Administrator Email
            </label>
            <input aria-invalid={!!fieldErrors.email}
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@pathway.health"
              className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <FieldError message={fieldErrors.email} />
          </div>

          <div>
            <label className="block font-semibold text-slate-300 uppercase tracking-wider mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            <Lock className="w-4 h-4" />
            <span>{loading ? 'Authenticating...' : 'Sign In to Admin Panel'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
        )}
      </div>
    </div>
  );
};
