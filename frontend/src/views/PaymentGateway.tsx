'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useNavigate } from '@/lib/router';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  fetchPaymentConfig,
  submitManualPayment,
  startBkashCheckout,
  PublicPaymentConfig,
  PublicPaymentMethod,
  PaymentTarget,
} from '../services/payments';
import { fetchAppointmentsFromBackend } from '../services/appointments';
import { ShieldCheck, CheckCircle2, AlertCircle, ArrowLeft, Clock, Copy, XCircle } from '@/lib/icons';
import { FieldError } from '../components/common/FieldError';
import { manualPaymentSchema, sanitizePhoneInput, validateForm, type FieldErrors } from '../lib/validation';

type Result = 'success' | 'pending' | 'failed' | 'cancelled' | null;

const ACCOUNT_HINT: Record<string, { en: string; bn: string }> = {
  personal: { en: 'Use "Send Money"', bn: '"সেন্ড মানি" ব্যবহার করুন' },
  agent: { en: 'Use "Cash Out"', bn: '"ক্যাশ আউট" ব্যবহার করুন' },
  merchant: { en: 'Use "Payment"', bn: '"পেমেন্ট" অপশন ব্যবহার করুন' },
};

export const PaymentGatewayPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const { language, formatBDT } = useLanguage();
  const bn = language === 'bn';

  const type = searchParams.get('type') === 'appointment' ? 'appointment' : 'subscription';
  const appointmentId = searchParams.get('appointmentId') || '';
  const planIdParam = searchParams.get('plan') || searchParams.get('cycle') || '';
  const initialResult = (searchParams.get('result') as Result) || null;
  const returnedRef = searchParams.get('ref') || '';

  const [config, setConfig] = useState<PublicPaymentConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [appointmentFee, setAppointmentFee] = useState<number | null>(null);
  const [selected, setSelected] = useState<PublicPaymentMethod | null>(null);
  const [trxId, setTrxId] = useState('');
  const [payerNumber, setPayerNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result>(initialResult);
  const [reference, setReference] = useState(returnedRef);
  const [copied, setCopied] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    let alive = true;
    (async () => {
      const cfg = await fetchPaymentConfig();
      if (!alive) return;
      setConfig(cfg);
      const preferred = searchParams.get('method');
      const methods = (cfg?.methods || []).filter((m) => type === 'appointment' || m.id !== 'cash');
      setSelected(methods.find((m) => m.id === preferred) || methods[0] || null);
      if (type === 'appointment' && appointmentId) {
        const list = await fetchAppointmentsFromBackend().catch(() => []);
        const apt = (list || []).find((a: any) => a.id === appointmentId || String(a.numericId) === appointmentId);
        if (alive && apt) setAppointmentFee(Number(apt.feeBDT) || null);
      }
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (initialResult === 'success') refreshUser();
  }, [initialResult, refreshUser]);

  const plan = useMemo(() => {
    const plans = config?.subscriptionPlans || [];
    return plans.find((p) => p.id === planIdParam) || plans[0] || null;
  }, [config, planIdParam]);

  const amount = type === 'subscription' ? plan?.priceBdt ?? 0 : appointmentFee ?? 0;
  const methods = (config?.methods || []).filter((m) => type === 'appointment' || m.id !== 'cash');

  const target: PaymentTarget =
    type === 'subscription'
      ? { purpose: 'subscription', planId: plan?.id }
      : { purpose: 'consultation', appointmentId };

  const doneHref = type === 'appointment' ? '/visits' : '/subscription';

  const copyNumber = async (num: string) => {
    try {
      await navigator.clipboard.writeText(num);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  const handleSubmit = async () => {
    if (!selected) return;
    setError('');

    if (selected.mode === 'api' && selected.id === 'bkash') {
      setSubmitting(true);
      const res = await startBkashCheckout(target);
      setSubmitting(false);
      if (res.success && res.data?.bkashURL) {
        window.location.href = res.data.bkashURL;
        return;
      }
      setError(res.error || (bn ? 'বিকাশ পেমেন্ট শুরু করা যায়নি।' : 'Could not start bKash payment.'));
      return;
    }

    if (selected.id !== 'cash') {
      const check = validateForm(manualPaymentSchema, { transactionId: trxId, payerNumber });
      if (!check.ok) {
        setFieldErrors(check.errors);
        if (check.errors.transactionId) {
          setError(bn ? 'এসএমএস থেকে সঠিক ট্রানজ্যাকশন আইডি (TrxID) দিন।' : check.errors.transactionId);
        } else {
          setError(bn ? 'যে নম্বর থেকে টাকা পাঠিয়েছেন সেটি দিন (১১ সংখ্যা)।' : check.firstError);
        }
        return;
      }
    }
    setFieldErrors({});

    setSubmitting(true);
    const res = await submitManualPayment(target, selected.id, trxId.trim().toUpperCase(), payerNumber.replace(/[\s-]/g, ''));
    setSubmitting(false);
    if (!res.success) {
      setError(res.error || (bn ? 'পেমেন্ট জমা দেওয়া যায়নি।' : 'Could not submit payment.'));
      return;
    }
    setReference(res.data?.referenceId || trxId);
    setResult('pending');
  };

  const header = (
    <div className="bg-stone-900 text-white p-6">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-5 h-5 text-blue-400" />
        <span className="text-xs font-semibold uppercase tracking-wider text-stone-300">
          {bn ? 'নিরাপদ পেমেন্ট' : 'Secure Payment'}
        </span>
      </div>
      <p className="mt-4 text-xs text-stone-400">
        {type === 'subscription'
          ? bn
            ? `প্রিমিয়াম মেম্বারশিপ${plan ? ` (${plan.labelBn})` : ''}`
            : `Premium Membership${plan ? ` (${plan.labelEn})` : ''}`
          : bn
            ? 'পরামর্শ ফি'
            : 'Consultation Fee'}
      </p>
      <h1 className="text-2xl font-black mt-0.5">{amount > 0 ? formatBDT(amount) : '...'}</h1>
    </div>
  );

  const resultView = (() => {
    if (!result) return null;
    const map = {
      success: {
        icon: <CheckCircle2 className="w-8 h-8" />,
        color: 'bg-emerald-100 text-emerald-700',
        title: bn ? 'পেমেন্ট সফল হয়েছে!' : 'Payment successful!',
        body: bn ? 'আপনার পেমেন্ট নিশ্চিত করা হয়েছে।' : 'Your payment is confirmed.',
      },
      pending: {
        icon: <Clock className="w-8 h-8" />,
        color: 'bg-amber-100 text-amber-700',
        title: bn ? 'যাচাইয়ের অপেক্ষায়' : 'Waiting for verification',
        body:
          selected?.id === 'cash'
            ? bn
              ? 'ভিজিটের দিন ক্লিনিকে ফি পরিশোধ করুন।'
              : 'Please pay the fee at the clinic on the day of your visit.'
            : bn
              ? 'আমরা আপনার ট্রানজ্যাকশন যাচাই করে নিশ্চিত করব। সাধারণত কয়েক ঘণ্টার মধ্যে হয়ে যায়।'
              : 'We will check your transaction and confirm it, usually within a few hours. You will get a notification.',
      },
      failed: {
        icon: <XCircle className="w-8 h-8" />,
        color: 'bg-rose-100 text-rose-700',
        title: bn ? 'পেমেন্ট সম্পন্ন হয়নি' : 'Payment was not completed',
        body: bn ? 'কোনো টাকা কাটা হলে সাপোর্টে যোগাযোগ করুন।' : 'If money was deducted, please contact support with your TrxID.',
      },
      cancelled: {
        icon: <XCircle className="w-8 h-8" />,
        color: 'bg-stone-100 text-stone-700',
        title: bn ? 'পেমেন্ট বাতিল করা হয়েছে' : 'Payment cancelled',
        body: bn ? 'আপনি চাইলে আবার চেষ্টা করতে পারেন।' : 'You can try again whenever you are ready.',
      },
    }[result];
    return (
      <div className="py-8 text-center space-y-4">
        <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto ${map.color}`}>{map.icon}</div>
        <div>
          <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">{map.title}</h3>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">{map.body}</p>
        </div>
        {reference && (
          <div className="p-3 bg-stone-50 dark:bg-stone-800/60 rounded-xl text-xs font-mono text-stone-600 dark:text-stone-400">
            Ref: {reference}
          </div>
        )}
        <button
          type="button"
          onClick={() => navigate(result === 'failed' || result === 'cancelled' ? -1 as any : doneHref)}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl"
        >
          {result === 'failed' || result === 'cancelled'
            ? bn ? 'আবার চেষ্টা করুন' : 'Try again'
            : type === 'appointment'
              ? bn ? 'আমার ভিজিট' : 'Go to My Visits'
              : bn ? 'মেম্বারশিপ পেজে যান' : 'Back to Membership'}
        </button>
      </div>
    );
  })();

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-8 px-4">
      <div className="max-w-md w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl shadow-xl overflow-hidden">
        {!result && header}
        <div className="p-6">
          {result ? (
            resultView
          ) : loading ? (
            <div className="py-12 text-center text-sm text-stone-500">{bn ? 'লোড হচ্ছে...' : 'Loading payment options...'}</div>
          ) : methods.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <AlertCircle className="w-8 h-8 text-amber-600 mx-auto" />
              <p className="text-sm text-stone-700 dark:text-stone-300">
                {bn
                  ? 'অনলাইন পেমেন্ট এখনো চালু হয়নি। অনুগ্রহ করে পরে চেষ্টা করুন বা সাপোর্টে যোগাযোগ করুন।'
                  : 'Online payment is not set up yet. Please try again later or contact support.'}
              </p>
            </div>
          ) : type === 'appointment' && !appointmentFee ? (
            <div className="py-8 text-center text-sm text-stone-600">
              {bn ? 'অ্যাপয়েন্টমেন্ট পাওয়া যায়নি।' : 'Appointment not found.'}
            </div>
          ) : (
            <div className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500">
                {bn ? 'পেমেন্ট মাধ্যম বেছে নিন' : 'Select payment method'}
              </label>
              <div className={`grid gap-2 ${methods.length >= 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                {methods.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelected(m);
                      setError('');
                    }}
                    className={`p-3 rounded-2xl border text-center text-xs font-medium transition-all ${
                      selected?.id === m.id
                        ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30 font-bold'
                        : 'border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    {m.displayName}
                  </button>
                ))}
              </div>

              {selected && selected.id === 'cash' && (
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  {(bn ? selected.instructionsBn : selected.instructionsEn) ||
                    (bn ? 'ভিজিটের দিন ক্লিনিকে ফি পরিশোধ করুন।' : 'Pay the consultation fee at the clinic on your visit day.')}
                </p>
              )}

              {selected && selected.id !== 'cash' && selected.mode === 'api' && (
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  {bn
                    ? 'আপনাকে বিকাশের নিরাপদ পেজে নিয়ে যাওয়া হবে। সেখানে নম্বর, OTP ও পিন দিয়ে পেমেন্ট করুন।'
                    : 'You will be taken to the secure bKash page to enter your number, OTP and PIN.'}
                </p>
              )}

              {selected && selected.id !== 'cash' && selected.mode === 'manual' && (
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-xs space-y-2">
                    <p className="font-semibold text-stone-800 dark:text-stone-200">
                      {bn
                        ? `১. ${selected.displayName} অ্যাপ থেকে ${formatBDT(amount)} পাঠান`
                        : `1. Send ${formatBDT(amount)} with the ${selected.displayName} app`}
                    </p>
                    <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white dark:bg-stone-900 border">
                      <span className="font-mono text-base font-bold tracking-wider">{selected.merchantNumber}</span>
                      <button
                        type="button"
                        onClick={() => copyNumber(selected.merchantNumber)}
                        className="text-[11px] px-2 py-1 rounded-lg border flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" /> {copied ? (bn ? 'কপি হয়েছে' : 'Copied') : bn ? 'কপি' : 'Copy'}
                      </button>
                    </div>
                    {selected.accountType && ACCOUNT_HINT[selected.accountType] && (
                      <p className="text-stone-600 dark:text-stone-400">
                        {bn ? ACCOUNT_HINT[selected.accountType].bn : ACCOUNT_HINT[selected.accountType].en}
                      </p>
                    )}
                    {(bn ? selected.instructionsBn : selected.instructionsEn) && (
                      <p className="text-stone-600 dark:text-stone-400 whitespace-pre-line">
                        {bn ? selected.instructionsBn : selected.instructionsEn}
                      </p>
                    )}
                    <p className="font-semibold text-stone-800 dark:text-stone-200 pt-1">
                      {bn ? '২. নিচে ট্রানজ্যাকশন আইডি ও আপনার নম্বর দিন' : '2. Enter the Transaction ID and your number below'}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                      {bn ? 'ট্রানজ্যাকশন আইডি (TrxID)' : 'Transaction ID (TrxID)'}
                    </label>
                    <input aria-invalid={!!fieldErrors.transactionId}
                      type="text"
                      value={trxId}
                      onChange={(e) => setTrxId(e.target.value)}
                      placeholder="e.g. 9AB1CD2EFG"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-sm font-mono uppercase"
                    />
                    <FieldError message={fieldErrors.transactionId} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                      {bn ? 'যে নম্বর থেকে পাঠিয়েছেন' : 'Number you sent from'}
                    </label>
                    <input aria-invalid={!!fieldErrors.payerNumber} inputMode="numeric" maxLength={11}
                      type="tel"
                      value={payerNumber}
                      onChange={(e) => setPayerNumber(sanitizePhoneInput(e.target.value))}
                      placeholder="01XXXXXXXXX"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-sm font-mono"
                    />
                    <FieldError message={fieldErrors.payerNumber} />
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || !selected || amount <= 0}
                className="w-full mt-2 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm rounded-xl"
              >
                {submitting
                  ? bn ? 'অপেক্ষা করুন...' : 'Please wait...'
                  : selected?.mode === 'api'
                    ? bn ? `বিকাশ দিয়ে ${formatBDT(amount)} পে করুন` : `Pay ${formatBDT(amount)} with bKash`
                    : selected?.id === 'cash'
                      ? bn ? 'ক্লিনিকে পরিশোধ করব' : 'I will pay at the clinic'
                      : bn ? 'পেমেন্ট জমা দিন' : 'Submit payment'}
              </button>
            </div>
          )}
        </div>

        {!result && (
          <div className="p-4 bg-stone-50 dark:bg-stone-800/40 border-t border-stone-200 dark:border-stone-800 text-center">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="text-xs text-stone-500 hover:text-stone-700 dark:hover:text-stone-300 font-medium inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {bn ? 'বাতিল করে ফিরে যান' : 'Cancel & go back'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
