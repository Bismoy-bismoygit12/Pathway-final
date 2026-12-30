'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Download, Shield, Trash2 } from '@/lib/icons';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useVaultStatus } from '../../services/patientVault';
import { deleteMyAccount, downloadMyData } from '../../services/myData';

/** Lets a patient download everything Pathway holds about them, or delete it all for good. */
export const MyDataCard: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const vaultStatus = useVaultStatus();

  const [downloading, setDownloading] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleted, setDeleted] = useState(false);

  if (!currentUser || currentUser.role !== 'patient') return null;
  const userId = currentUser.id;

  const handleDownload = async () => {
    setDownloading(true);
    setNote(null);
    try {
      const outcome = await downloadMyData(userId);
      setNote(
        outcome.accountIncluded
          ? { ok: true, text: L('Your file was downloaded. Keep it somewhere only you can open.', 'আপনার ফাইল ডাউনলোড হয়েছে। এমন জায়গায় রাখুন যেখানে শুধু আপনিই খুলতে পারেন।') }
          : {
              ok: false,
              text: L(
                'The file holds the private data from this device only. Your account data could not be fetched just now. Please try again later.',
                'ফাইলে শুধু এই ডিভাইসের ব্যক্তিগত তথ্য আছে। এই মুহূর্তে আপনার অ্যাকাউন্টের তথ্য আনা যায়নি। পরে আবার চেষ্টা করুন।'
              )
            }
      );
    } catch {
      setNote({ ok: false, text: L('The file could not be prepared. Please try again.', 'ফাইল তৈরি করা যায়নি। আবার চেষ্টা করুন।') });
    }
    setDownloading(false);
  };

  const closeConfirm = () => {
    if (deleting) return;
    setConfirmOpen(false);
    setPassword('');
    setUnderstood(false);
    setDeleteError('');
  };

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || !understood || deleting) return;
    setDeleting(true);
    setDeleteError('');
    const res = await deleteMyAccount(userId, password);
    setDeleting(false);
    if (res.success) {
      // Say clearly that it is done before leaving the page.
      setDeleted(true);
      return;
    }
    setDeleteError(
      res.code === 'WRONG_PASSWORD'
        ? L('The password is not correct. Nothing was deleted.', 'পাসওয়ার্ড ঠিক নয়। কিছুই মোছা হয়নি।')
        : L('Your account could not be deleted right now. Nothing was deleted. Please try again later.', 'এই মুহূর্তে অ্যাকাউন্ট মোছা যায়নি। কিছুই মোছা হয়নি। পরে আবার চেষ্টা করুন।')
    );
  };

  return (
    <div id="my-data" className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 space-y-4 scroll-mt-24">
      <div>
        <h2 className="font-bold text-base flex items-center gap-2">
          <Shield className="w-4 h-4 text-blue-600" />
          <span>{L('My data', 'আমার তথ্য')}</span>
        </h2>
        <p className="text-stone-500 mt-1">
          {L(
            'Your data belongs to you. You can take a copy of it, or delete it all, at any time.',
            'আপনার তথ্য আপনারই। যেকোনো সময় এর একটি কপি নিতে পারেন, অথবা সব মুছে ফেলতে পারেন।'
          )}
        </p>
      </div>

      {note && (
        <p
          role="status"
          className={`p-3 rounded-2xl border flex items-start gap-2 ${
            note.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          {note.ok ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
          <span>{note.text}</span>
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-stone-200 dark:border-stone-700 p-4 space-y-3">
          <p className="font-semibold text-sm">{L('Download my data', 'আমার তথ্য ডাউনলোড')}</p>
          <p className="text-stone-500">
            {L(
              'One file with your profile, visits, payments, goals, check-in scores and the private notes kept on this device.',
              'একটি ফাইলে আপনার প্রোফাইল, ভিজিট, পেমেন্ট, লক্ষ্য, যাচাইয়ের স্কোর এবং এই ডিভাইসে রাখা ব্যক্তিগত নোট।'
            )}
          </p>
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading || vaultStatus === 'loading'}
            className="min-h-[44px] px-5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            {downloading ? L('Preparing...', 'তৈরি হচ্ছে...') : L('Download', 'ডাউনলোড')}
          </button>
        </div>

        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 p-4 space-y-3">
          <p className="font-semibold text-sm text-rose-800 dark:text-rose-300">{L('Delete my account and data', 'আমার অ্যাকাউন্ট ও তথ্য মুছুন')}</p>
          <p className="text-stone-500">
            {L(
              'Removes your account and everything saved with it, here and on this device. This cannot be undone.',
              'আপনার অ্যাকাউন্ট এবং এর সঙ্গে জমা থাকা সবকিছু মুছে যাবে, সার্ভার ও এই ডিভাইস দুই জায়গা থেকেই। এটি আর ফেরানো যাবে না।'
            )}
          </p>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="min-h-[44px] px-5 rounded-xl border border-rose-300 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-semibold inline-flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            {L('Delete...', 'মুছুন...')}
          </button>
        </div>
      </div>

      {/* Drawn on the page body, so it always sits in the middle of the screen. */}
      {confirmOpen && createPortal(
        <div role="dialog" aria-modal="true" aria-labelledby="delete-account-title" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
          {deleted ? (
          <div className="bg-white dark:bg-stone-900 rounded-3xl p-6 max-w-md w-full space-y-4 border border-stone-200 dark:border-stone-800 text-sm text-center">
            <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-600" />
            <h3 id="delete-account-title" className="font-bold text-lg">
              {L('Your account and data were deleted.', 'আপনার অ্যাকাউন্ট ও তথ্য মুছে ফেলা হয়েছে।')}
            </h3>
            <p className="text-stone-600 dark:text-stone-300">
              {L(
                'Thank you for the time you spent here. You are welcome back whenever you want. If you need help right now, the emergency support page is open to everyone.',
                'এখানে সময় দেওয়ার জন্য ধন্যবাদ। যখন ইচ্ছা আবার ফিরে আসতে পারেন। এখনই সাহায্য লাগলে জরুরি সহায়তার পাতা সবার জন্য খোলা।'
              )}
            </p>
            <button type="button" onClick={() => logout('/')} className="min-h-[44px] px-6 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold">
              {L('Close', 'বন্ধ করুন')}
            </button>
          </div>
          ) : (
          <form onSubmit={handleDelete} className="bg-white dark:bg-stone-900 rounded-3xl p-6 max-w-md w-full space-y-4 border border-stone-200 dark:border-stone-800 text-sm max-h-[90vh] overflow-y-auto">
            <h3 id="delete-account-title" className="font-bold text-lg flex items-center gap-2 text-rose-800 dark:text-rose-300">
              <AlertTriangle className="w-5 h-5" />
              {L('Delete your account for good?', 'অ্যাকাউন্ট চিরতরে মুছবেন?')}
            </h3>
            <div className="space-y-2 text-stone-700 dark:text-stone-300">
              <p>{L('This will permanently delete:', 'এগুলো চিরতরে মুছে যাবে:')}</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>{L('Your account, profile and trusted contacts', 'আপনার অ্যাকাউন্ট, প্রোফাইল ও বিশ্বস্ত মানুষের তালিকা')}</li>
                <li>{L('Your visits, payments records, reviews and uploaded reports', 'আপনার ভিজিট, পেমেন্টের রেকর্ড, রিভিউ ও আপলোড করা রিপোর্ট')}</li>
                <li>{L('Your goals, good days, rewards and check-in scores', 'আপনার লক্ষ্য, ভালো দিন, পুরস্কার ও যাচাইয়ের স্কোর')}</li>
                <li>{L('The private notes, reasons, photos and voice notes on this device', 'এই ডিভাইসের ব্যক্তিগত নোট, কারণ, ছবি ও ভয়েস নোট')}</li>
              </ul>
              <p className="font-semibold">
                {L(
                  'It cannot be undone. Upcoming visits are cancelled and are not refunded automatically. If you want a copy, download your data first.',
                  'এটি ফেরানো যাবে না। সামনের ভিজিট বাতিল হবে এবং টাকা আপনা-আপনি ফেরত আসবে না। কপি চাইলে আগে তথ্য ডাউনলোড করে নিন।'
                )}
              </p>
              <p className="text-stone-500">
                {L('Data saved in a browser on another phone or computer stays there until you clear that browser.', 'অন্য ফোন বা কম্পিউটারের ব্রাউজারে জমা থাকা তথ্য সেখানে থেকে যাবে, যতক্ষণ না আপনি সেই ব্রাউজার পরিষ্কার করেন।')}
              </p>
            </div>

            <div>
              <label htmlFor="delete-account-password" className="font-semibold block mb-1">
                {L('Type your password to confirm', 'নিশ্চিত করতে আপনার পাসওয়ার্ড লিখুন')}
              </label>
              <input
                id="delete-account-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
            <label className="flex items-start gap-2.5">
              <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} className="mt-1 h-4 w-4" />
              <span>{L('I understand that this deletes everything and cannot be undone.', 'আমি বুঝেছি, এতে সবকিছু মুছে যাবে এবং আর ফেরানো যাবে না।')}</span>
            </label>

            {deleteError && (
              <p role="alert" className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800">
                {deleteError}
              </p>
            )}

            <div className="flex gap-3 pt-1">
              <button type="button" onClick={closeConfirm} disabled={deleting} className="flex-1 min-h-[44px] rounded-xl border font-semibold">
                {L('Keep my account', 'অ্যাকাউন্ট রাখুন')}
              </button>
              <button
                type="submit"
                disabled={!password || !understood || deleting}
                className="flex-1 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-semibold"
              >
                {deleting ? L('Deleting...', 'মোছা হচ্ছে...') : L('Delete everything', 'সব মুছে ফেলুন')}
              </button>
            </div>
          </form>
          )}
        </div>,
        document.body
      )}
    </div>
  );
};
