'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from '@/lib/router';
import {
  Sun,
  Flame,
  CheckCircle2,
  Calendar,
  MessageSquareHeart,
  ArrowRight,
  Sparkles,
  ChevronRight,
  Video,
  Clock,
  HeartHandshake,
  FileText,
  Brain,
  Lightbulb
} from '@/lib/icons';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { completeDailyGoal, fetchGoalsFromBackend } from '../services/goals';
import { getCbtProgress, getCurrentModule, getOverallProgress } from '../services/cbtProgress';
import { useVaultStatus, vaultUserId } from '../services/patientVault';
import { VaultGate } from '../components/common/VaultGate';
import { fetchAppointmentsFromBackend } from '../services/appointments';
import { api } from '../services/api';
import { GoalPlayerModal } from '../components/goals/GoalPlayerModal';
import { Celebration } from '../components/common/Celebration';
import { DailyFocus } from '../components/recovery/DailyFocus';
import { CompanionCard } from '../components/recovery/CompanionCard';
import { getFocusGoalId, getTodaysCheckin, getTotals, noteServerSummary, takeNewUnlocks, useRecoveryVersion } from '../services/recovery';
import { Appointment, Goal } from '../types';

const SHOW_ALL_KEY = 'pathway_dashboard_show_all';

/** Counts smoothly from the previous value to the new one. */
const useCountUp = (target: number, duration = 900) => {
  const [value, setValue] = useState(target);
  const fromRef = useRef(0);
  useEffect(() => {
    const reduce =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('reduced-motion');
    const from = fromRef.current;
    if (reduce || from === target) {
      fromRef.current = target;
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(from + (target - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      fromRef.current = target;
    };
  }, [target, duration]);
  return value;
};

export const Dashboard: React.FC = () => {
  const { currentUser } = useAuth();
  const { language, t } = useLanguage();
  const isBn = language === 'bn';
  const navigate = useNavigate();
  const vaultStatus = useVaultStatus();
  useRecoveryVersion();
  const [showAll, setShowAll] = useState(() => typeof window !== 'undefined' && sessionStorage.getItem(SHOW_ALL_KEY) === '1');

  const [goals, setGoals] = useState<Goal[]>([]);
  const [appointmentsList, setAppointmentsList] = useState<Appointment[]>([]);
  const [progressSummary, setProgressSummary] = useState<{
    activeDays: number;
    totalPoints: number;
    totalCompletedGoals: number;
    totalCheckins: number;
  }>({ activeDays: 0, totalPoints: 0, totalCompletedGoals: 0, totalCheckins: 0 });
  const [reportsCount, setReportsCount] = useState(0);

  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [celebrationData, setCelebrationData] = useState({ show: false, title: '', subtitle: '', points: 0 });

  const loadDashboardData = async () => {
    const [freshApts, progRes, repRes] = await Promise.all([
      fetchAppointmentsFromBackend(),
      api.get('/progress'),
      api.get('/reports'),
    ]);
    if (vaultUserId()) setGoals(await fetchGoalsFromBackend(currentUser?.id));
    setAppointmentsList(freshApts);
    if (progRes.success && progRes.data?.summary) {
      setProgressSummary(progRes.data.summary);
    }
    if (repRes.success && Array.isArray(repRes.data?.reports)) {
      setReportsCount(repRes.data.reports.length);
    }
  };

  useEffect(() => {
    if (currentUser) {
      loadDashboardData();
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser && vaultStatus === 'ready') {
      noteServerSummary(currentUser.id, progressSummary.activeDays, progressSummary.totalCompletedGoals);
    }
  }, [currentUser, vaultStatus, progressSummary.activeDays, progressSummary.totalCompletedGoals]);

  // Today's goals live in the locked data, so read them once it is open.
  useEffect(() => {
    if (currentUser && vaultStatus === 'ready') fetchGoalsFromBackend(currentUser.id).then(setGoals);
  }, [currentUser, vaultStatus]);

  const nextVisit = appointmentsList.find(
    (a) => a.status === 'confirmed' || a.status === 'requested' || a.status === 'pending'
  );

  const coreGoals = goals.filter((g) => g.source !== 'choice');
  const completedCount = coreGoals.filter((g) => g.completed).length;
  const totalGoals = coreGoals.length;
  const cbtProgress = getCbtProgress(currentUser?.id);
  const cbtModule = getCurrentModule(cbtProgress);
  const cbtOverall = getOverallProgress(cbtProgress);
  const progressPercent = totalGoals > 0 ? Math.round((completedCount / totalGoals) * 100) : 0;

  const handleStartGoal = (goal: Goal) => {
    if (goal.programItemId) {
      navigate(`/program?item=${goal.programItemId}`);
      return;
    }
    setSelectedGoal(goal);
    setIsPlayerOpen(true);
  };

  const handleGoalDone = async (goal: Goal, reflection?: string) => {
    const res = completeDailyGoal(goal.id, reflection, currentUser?.id);
    if (res.success) {
      await loadDashboardData();
      // Anything this goal opened for the companion is announced with the same small celebration.
      const opened = takeNewUnlocks(currentUser?.id, getTotals(currentUser?.id, progressSummary.activeDays, progressSummary.totalCompletedGoals));
      const openedText = opened.length
        ? isBn
          ? ` আপনার সঙ্গীর জন্য নতুন: ${opened.map((u) => u.name.bn).join(', ')}।`
          : ` New for your companion: ${opened.map((u) => u.name.en).join(', ')}.`
        : '';
      setCelebrationData({
        show: true,
        title: isBn ? 'চমৎকার সম্পন্ন করেছেন!' : 'Wonderful Habit Complete!',
        subtitle: (isBn ? `আপনি +${res.pointsEarned} পয়েন্ট পেয়েছেন।` : `You earned +${res.pointsEarned} points.`) + openedText,
        points: res.pointsEarned,
      });
    }
  };

  // Good days never go back to zero: a setback only leaves its own day out.
  const totals = getTotals(currentUser?.id, progressSummary.activeDays, progressSummary.totalCompletedGoals);
  const streakDays = totals.goodDays;
  const milestones = [
    { days: 1, label: isBn ? 'শুরু' : 'Start' },
    { days: 7, label: isBn ? '১ সপ্তাহ' : '1 week' },
    { days: 14, label: isBn ? '২ সপ্তাহ' : '2 weeks' },
    { days: 30, label: isBn ? '১ মাস' : '1 month' },
    { days: 90, label: isBn ? '৩ মাস' : '3 months' },
  ];
  const nextMilestone = milestones.find((m) => m.days > streakDays);
  const level = Math.floor(progressSummary.totalPoints / 100) + 1;
  const shownDays = useCountUp(streakDays);
  const shownPoints = useCountUp(progressSummary.totalPoints);

  // Until today's one small task is done, the page shows only that. Everything else is one tap away.
  const canFocus = vaultStatus === 'ready' && goals.length > 0;
  const todaysCheckin = canFocus ? getTodaysCheckin(currentUser?.id) : null;
  const focusId = canFocus ? getFocusGoalId(currentUser?.id) : null;
  const focusGoal = focusId ? goals.find((g) => String(g.id) === focusId) : null;
  const focusDone = !canFocus || (!!todaysCheckin && (!focusGoal || focusGoal.completed));
  const showRest = showAll || focusDone;
  const revealAll = () => {
    sessionStorage.setItem(SHOW_ALL_KEY, '1');
    setShowAll(true);
  };

  const cardClass =
    'bg-white dark:bg-white/[0.04] border border-stone-200/80 dark:border-white/[0.08] rounded-3xl';

  return (
    <div className="space-y-6 sm:space-y-8 pb-12">
      {canFocus && <DailyFocus goals={goals} onStartGoal={handleStartGoal} onCheckedIn={loadDashboardData} />}

      {!showRest && (
        <div className="text-center">
          <button
            type="button"
            onClick={revealAll}
            className="min-h-[44px] px-6 rounded-full border border-stone-300 dark:border-white/15 text-sm font-bold text-stone-800 dark:text-stone-100 hover:border-orange-400"
          >
            {isBn ? 'সবকিছু দেখুন' : 'Show everything'}
          </button>
        </div>
      )}

      {showRest && (
      <>
      {/* Sunrise hero: streak, points, milestone track */}
      <section className="glow-hero text-[#1c0a00] rounded-[2rem] p-5 sm:p-8 shadow-lg shadow-orange-900/20 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-1.5 max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold">
              <Sun className="w-4 h-4" />
              {isBn
                ? `হাই ${currentUser?.nickname || currentUser?.fullName}, আপনি পারছেন`
                : `Hi ${currentUser?.nickname || currentUser?.fullName}, you're doing it`}
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              {isBn ? `আপনার পথে ${shownDays} দিন` : `${shownDays} ${streakDays === 1 ? 'day' : 'days'} on your path`}
            </h1>
            <p className="text-sm text-[#2b1200] leading-relaxed">
              {nextMilestone
                ? isBn
                  ? `পরের মাইলফলক পর্যন্ত আর ${nextMilestone.days - streakDays} দিন। ধীরে ধীরে।`
                  : `${nextMilestone.days - streakDays} more ${nextMilestone.days - streakDays === 1 ? 'day' : 'days'} to your ${nextMilestone.label} milestone. Keep it gentle.`
                : isBn
                  ? 'আপনি সব মাইলফলক পার করেছেন। অসাধারণ!'
                  : 'You passed every milestone. Amazing work.'}
            </p>
            {totals.setbacks > 0 && (
              <p className="text-sm font-semibold text-[#2b1200]">
                {isBn
                  ? 'এই দিনগুলো আপনারই। কোনো কঠিন দিন এগুলো মুছে দেয় না।'
                  : 'These days are yours. A hard day does not erase them.'}
              </p>
            )}
          </div>
          <div className="flex gap-2.5 shrink-0">
            <div className="bg-white/90 dark:bg-black/80 rounded-2xl px-4 py-3 text-center min-w-[92px]">
              <div className="flex items-center justify-center gap-1 text-xl sm:text-2xl font-extrabold text-orange-700 dark:text-orange-300">
                <Sparkles className="w-5 h-5" />
                {shownPoints}
              </div>
              <div className="text-[11px] text-stone-600 dark:text-stone-300">{t('common.points')}</div>
            </div>
            <div className="bg-white/90 dark:bg-black/80 rounded-2xl px-4 py-3 text-center min-w-[92px]">
              <div className="flex items-center justify-center gap-1 text-xl sm:text-2xl font-extrabold text-orange-700 dark:text-orange-300">
                <span className="anim-flame"><Flame className="w-5 h-5" /></span>
                Lv {level}
              </div>
              <div className="text-[11px] text-stone-600 dark:text-stone-300">{isBn ? 'লেভেল' : 'Level'}</div>
            </div>
          </div>
        </div>

        <ol className="flex items-start" aria-label={isBn ? 'মাইলফলক' : 'Recovery milestones'}>
          {milestones.map((m, idx) => {
            const reached = streakDays >= m.days;
            const nextReached = idx < milestones.length - 1 && streakDays >= milestones[idx + 1].days;
            return (
              <li key={m.days} className="flex-1 last:flex-none flex items-start">
                <div className="flex flex-col items-center gap-1.5 w-12 sm:w-16 shrink-0">
                  <span
                    style={{ animationDelay: `${200 + idx * 120}ms` }}
                    className={`anim-pop w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 border-[#1c0a00] flex items-center justify-center text-[11px] sm:text-xs font-bold transition ${
                      reached ? 'bg-[#1c0a00] text-orange-300' : 'bg-white/35 text-[#1c0a00]'
                    } ${nextMilestone?.days === m.days ? 'anim-pulse' : ''}`}
                  >
                    {reached ? <CheckCircle2 className="w-4 h-4" /> : m.days}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-semibold text-center leading-tight">{m.label}</span>
                </div>
                {idx < milestones.length - 1 && (
                  <div className="flex-1 h-1 rounded-full mt-4 bg-[#1c0a00]/25 overflow-hidden">
                    {nextReached && (
                      <div className="anim-fill h-full w-full bg-[#1c0a00] rounded-full" style={{ animationDelay: `${300 + idx * 120}ms` }} />
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {/* Today's small wins */}
      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-stone-900 dark:text-stone-50">
              {isBn ? 'আজকের ছোট জয়' : "Today's small wins"}
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400">
              {isBn ? 'একটি কার্ডে ট্যাপ করে শুরু করুন। প্রতিটি ২ থেকে ১০ মিনিট।' : 'Tap a card to begin. Each one takes 2 to 10 minutes.'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-28 sm:w-36 h-2 rounded-full bg-stone-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-600 transition-all duration-700"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="text-xs sm:text-sm font-bold text-orange-700 dark:text-orange-400 whitespace-nowrap">
              {completedCount}/{totalGoals}
            </span>
          </div>
        </div>

        {vaultStatus === 'unavailable' ? (
          <VaultGate>{null}</VaultGate>
        ) : goals.length === 0 ? (
          <div className={`${cardClass} p-6 text-center text-sm text-stone-600 dark:text-stone-400`}>
            {isBn ? 'আজকের লক্ষ্য লোড হচ্ছে...' : 'Your goals for today are loading...'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            {[...coreGoals.filter((g) => !g.completed), ...coreGoals.filter((g) => g.completed)].slice(0, 4).map((goal, gi) => (
              <button
                key={goal.id}
                style={{ animationDelay: `${gi * 80}ms` }}
                type="button"
                disabled={goal.completed}
                onClick={() => handleStartGoal(goal)}
                className={`glow-tile anim-rise text-left min-h-[140px] rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-3 border disabled:cursor-default ${
                  goal.completed
                    ? 'bg-gradient-to-br from-amber-100 to-orange-50 dark:from-amber-500/20 dark:to-orange-600/5 border-orange-300 dark:border-orange-500/50'
                    : 'bg-white dark:bg-white/[0.04] border-stone-200/80 dark:border-white/[0.08] hover:border-orange-400 dark:hover:border-orange-500/60'
                }`}
              >
                <span className="flex items-center justify-between w-full">
                  <span className="w-9 h-9 rounded-xl bg-orange-100 dark:bg-orange-500/15 text-orange-700 dark:text-orange-300 flex items-center justify-center">
                    {goal.completed ? <CheckCircle2 className="w-5 h-5 anim-pop" /> : <Clock className="w-5 h-5" />}
                  </span>
                  <span
                    className={`text-xs font-bold rounded-full px-2.5 py-1 ${
                      goal.completed
                        ? 'bg-orange-500 text-[#1c0a00]'
                        : 'bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300'
                    }`}
                  >
                    {goal.completed ? t('common.done') : `+${goal.pointsReward}`}
                  </span>
                </span>
                <span>
                  <span className="block font-bold text-sm sm:text-base text-stone-900 dark:text-stone-50">{isBn ? goal.titleBn : goal.title}</span>
                  <span className="block text-xs text-stone-600 dark:text-stone-400 mt-1 line-clamp-2">{isBn ? goal.descriptionBn : goal.description}</span>
                  {!goal.completed && (
                    <span className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-orange-700 dark:text-orange-400">
                      {t('common.start')} <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  )}
                </span>
              </button>
            ))}
          </div>
        )}
        <Link
          to="/program"
          className="flex items-center gap-3 p-4 rounded-2xl bg-gradient-to-r from-violet-700 to-indigo-700 text-white hover:shadow-lg transition"
        >
          <span className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Brain className="w-5 h-5" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-violet-200">
              {isBn ? 'CBT রিকভারি প্রোগ্রাম' : 'CBT Recovery Program'} {vaultStatus === 'ready' && `· ${cbtOverall.percent}%`}
            </span>
            <span className="block font-bold text-sm truncate">
              {vaultStatus !== 'ready'
                ? isBn ? 'প্রোগ্রাম খুলুন' : 'Open the program'
                : isBn ? `মডিউল ${cbtModule.number}: ${cbtModule.title.bn}` : `Module ${cbtModule.number}: ${cbtModule.title.en}`}
            </span>
          </span>
          <ArrowRight className="w-5 h-5 shrink-0" />
        </Link>
        <Link
          to="/training"
          className="flex items-center gap-3 p-4 rounded-2xl border border-violet-300 dark:border-violet-400/30 bg-violet-50 dark:bg-violet-500/10 text-violet-950 dark:text-violet-50 hover:shadow-lg transition"
        >
          <span className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0">
            <Lightbulb className="w-5 h-5" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300">
              {isBn ? 'Pathway ট্রেনিং' : 'Pathway training'}
            </span>
            <span className="block font-bold text-sm truncate">
              {isBn ? 'নিজের দিক খুঁজুন, প্রতিদিন একটু শিখুন' : 'Find your direction, learn a little every day'}
            </span>
          </span>
          <ArrowRight className="w-5 h-5 shrink-0" />
        </Link>
        <div className="text-right">
          <Link to="/goals" className="text-xs font-semibold text-orange-700 dark:text-orange-400 hover:underline inline-flex items-center gap-1">
            <span>{isBn ? 'সব লক্ষ্য দেখুন' : 'View all Daily Goals'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6">
        <div className="lg:col-span-3">
          <CompanionCard totals={totals} compact />
        </div>

        {/* Next visit */}
        <section className={`${cardClass} lg:col-span-2 p-5 sm:p-6 flex flex-col gap-3`}>
          {nextVisit ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-400">
                  {isBn ? 'পরের ডাক্তার ভিজিট' : 'Next doctor visit'}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-100 dark:bg-orange-500/15 text-orange-800 dark:text-orange-300 font-semibold uppercase">
                  {nextVisit.status}
                </span>
              </div>
              <div>
                <h4 className="font-bold text-base text-stone-900 dark:text-stone-50">{nextVisit.doctorName}</h4>
                <p className="text-sm text-stone-600 dark:text-stone-400">{nextVisit.time} &bull; {nextVisit.date}</p>
              </div>
              <div className="flex items-center gap-2 mt-auto">
                <Link
                  to={`/waiting-room/${nextVisit.id}`}
                  className="flex-1 min-h-[44px] rounded-full bg-gradient-to-r from-amber-500 to-orange-600 text-[#1c0a00] font-bold text-sm flex items-center justify-center gap-1.5 hover:brightness-105"
                >
                  <Video className="w-4 h-4" />
                  <span>{isBn ? 'ওয়েটিং রুম' : 'Waiting room'}</span>
                </Link>
                <Link
                  to="/dashboard/appointments"
                  className="min-h-[44px] px-4 rounded-full border border-stone-300 dark:border-white/15 text-sm font-semibold flex items-center"
                >
                  {isBn ? 'বিস্তারিত' : 'Details'}
                </Link>
              </div>
            </>
          ) : (
            <div className="text-center space-y-3 my-auto">
              <Calendar className="w-8 h-8 text-orange-500 mx-auto" />
              <h4 className="font-bold text-sm text-stone-900 dark:text-stone-50">
                {isBn ? 'কোনো ভিজিট নির্ধারিত নেই' : 'No upcoming visits scheduled'}
              </h4>
              <Link
                to="/doctors"
                className="inline-flex min-h-[44px] items-center px-5 rounded-full bg-gradient-to-r from-amber-500 to-orange-600 text-[#1c0a00] font-bold text-sm"
              >
                {t('doctors.bookVisit')}
              </Link>
            </div>
          )}
        </section>
      </div>

      {/* Quick support row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <Link to="/relapse-support" className={`${cardClass} glow-tile p-5 space-y-2 block hover:border-orange-400 dark:hover:border-orange-500/60`}>
          <div className="flex items-center gap-2 text-orange-700 dark:text-orange-300">
            <HeartHandshake className="w-5 h-5 shrink-0" />
            <h4 className="font-bold text-sm">{isBn ? 'আজ কঠিন লাগছে?' : 'Having a hard time today?'}</h4>
          </div>
          <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            {isBn ? 'শান্ত হওয়ার টুল বা জরুরি হেল্পলাইন, কোনো বিচার ছাড়া।' : 'Calming tools or crisis helplines, without judgment.'}
          </p>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-700 dark:text-orange-400">
            {isBn ? 'সাপোর্ট খুলুন' : 'Open gentle support'} <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        <Link to="/chat" className={`${cardClass} glow-tile p-5 space-y-2 block hover:border-orange-400 dark:hover:border-orange-500/60`}>
          <div className="flex items-center gap-2 text-orange-700 dark:text-orange-300">
            <MessageSquareHeart className="w-5 h-5" />
            <h4 className="font-bold text-sm">Pathway AI Companion</h4>
          </div>
          <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            {isBn ? 'ক্রেভিং, স্ট্রেস বা মন খারাপ নিয়ে কথা বলুন।' : 'Talk through cravings, grounding, or stress.'}
          </p>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-700 dark:text-orange-400">
            {isBn ? 'চ্যাট খুলুন' : 'Open AI chat'} <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        <Link to="/dashboard/reports" className={`${cardClass} glow-tile p-5 space-y-2 block hover:border-orange-400 dark:hover:border-orange-500/60`}>
          <div className="flex items-center gap-2 text-orange-700 dark:text-orange-300">
            <FileText className="w-5 h-5" />
            <h4 className="font-bold text-sm">
              {isBn ? 'মেডিকেল রিপোর্ট' : 'Medical Reports'} ({reportsCount})
            </h4>
          </div>
          <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            {isBn ? 'ল্যাব রিপোর্ট আপলোড ও ডাক্তারের সাথে শেয়ার করুন।' : 'Upload lab panels and manage doctor sharing.'}
          </p>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-700 dark:text-orange-400">
            {isBn ? 'রিপোর্ট দেখুন' : 'Manage reports'} <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>
      </div>

      </>
      )}

      <GoalPlayerModal goal={selectedGoal} isOpen={isPlayerOpen} onClose={() => setIsPlayerOpen(false)} onComplete={handleGoalDone} />
      <Celebration
        show={celebrationData.show}
        title={celebrationData.title}
        subtitle={celebrationData.subtitle}
        points={celebrationData.points}
        onClose={() => setCelebrationData((c) => ({ ...c, show: false }))}
      />
    </div>
  );
};
