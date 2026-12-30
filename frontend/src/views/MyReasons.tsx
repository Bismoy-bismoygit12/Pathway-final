'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Camera, Heart, Lock, Mic, PenLine } from '@/lib/icons';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useVaultStatus } from '../services/patientVault';
import { compressImageForWeb } from '../services/imageCompression';
import {
  MAX_REASONS,
  MAX_VOICE_SECONDS,
  addMediaReason,
  addTextReason,
  getRecovery,
  removeReason,
  useRecoveryVersion
} from '../services/recovery';
import { VaultGate } from '../components/common/VaultGate';
import { ReasonsList } from '../components/recovery/ReasonsList';

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

/** The patient's own reasons for recovery: words, a photo, a voice note. Shown again when a craving comes. */
export const MyReasons: React.FC = () => {
  const { currentUser } = useAuth();
  const { language, toBanglaDigits } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const userId = currentUser?.id;
  const vaultStatus = useVaultStatus();
  useRecoveryVersion();

  const [text, setText] = useState('');
  const [caption, setCaption] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const stopTimer = () => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
  };

  // Leaving the page mid-recording must let go of the microphone.
  useEffect(
    () => () => {
      stopTimer();
      const r = recorder.current;
      if (r && r.state !== 'inactive') {
        r.ondataavailable = null;
        r.onstop = null;
        r.stop();
      }
      r?.stream.getTracks().forEach((t) => t.stop());
    },
    []
  );

  const reasons = vaultStatus === 'ready' ? getRecovery(userId).reasons : [];
  const full = reasons.length >= MAX_REASONS;
  const saved = L('Saved. It will be here when you need it.', 'রাখা হয়েছে। দরকারের সময় এটা এখানেই থাকবে।');
  const failed = L('This could not be saved on this device. Please try again.', 'এই ডিভাইসে রাখা যায়নি। আবার চেষ্টা করুন।');

  const saveText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setNote(addTextReason(userId, text) ? saved : failed);
    setText('');
  };

  const savePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return setNote(L('Please choose a photo.', 'একটি ছবি বেছে নিন।'));
    if (file.size > MAX_PHOTO_BYTES) return setNote(L('That photo is too large. Please choose one under 8 MB.', 'ছবিটি অনেক বড়। ৮ MB-এর ছোট একটি বেছে নিন।'));
    setBusy(true);
    const small = await compressImageForWeb(file);
    const ok = await addMediaReason(userId, 'photo', small, caption);
    setBusy(false);
    setCaption('');
    setNote(ok ? saved : failed);
  };

  const startRecording = async () => {
    setNote(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      return setNote(L('This browser cannot record voice notes.', 'এই ব্রাউজারে ভয়েস নোট রেকর্ড করা যায় না।'));
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (ev) => ev.data.size && chunks.push(ev.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        stopTimer();
        setRecording(false);
        if (!chunks.length) return;
        setBusy(true);
        const ok = await addMediaReason(userId, 'voice', new Blob(chunks, { type: rec.mimeType || 'audio/webm' }));
        setBusy(false);
        setNote(ok ? saved : failed);
      };
      recorder.current = rec;
      rec.start();
      setSeconds(0);
      setRecording(true);
      timer.current = window.setInterval(() => {
        setSeconds((s) => {
          if (s + 1 >= MAX_VOICE_SECONDS && rec.state !== 'inactive') rec.stop();
          return s + 1;
        });
      }, 1000);
    } catch {
      setNote(L('The microphone is not available. You can allow it in your browser settings.', 'মাইক্রোফোন পাওয়া যায়নি। ব্রাউজার সেটিংস থেকে অনুমতি দিতে পারেন।'));
    }
  };

  const stopRecording = () => {
    if (recorder.current && recorder.current.state !== 'inactive') recorder.current.stop();
  };

  const card = 'bg-white dark:bg-white/[0.04] border border-stone-200/80 dark:border-white/[0.08] rounded-3xl p-5 sm:p-6';
  const field =
    'w-full rounded-2xl border border-stone-300 dark:border-white/15 bg-white dark:bg-black/30 px-4 py-3 text-sm text-stone-900 dark:text-stone-50';

  return (
    <div className="space-y-6 pb-12 max-w-3xl">
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900 dark:text-stone-50 flex items-center gap-2.5">
          <Heart className="w-7 h-7 text-rose-500" />
          {L('My reasons', 'আমার কারণ')}
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
          {L(
            'Why are you walking this path? Keep it here in your own words, a photo or your own voice. When a craving comes, these will be in front of you.',
            'আপনি কেন এই পথে হাঁটছেন? নিজের ভাষায়, ছবিতে বা নিজের কণ্ঠে এখানে রেখে দিন। ক্রেভিং এলে এগুলো আপনার সামনে আসবে।'
          )}
        </p>
        <p className="inline-flex items-start gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-400/20 rounded-2xl px-3 py-2">
          <Lock className="w-4 h-4 shrink-0 mt-0.5" />
          {L(
            'Private. These stay locked on this device only. No doctor, family member or admin can see them.',
            'গোপন। এগুলো শুধু এই ডিভাইসে তালাবদ্ধ থাকে। কোনো ডাক্তার, পরিবার বা অ্যাডমিন দেখতে পান না।'
          )}
        </p>
      </header>

      {vaultStatus !== 'ready' ? (
        <VaultGate>{null}</VaultGate>
      ) : (
        <>
          {!full ? (
            <div className="grid gap-4">
              <form onSubmit={saveText} className={`${card} space-y-3`}>
                <label htmlFor="reason-text" className="font-bold text-sm flex items-center gap-2 text-stone-900 dark:text-stone-50">
                  <PenLine className="w-4 h-4 text-violet-600" />
                  {L('Write a reason', 'একটি কারণ লিখুন')}
                </label>
                <textarea
                  id="reason-text"
                  rows={2}
                  maxLength={300}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={L('For example: I want to see my daughter grow up.', 'যেমন: আমি আমার মেয়েকে বড় হতে দেখতে চাই।')}
                  className={field}
                />
                <button type="submit" disabled={!text.trim()} className="min-h-[44px] px-5 rounded-full bg-violet-600 text-white font-bold text-sm disabled:opacity-50">
                  {L('Save', 'রেখে দিন')}
                </button>
              </form>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className={`${card} space-y-3`}>
                  <div className="font-bold text-sm flex items-center gap-2 text-stone-900 dark:text-stone-50">
                    <Camera className="w-4 h-4 text-violet-600" />
                    {L('Add a photo', 'একটি ছবি যোগ করুন')}
                  </div>
                  <input
                    type="text"
                    maxLength={120}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    aria-label={L('A few words for the photo (optional)', 'ছবির জন্য দু-এক কথা (ঐচ্ছিক)')}
                    placeholder={L('A few words (optional)', 'দু-এক কথা (ঐচ্ছিক)')}
                    className={field}
                  />
                  <input ref={fileInput} type="file" accept="image/*" onChange={savePhoto} className="sr-only" tabIndex={-1} aria-hidden="true" />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => fileInput.current?.click()}
                    className="min-h-[44px] px-5 rounded-full border border-stone-300 dark:border-white/15 font-bold text-sm disabled:opacity-50"
                  >
                    {L('Choose a photo', 'ছবি বেছে নিন')}
                  </button>
                </div>

                <div className={`${card} space-y-3`}>
                  <div className="font-bold text-sm flex items-center gap-2 text-stone-900 dark:text-stone-50">
                    <Mic className="w-4 h-4 text-violet-600" />
                    {L('Record your own voice', 'নিজের কণ্ঠ রেকর্ড করুন')}
                  </div>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    {L(`Up to ${MAX_VOICE_SECONDS} seconds. Speak to yourself on a hard day.`, `সর্বোচ্চ ${toBanglaDigits(MAX_VOICE_SECONDS)} সেকেন্ড। কঠিন দিনের নিজেকে কিছু বলুন।`)}
                  </p>
                  {recording ? (
                    <button type="button" onClick={stopRecording} className="min-h-[44px] px-5 rounded-full bg-rose-600 text-white font-bold text-sm inline-flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-white anim-pulse" />
                      {L(`Stop and save (${seconds}s)`, `থামিয়ে রাখুন (${toBanglaDigits(seconds)} সে.)`)}
                    </button>
                  ) : (
                    <button type="button" disabled={busy} onClick={startRecording} className="min-h-[44px] px-5 rounded-full border border-stone-300 dark:border-white/15 font-bold text-sm disabled:opacity-50">
                      {L('Start recording', 'রেকর্ড শুরু করুন')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p className={`${card} text-sm text-stone-700 dark:text-stone-300`}>
              {L(
                `You have ${MAX_REASONS} reasons saved, which is the most this page holds. Remove one to add another.`,
                `আপনার ${toBanglaDigits(MAX_REASONS)}টি কারণ রাখা আছে, এই পাতায় এর বেশি রাখা যায় না। নতুন যোগ করতে একটি সরিয়ে দিন।`
              )}
            </p>
          )}

          <p className="text-sm font-semibold text-violet-700 dark:text-violet-300 min-h-[1.25rem]" role="status">
            {busy ? L('Saving...', 'রাখা হচ্ছে...') : note}
          </p>

          {reasons.length > 0 ? (
            <ReasonsList userId={userId} reasons={reasons} onRemove={(id) => removeReason(userId, id)} />
          ) : (
            <p className="text-sm text-stone-600 dark:text-stone-400">
              {L('Nothing here yet. One sentence is enough to begin.', 'এখনো কিছু নেই। শুরু করতে একটি বাক্যই যথেষ্ট।')}
            </p>
          )}
        </>
      )}
    </div>
  );
};
