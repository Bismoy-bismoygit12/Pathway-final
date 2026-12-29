'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from '@/lib/router';
import {
  CheckCircle2,
  Clock,
  Stethoscope,
  Play,
  Heart,
  Sun,
  Sunset,
  Moon,
  Brain,
  Sparkles,
  Flame,
  ChevronDown,
  ChevronUp,
  BookOpen,
  ArrowRight,
  CalendarDays
} from '@/lib/icons';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  completeDailyGoal,
  getTodaysPlan,
  getGoalHistory,
  getGoalStreak,
  localDateKey,
  GOALS_CHANGED_EVENT
} from '../services/goals';
import { getCbtProgress, getCurrentModule, getOverallProgress } from '../services/cbtProgress';
import { Goal } from '../types';
import { GoalPlayerModal } from '../components/goals/GoalPlayerModal';
import { Celebration } from '../components/common/Celebration';

type SectionKey = 'doctor' | 'morning' | 'program' | 'day' | 'evening' | 'choice';

function sectionOf(goal: Goal): SectionKey {
  if (goal.source === 'doctor') return 'doctor';
  if (goal.source === 'choice') return 'choice';
  if (goal.programItemId || goal.id.startsWith('practice-')) return 'program';
  if (goal.timeOfDay === 'morning') return 'morning';
  if (goal.timeOfDay === 'evening') return 'evening';
  return 'day';
}

export const DailyGoals: React.FC = () => {
  const { currentUser, updateCurrentUser } = useAuth();
  const { language, t } = useLanguage();
  const isBn = language === 'bn';
  const navigate = useNavigate();
  const userId = currentUser?.id;

  const [plan, setPlan] = useState(() => getTodaysPlan(userId));
  const [expanded, setExpanded] = useState<string | null>(null);
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [celebrationData, setCelebrationData] = useState({ show: false, title: '', subtitle: '', points: 0 });

  const refresh = () => setPlan(getTodaysPlan(userId));

  useEffect(() => {
    refresh();
    window.addEventListener(GOALS_CHANGED_EVENT, refresh);
    // A new day starts a new plan, even if the page stays open overnight.
    const timer = setInterval(() => {
      if (getTodaysPlan(userId).date !== plan.date) refresh();
    }, 60000);
    return () => {
      window.removeEventListener(GOALS_CHANGED_EVENT, refresh);
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const goals = plan.goals;
  const coreGoals = goals.filter((g) => g.source !== 'choice');
  const doneCore = coreGoals.filter((g) => g.completed).length;
  const percent = coreGoals.length ? Math.round((doneCore / coreGoals.length) * 100) : 0;
  const pointsToday = goals.filter((g) => g.completed).reduce((sum, g) => sum + g.pointsReward, 0);
  const streak = getGoalStreak(userId);

  const cbt = getCbtProgress(userId);
  const currentModule = getCurrentModule(cbt);
  const overall = getOverallProgress(cbt);

  const history = getGoalHistory(userId);
  const last7 = useMemo(() => {
    const days: { key: string; label: string; ratio: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = localDateKey(d);
      const h = history[key];
      days.push({
        key,
        label: d.toLocaleDateString(isBn ? 'bn-BD' : 'en-US', { weekday: 'short' }),
        ratio: h && h.total ? h.done / h.total : 0
      });
    }
    return days;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, isBn]);

  const sections: { key: SectionKey; title: string; hint: string; icon: React.ElementType; color: string }[] = [
    {
      key: 'doctor',
      title: isBn ? 'চিকিৎসকের দেওয়া লক্ষ্য' : 'From your doctor',
      hint: isBn ? 'আপনার ভিজিটের পর ডাক্তারের পরামর্শ।' : 'Recommended by your psychiatrist after a visit.',
      icon: Stethoscope,
      color: 'text-indigo-600'
    },
    {
      key: 'morning',
      title: isBn ? 'সকাল' : 'Morning',
      hint: isBn ? 'দিনটা উদ্দেশ্য নিয়ে শুরু করুন।' : 'Start the day with intention.',
      icon: Sun,
      color: 'text-amber-500'
    },
    {
      key: 'program',
      title: isBn ? 'আজকের CBT সেশন' : "Today's CBT session",
      hint: isBn ? 'আপনার রিকভারি প্রোগ্রামের পরের ধাপ ও অনুশীলন।' : 'The next step of your recovery program, plus practice.',
      icon: Brain,
      color: 'text-violet-600'
    },
    {
      key: 'day',
      title: isBn ? 'দিনের বেলা' : 'During the day',
      hint: isBn ? 'ক্রেভিং সামলানোর দক্ষতা ও সুস্থ রুটিন।' : 'Coping skills and a healthy routine.',
      icon: Sunset,
      color: 'text-orange-500'
    },
    {
      key: 'evening',
      title: isBn ? 'সন্ধ্যা' : 'Evening',
      hint: isBn ? 'দিনটা ফিরে দেখুন, কালকের জন্য প্রস্তুত হন।' : 'Look back on the day and prepare for tomorrow.',
      icon: Moon,
      color: 'text-blue-600'
    },
    {
      key: 'choice',
      title: isBn ? 'বাড়তি কাজ (ঐচ্ছিক)' : 'Extra activities (optional)',
      hint: isBn ? 'সময় থাকলে যেকোনোটি বেছে নিন।' : 'Pick any of these if you have time.',
      icon: Sparkles,
      color: 'text-emerald-600'
    }
  ];

  const handleStartGoal = (goal: Goal) => {
    if (goal.programItemId) {
      navigate(`/program?item=${goal.programItemId}`);
      return;
    }
    setSelectedGoal(goal);
    setIsPlayerOpen(true);
  };

  const handleGoalDone = (goal: Goal, reflection?: string) => {
    const res = completeDailyGoal(goal.id, reflection, userId);
    if (!res.success) return;
    refresh();
    if (currentUser && res.pointsEarned) {
      updateCurrentUser({ points: (currentUser.points || 0) + res.pointsEarned });
    }
    const after = getTodaysPlan(userId).goals.filter((g) => g.source !== 'choice');
    const allDone = after.every((g) => g.completed);
    setCelebrationData({
      show: true,
      title: allDone
        ? isBn
          ? 'আজকের সব লক্ষ্য সম্পন্ন!'
          : 'All of today\'s goals are done!'
        : isBn
          ? 'লক্ষ্য সম্পন্ন হয়েছে!'
          : 'Goal Complete!',
      subtitle: isBn
        ? `আপনি +${res.pointsEarned} পয়েন্ট পেয়েছেন। নিজের প্রতি মমতা রাখুন।`
        : `You earned +${res.pointsEarned} points. Great job taking care of yourself today.`,
      points: res.pointsEarned
    });
  };

  const dateLabel = new Date().toLocaleDateString(isBn ? 'bn-BD' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });

  const renderGoal = (goal: Goal) => {
    const isOpen = expanded === goal.id;
    const why = isBn ? goal.whyItHelpsBn || goal.whyItHelps : goal.whyItHelps;
    return (
      <div
        key={goal.id}
        className={`rounded-3xl border transition-all ${
          goal.completed
            ? 'bg-stone-50 dark:bg-slate-900/40 border-stone-200 dark:border-stone-800'
            : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 shadow-xs hover:border-blue-300'
        }`}
      >
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 mt-0.5 ${
                goal.completed
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : goal.programItemId
                    ? 'bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300'
                    : 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
              }`}
            >
              {goal.completed ? (
                <CheckCircle2 className="w-6 h-6" />
              ) : goal.programItemId ? (
                <BookOpen className="w-6 h-6" />
              ) : (
                <Clock className="w-6 h-6" />
              )}
            </div>

            <div className="space-y-1 min-w-0">
              {goal.programItemId && (
                <div className="text-[11px] font-semibold text-violet-700 dark:text-violet-300">
                  {isBn ? goal.programLabelBn : goal.programLabel}
                </div>
              )}
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className={`font-bold text-base ${goal.completed ? 'text-stone-500 line-through decoration-1' : 'text-stone-900 dark:text-stone-100'}`}>
                  {isBn ? goal.titleBn : goal.title}
                </h3>
                {goal.doctorName && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
                    {goal.doctorName}
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed max-w-xl">
                {isBn ? goal.descriptionBn : goal.description}
              </p>
              <div className="flex items-center gap-3 text-[11px] text-stone-500 pt-1 flex-wrap">
                <span>{isBn ? `${goal.durationMinutes} মিনিট` : `${goal.durationMinutes} min`}</span>
                <span>&bull;</span>
                <span className="text-blue-700 dark:text-blue-400 font-semibold">
                  +{goal.pointsReward} {isBn ? 'পয়েন্ট' : 'points'}
                </span>
                {(why || goal.steps?.length > 0) && !goal.programItemId && (
                  <>
                    <span>&bull;</span>
                    <button
                      type="button"
                      onClick={() => setExpanded(isOpen ? null : goal.id)}
                      className="inline-flex items-center gap-0.5 font-semibold text-stone-600 dark:text-stone-300 hover:text-blue-700"
                      aria-expanded={isOpen}
                    >
                      {isBn ? 'বিস্তারিত' : 'Details'}
                      {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="shrink-0 pt-2 sm:pt-0">
            {goal.completed ? (
              <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold text-xs">
                <CheckCircle2 className="w-4 h-4" />
                <span>{isBn ? 'সম্পন্ন' : 'Completed'}</span>
              </span>
            ) : (
              <button
                onClick={() => handleStartGoal(goal)}
                className={`w-full sm:w-auto px-5 py-2.5 rounded-xl text-white font-semibold text-xs transition shadow-sm flex items-center justify-center gap-1.5 ${
                  goal.programItemId ? 'bg-violet-700 hover:bg-violet-800' : 'bg-blue-700 hover:bg-blue-800'
                }`}
              >
                {goal.programItemId ? <BookOpen className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{goal.programItemId ? (isBn ? 'সেশন খুলুন' : 'Open session') : t('goals.startGoal')}</span>
              </button>
            )}
          </div>
        </div>

        {isOpen && (
          <div className="px-5 pb-5 -mt-1 space-y-3 text-xs">
            {why && (
              <p className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 leading-relaxed">
                <span className="font-bold">{isBn ? 'কেন এটা কাজে লাগে: ' : 'Why this helps: '}</span>
                {why}
              </p>
            )}
            <ol className="list-decimal pl-5 space-y-1 text-stone-700 dark:text-stone-300">
              {goal.steps.map((st, i) => (
                <li key={i}>{isBn ? st.textBn : st.text}</li>
              ))}
            </ol>
          </div>
        )}

        {goal.completed && goal.reflection && (
          <div className="px-5 pb-4 -mt-1 text-xs text-stone-600 dark:text-stone-400 italic">“{goal.reflection}”</div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-8 pb-12 max-w-4xl mx-auto">
      {/* Header */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-blue-700 dark:text-blue-300 flex items-center gap-1.5">
          <CalendarDays className="w-3.5 h-3.5" />
          <span>
            {isBn ? `রিকভারি প্রোগ্রামের ${plan.dayNumber} নম্বর দিন` : `Day ${plan.dayNumber} of your recovery program`} · {dateLabel}
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100">{t('goals.title')}</h1>
        <p className="text-stone-600 dark:text-stone-400 text-xs sm:text-sm leading-relaxed">
          {isBn
            ? 'প্রতিদিন নতুন লক্ষ্য ও কাজ আসে, আপনার CBT প্রোগ্রামের সাথে মিলিয়ে। সকাল, দিন ও সন্ধ্যার জন্য ছোট ছোট ধাপ।'
            : 'You get a fresh set of goals and activities every day, matched to your CBT program. Small steps for morning, day and evening.'}
        </p>
      </div>

      {/* Today summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
          <div className="text-xs text-stone-500">{isBn ? 'আজকের অগ্রগতি' : "Today's progress"}</div>
          <div className="text-2xl font-extrabold text-stone-900 dark:text-stone-100 mt-1">
            {doneCore}/{coreGoals.length}
          </div>
          <div className="w-full h-2 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden mt-2">
            <div className="h-full bg-blue-600 rounded-full transition-all duration-500" style={{ width: `${percent}%` }} />
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
          <div className="text-xs text-stone-500 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-orange-500" />
            {isBn ? 'ধারাবাহিকতা' : 'Streak'}
          </div>
          <div className="text-2xl font-extrabold text-stone-900 dark:text-stone-100 mt-1">
            {streak} {isBn ? 'দিন' : streak === 1 ? 'day' : 'days'}
          </div>
          <div className="flex gap-1 mt-2" aria-label={isBn ? 'গত ৭ দিন' : 'Last 7 days'}>
            {last7.map((d) => (
              <div key={d.key} className="flex-1 text-center">
                <div
                  className={`h-2 rounded-full ${
                    d.ratio >= 0.8 ? 'bg-emerald-500' : d.ratio > 0 ? 'bg-emerald-300' : 'bg-stone-200 dark:bg-stone-700'
                  }`}
                />
                <div className="text-[9px] text-stone-400 mt-0.5">{d.label}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
          <div className="text-xs text-stone-500">{isBn ? 'আজকের পয়েন্ট' : 'Points today'}</div>
          <div className="text-2xl font-extrabold text-blue-700 dark:text-blue-300 mt-1">+{pointsToday}</div>
          <div className="text-[11px] text-stone-500 mt-2">
            {isBn ? 'কাল নতুন লক্ষ্য আসবে।' : 'New goals arrive tomorrow.'}
          </div>
        </div>
      </div>

      {/* CBT program banner */}
      <Link
        to="/program"
        className="block p-5 rounded-3xl bg-gradient-to-r from-violet-700 to-indigo-700 text-white shadow-md hover:shadow-lg transition"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-violet-200">
              {isBn ? 'CBT রিকভারি প্রোগ্রাম' : 'CBT Recovery Program'}
            </div>
            <div className="font-bold text-base sm:text-lg">
              {isBn
                ? `মডিউল ${currentModule.number}: ${currentModule.title.bn}`
                : `Module ${currentModule.number}: ${currentModule.title.en}`}
            </div>
            <div className="text-xs text-violet-100">
              {isBn
                ? `${overall.done}/${overall.total} ধাপ সম্পন্ন · ৮টি মডিউল`
                : `${overall.done} of ${overall.total} steps done · 8 modules`}
            </div>
          </div>
          <ArrowRight className="w-6 h-6 shrink-0" />
        </div>
        <div className="w-full h-1.5 rounded-full bg-white/20 overflow-hidden mt-3">
          <div className="h-full bg-white rounded-full" style={{ width: `${overall.percent}%` }} />
        </div>
      </Link>

      {/* Encouraging Banner */}
      <div className="p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 flex items-center gap-3 text-xs text-blue-800 dark:text-blue-200">
        <Heart className="w-4 h-4 text-rose-500 shrink-0" />
        <span>
          {isBn
            ? 'মনে রাখবেন: কোনো দিন মিস হলে তা কখনো আপনার অতীত অর্জন মুছে দেয় না। আজ এখান থেকেই শুরু করুন।'
            : 'Remember: Missing a day never erases your progress. Be proud of taking time for yourself today.'}
        </span>
      </div>

      {/* Sections */}
      {sections.map((sec) => {
        const list = goals.filter((g) => sectionOf(g) === sec.key);
        if (list.length === 0) return null;
        const Icon = sec.icon;
        return (
          <section key={sec.key} className="space-y-3">
            <div className="flex items-end justify-between gap-2">
              <div>
                <h2 className="font-bold text-lg text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <Icon className={`w-5 h-5 ${sec.color}`} />
                  {sec.title}
                </h2>
                <p className="text-xs text-stone-500">{sec.hint}</p>
              </div>
              <span className="text-xs font-semibold text-stone-500">
                {list.filter((g) => g.completed).length}/{list.length}
              </span>
            </div>
            <div className="space-y-3">{list.map(renderGoal)}</div>
          </section>
        );
      })}

      <GoalPlayerModal
        goal={selectedGoal}
        isOpen={isPlayerOpen}
        onClose={() => setIsPlayerOpen(false)}
        onComplete={handleGoalDone}
      />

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
