'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from '@/lib/router';
import { ArrowLeft, Hand, Heart, HeartHandshake, LifeBuoy, MessageSquareHeart, Sparkles, Wind, X } from '@/lib/icons';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useVaultStatus } from '../../services/patientVault';
import {
  OPEN_CRAVING_EVENT,
  getRecovery,
  logCravingMoment,
  setCravingOutcome,
  useCompanionLook,
  useRecoveryVersion
} from '../../services/recovery';
import { MascotAvatar } from '../chat/ChatMascot';
import { BreathingTool } from '../relaxation/BreathingTool';
import { GroundingTool } from '../relaxation/GroundingTool';
import { CalmGame } from './CalmGame';
import { ReasonsList } from './ReasonsList';

type Step = 'home' | 'breathe' | 'ground' | 'game' | 'reasons' | 'eased' | 'still';

const FIVE_MINUTES = 5 * 60;

/**
 * The "I'm having a craving" button, on every page for a signed-in patient, and the five minutes
 * of help behind it. Emergency help stays one tap away the whole time.
 */
export const CravingSupport: React.FC<{ hasBottomNav: boolean; onOpenEmergency: () => void }> = ({ hasBottomNav, onOpenEmergency }) => {
  const { currentUser } = useAuth();
  const { language, toBanglaDigits } = useLanguage();
  const isBn = language === 'bn';
  const L = (en: string, bn: string) => (isBn ? bn : en);
  const navigate = useNavigate();
  const vaultStatus = useVaultStatus();
  useRecoveryVersion();
  const look = useCompanionLook();
  const userId = currentUser?.id;

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>('home');
  const [secondsLeft, setSecondsLeft] = useState(FIVE_MINUTES);
  const momentId = useRef<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const start = () => {
    setStep('home');
    setSecondsLeft(FIVE_MINUTES);
    momentId.current = vaultStatus === 'ready' ? logCravingMoment(userId) : null;
    setOpen(true);
  };
  const startRef = useRef(start);
  startRef.current = start;

  useEffect(() => {
    const onOpen = () => startRef.current();
    window.addEventListener(OPEN_CRAVING_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CRAVING_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const tick = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearInterval(tick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!currentUser || currentUser.role !== 'patient') return null;

  const reasons = vaultStatus === 'ready' ? getRecovery(userId).reasons : [];
  const answer = (outcome: 'eased' | 'still') => {
    if (momentId.current && vaultStatus === 'ready') setCravingOutcome(userId, momentId.current, outcome);
    setStep(outcome);
  };
  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };
  const emergency = () => {
    setOpen(false);
    onOpenEmergency();
  };

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = String(secondsLeft % 60).padStart(2, '0');
  const clock = isBn ? `${toBanglaDigits(minutes)}:${toBanglaDigits(seconds)}` : `${minutes}:${seconds}`;

  const tools: { key: Step | 'chat'; icon: React.ElementType; en: string; bn: string; subEn: string; subBn: string }[] = [
    { key: 'breathe', icon: Wind, en: 'Breathe with me', bn: 'আমার সাথে শ্বাস নিন', subEn: 'Slow box breathing', subBn: 'ধীরে বক্স ব্রিদিং' },
    { key: 'ground', icon: Hand, en: 'Come back to now', bn: 'এই মুহূর্তে ফিরুন', subEn: '5-4-3-2-1 grounding', subBn: '৫-৪-৩-২-১ গ্রাউন্ডিং' },
    { key: 'game', icon: Sparkles, en: 'A small game', bn: 'ছোট একটা খেলা', subEn: 'Keep your hands busy', subBn: 'হাত ব্যস্ত রাখুন' },
    { key: 'chat', icon: MessageSquareHeart, en: 'Talk to me', bn: 'আমার সাথে কথা বলুন', subEn: 'Open the AI companion', subBn: 'এআই সঙ্গী খুলুন' },
    { key: 'reasons', icon: Heart, en: 'My reasons', bn: 'আমার কারণ', subEn: 'Why you chose this path', subBn: 'কেন এই পথ বেছেছেন' }
  ];

  // Beside the portal sidebar on wide screens, above Quick Exit elsewhere.
  const position = hasBottomNav ? 'bottom-20 sm:bottom-32 lg:bottom-5 left-3 sm:left-4 lg:left-[17rem]' : 'bottom-3 sm:bottom-16 left-3 sm:left-4';

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={start}
          className={`craving-btn fixed ${position} z-30 min-h-[44px] pl-3 pr-4 rounded-full text-white text-sm font-bold inline-flex items-center gap-2`}
        >
          <HeartHandshake className="w-5 h-5" />
          <span>{L('Craving?', 'ক্রেভিং হচ্ছে?')}</span>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={L('Help with a craving', 'ক্রেভিং-এ সাহায্য')}
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-stone-950/70 backdrop-blur-sm"
        >
          <div className="craving-sheet w-full sm:max-w-lg max-h-[100dvh] sm:max-h-[92dvh] flex flex-col rounded-t-[2rem] sm:rounded-[2rem] bg-white dark:bg-stone-900 border border-stone-200 dark:border-white/10 shadow-2xl overflow-hidden">
            <div className="craving-head text-white px-5 py-4 flex items-center gap-3">
              {step !== 'home' && step !== 'eased' && step !== 'still' ? (
                <button
                  type="button"
                  onClick={() => setStep('home')}
                  aria-label={L('Back', 'পেছনে')}
                  className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
              ) : (
                <MascotAvatar look={look} happy className="w-12 h-12 shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <div className="font-extrabold text-base leading-tight">{L('This will pass. I am here.', 'এটা কেটে যাবে। আমি আছি।')}</div>
                <div className="text-xs text-violet-100">
                  {secondsLeft > 0
                    ? L(`Stay with me for ${clock}`, `আমার সাথে থাকুন আর ${clock}`)
                    : L('Five minutes done. You stayed.', 'পাঁচ মিনিট হয়ে গেছে। আপনি থেকেছেন।')}
                </div>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                aria-label={L('Close', 'বন্ধ করুন')}
                className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
              {step === 'home' && (
                <>
                  <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                    {L(
                      'A craving rises like a wave and comes down again, usually within a few minutes. Pick one thing below.',
                      'ক্রেভিং ঢেউয়ের মতো ওঠে আবার নেমে যায়, সাধারণত কয়েক মিনিটের মধ্যেই। নিচের একটা বেছে নিন।'
                    )}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {tools.map((tool) => {
                      const Icon = tool.icon;
                      return (
                        <button
                          key={tool.key}
                          type="button"
                          onClick={() => (tool.key === 'chat' ? go('/chat') : setStep(tool.key))}
                          className="text-left min-h-[64px] rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/[0.04] hover:border-violet-400 p-3.5 flex items-center gap-3"
                        >
                          <span className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-200 flex items-center justify-center shrink-0">
                            <Icon className="w-5 h-5" />
                          </span>
                          <span className="min-w-0">
                            <span className="block font-bold text-sm text-stone-900 dark:text-stone-50">{isBn ? tool.bn : tool.en}</span>
                            <span className="block text-xs text-stone-600 dark:text-stone-400">{isBn ? tool.subBn : tool.subEn}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {step === 'breathe' && <BreathingTool />}
              {step === 'ground' && <GroundingTool />}
              {step === 'game' && <CalmGame />}

              {step === 'reasons' &&
                (reasons.length ? (
                  <ReasonsList userId={userId} reasons={reasons} />
                ) : (
                  <div className="text-center space-y-3 py-6">
                    <p className="text-sm text-stone-700 dark:text-stone-300">
                      {L(
                        'You have not saved a reason yet. On a calmer day, write one in your own words. It will be waiting here.',
                        'এখনো কোনো কারণ রাখা হয়নি। শান্ত কোনো দিনে নিজের ভাষায় একটা লিখে রাখুন। সেটা এখানে অপেক্ষা করবে।'
                      )}
                    </p>
                    <button type="button" onClick={() => go('/my-reasons')} className="min-h-[44px] px-5 rounded-full bg-violet-600 text-white font-bold text-sm">
                      {L('Add my reasons', 'আমার কারণ যোগ করুন')}
                    </button>
                  </div>
                ))}

              {step === 'eased' && (
                <div className="text-center space-y-3 py-6">
                  <MascotAvatar look={look} happy className="w-24 h-24 mx-auto anim-pop" />
                  <h3 className="text-xl font-extrabold text-stone-900 dark:text-stone-50">{L('You rode it out.', 'আপনি এটা পার করলেন।')}</h3>
                  <p className="text-sm text-stone-700 dark:text-stone-300">
                    {L('That took strength. Every time you do this, the next one gets a little easier.', 'এর জন্য শক্তি লাগে। প্রতিবার এমন করলে পরেরটা একটু সহজ হয়।')}
                  </p>
                  <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] px-6 rounded-full bg-violet-600 text-white font-bold text-sm">
                    {L('Done', 'ঠিক আছে')}
                  </button>
                </div>
              )}

              {step === 'still' && (
                <div className="space-y-3">
                  <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                    {L(
                      'That is okay. Some cravings take longer, and you are still here. You do not have to do this alone.',
                      'ঠিক আছে। কিছু ক্রেভিং একটু বেশি সময় নেয়, আর আপনি এখনো এখানে আছেন। একা সামলাতে হবে না।'
                    )}
                  </p>
                  <div className="grid gap-2.5">
                    <button type="button" onClick={() => go('/relapse-support')} className="min-h-[52px] rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/[0.04] px-4 text-left font-bold text-sm">
                      {L('Message or call someone I trust', 'আমার বিশ্বস্ত মানুষকে বার্তা বা কল')}
                    </button>
                    <button type="button" onClick={() => go('/chat')} className="min-h-[52px] rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/[0.04] px-4 text-left font-bold text-sm">
                      {L('Talk it through with the companion', 'সঙ্গীর সাথে কথা বলুন')}
                    </button>
                    <button type="button" onClick={() => setStep('home')} className="min-h-[52px] rounded-2xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-white/[0.04] px-4 text-left font-bold text-sm">
                      {L('Try another calming tool', 'আরেকটা শান্ত হওয়ার উপায় দেখুন')}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-stone-200 dark:border-white/10 p-3 sm:p-4 space-y-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {step !== 'eased' && step !== 'still' && (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-stone-600 dark:text-stone-400 mr-auto">{L('How is it now?', 'এখন কেমন লাগছে?')}</span>
                  <button type="button" onClick={() => answer('eased')} className="min-h-[40px] px-4 rounded-full bg-emerald-600 text-white text-xs font-bold">
                    {L('It eased', 'কমে গেছে')}
                  </button>
                  <button type="button" onClick={() => answer('still')} className="min-h-[40px] px-4 rounded-full border border-stone-300 dark:border-white/15 text-xs font-bold">
                    {L('Still here', 'এখনো আছে')}
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={emergency}
                className="w-full min-h-[46px] rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <LifeBuoy className="w-5 h-5" />
                {L('Emergency help now', 'এখনই জরুরি সাহায্য')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
