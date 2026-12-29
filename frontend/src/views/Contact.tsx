'use client';

import React, { useState } from 'react';
import { Mail, Send, CheckCircle2, Phone, MapPin, Clock, AlertCircle } from '@/lib/icons';
import { api } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useCms } from '../context/CmsContext';
import { FieldError } from '../components/common/FieldError';
import { contactSchema, validateForm, type FieldErrors } from '../lib/validation';

export const Contact: React.FC = () => {
  const { language } = useLanguage();
  const { sections } = useCms();
  const isBn = language === 'bn';

  const c = sections.contact || {};

  const [name, setName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [website, setWebsite] = useState(''); // honeypot, hidden from people
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    const check = validateForm(contactSchema, { name, contactInfo, message });
    if (!check.ok) {
      setFieldErrors(check.errors);
      return;
    }
    setFieldErrors({});
    setSendError('');
    setSending(true);
    const res = await api.post('/contact', { name, contactInfo, message, website });
    setSending(false);
    if (res.success) {
      setSubmitted(true);
      return;
    }
    if (res.fieldErrors) setFieldErrors(res.fieldErrors as FieldErrors);
    setSendError(
      res.error ||
        (isBn ? 'বার্তা পাঠানো যায়নি। আবার চেষ্টা করুন।' : 'Could not send your message. Please try again.')
    );
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10">
      <div className="text-center space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 dark:text-stone-100">
          {isBn ? c.pageTitleBn || 'আমরা আপনার বার্তা শোনার অপেক্ষায় আছি' : c.pageTitleEn || 'We Are Here to Listen'}
        </h1>
        <p className="text-stone-600 dark:text-stone-400 text-sm max-w-lg mx-auto">
          {isBn
            ? c.pageDescriptionBn || 'যেকোনো জিজ্ঞাসা বা সহায়তার জন্য নিঃসংকোচে লিখুন।'
            : c.pageDescriptionEn || 'Have a question about Pathway, appointments, or feedback? Reach out anytime.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 space-y-1">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <Mail className="w-4 h-4 text-blue-600" />
            <span>Support Email</span>
          </div>
          <p className="text-slate-600 dark:text-slate-400">{c.supportEmail || 'support@pathway.health'}</p>
          {c.privacyEmail && <p className="text-slate-500">Privacy: {c.privacyEmail}</p>}
        </div>
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 space-y-1">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <Phone className="w-4 h-4 text-blue-600" />
            <span>Helpline & Office</span>
          </div>
          <p className="text-slate-600 dark:text-slate-400">{c.phoneNumber || '+880 9612-119911'}</p>
          {c.crisisPhoneNumber && <p className="text-rose-600 font-semibold">Crisis: {c.crisisPhoneNumber}</p>}
        </div>
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 space-y-1">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <MapPin className="w-4 h-4 text-blue-600" />
            <span>Address & Hours</span>
          </div>
          <p className="text-slate-600 dark:text-slate-400">{isBn ? c.officeAddressBn : c.officeAddressEn}</p>
          <p className="text-slate-500 flex items-center gap-1 pt-0.5">
            <Clock className="w-3 h-3" />
            <span>{isBn ? c.officeHoursBn : c.officeHoursEn}</span>
          </p>
        </div>
      </div>

      {submitted ? (
        <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-3xl p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-blue-600 text-white mx-auto flex items-center justify-center shadow-md">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-blue-900 dark:text-blue-100">
            {isBn ? 'আপনার বার্তা আমরা পেয়েছি' : 'Thank You for Reaching Out'}
          </h2>
          <p className="text-xs sm:text-sm text-blue-800 dark:text-blue-200 max-w-md mx-auto leading-relaxed">
            {isBn
              ? 'আমাদের টিম আপনার বার্তা পর্যালোচনা করে ২৪ ঘণ্টার মধ্যে যোগাযোগ করবে।'
              : `For direct assistance, you can also write to ${c.supportEmail || 'support@pathway.health'}.`}
          </p>
          <button
            onClick={() => {
              setSubmitted(false);
              setMessage('');
              setName('');
              setContactInfo('');
            }}
            className="text-xs font-semibold text-blue-700 dark:text-blue-300 hover:underline pt-2"
          >
            Send another message
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 sm:p-8 shadow-xs space-y-5"
        >
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider mb-1.5">
              {isBn ? 'আপনার নাম বা ছদ্মনাম (ঐচ্ছিক)' : 'Nickname or Name (Optional)'}
            </label>
            <input aria-invalid={!!fieldErrors.name}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Shanto"
              className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-slate-900 px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 dark:text-stone-100"
            />
            <FieldError message={fieldErrors.name} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider mb-1.5">
              {isBn ? 'ইমেইল অথবা মোবাইল নম্বর' : 'Email or Mobile Number'} <span className="text-rose-500">*</span>
            </label>
            <input aria-invalid={!!fieldErrors.contactInfo}
              type="text"
              required
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              placeholder="you@example.com or 017XXXXXXXX"
              className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-slate-900 px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 dark:text-stone-100"
            />
            <FieldError message={fieldErrors.contactInfo} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider mb-1.5">
              {isBn ? 'আপনার বার্তা' : 'How can we help you?'} <span className="text-rose-500">*</span>
            </label>
            <textarea aria-invalid={!!fieldErrors.message}
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={isBn ? 'আপনার কথা শান্তভাবে এখানে লিখুন...' : 'Write your thoughts or question kindly...'}
              className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-slate-900 px-3.5 py-2.5 text-xs sm:text-sm text-stone-900 dark:text-stone-100"
            />
            <FieldError message={fieldErrors.message} />
          </div>

          {/* Honeypot: hidden from people, bots tend to fill it */}
          <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
            <label>
              Website
              <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </label>
          </div>

          {sendError && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{sendError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={sending}
            className="w-full py-3 rounded-2xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-xs sm:text-sm shadow-sm transition flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            <span>{sending ? (isBn ? 'পাঠানো হচ্ছে...' : 'Sending...') : isBn ? 'বার্তা পাঠান' : 'Send Message'}</span>
          </button>
        </form>
      )}
    </div>
  );
};
