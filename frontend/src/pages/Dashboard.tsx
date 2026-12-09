import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sun,
  Flame,
  CheckCircle2,
  Calendar,
  MessageSquareHeart,
  ArrowRight,
  Smile,
  Sparkles,
  ChevronRight,
  Video,
  Clock,
  HeartHandshake,
  FileText
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { completeDailyGoal, fetchGoalsFromBackend } from '../services/goals';
import { fetchAppointmentsFromBackend } from '../services/appointments';
import { api } from '../services/api';
import { GoalPlayerModal } from '../components/goals/GoalPlayerModal';
import { Celebration } from '../components/common/Celebration';
import { Appointment, Goal } from '../types';

export const Dashboard: React.FC = () => {
  const { currentUser } = useAuth();
  const { language, t } = useLanguage();
  const isBn = language === 'bn';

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
  const [todaysMood, setTodaysMood] = useState<string | null>(null);
  const [moodSaved, setMoodSaved] = useState(false);

  const loadDashboardData = async () => {
    const [freshGoals, freshApts, progRes, repRes] = await Promise.all([
      fetchGoalsFromBackend(),
      fetchAppointmentsFromBackend(),
      api.get('/progress'),
      api.get('/reports'),
    ]);
    setGoals(freshGoals);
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

  const nextVisit = appointmentsList.find(
    (a) => a.status === 'confirmed' || a.status === 'requested' || a.status === 'pending'
  );

  const completedCount = goals.filter((g) => g.completed).length;
  const totalGoals = goals.length;
  const progressPercent = totalGoals > 0 ? Math.round((completedCount / totalGoals) * 100) : 0;

  const handleStartGoal = (goal: Goal) => {
    setSelectedGoal(goal);
    setIsPlayerOpen(true);
  };

  const handleGoalDone = async (goal: Goal) => {
    const res = completeDailyGoal(goal.id);
    if (res.success) {
      await loadDashboardData();
      setCelebrationData({
        show: true,
        title: isBn ? 'চমৎকার সম্পন্ন করেছেন!' : 'Wonderful Habit Complete!',
        subtitle: `You earned +${res.pointsEarned} points.`,
        points: res.pointsEarned,
      });
    }
  };

  const handleMoodSelect = async (moodKey: string) => {
    setTodaysMood(moodKey);
    const res = await api.post('/progress/checkins', { mood: moodKey, cravingLevel: 0, triggers: [] });
    if (res.success) {
      setMoodSaved(true);
      setTimeout(() => setMoodSaved(false), 2500);
      loadDashboardData();
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="bg-gradient-to-r from-blue-800 via-blue-700 to-blue-700 text-white rounded-3xl p-6 sm:p-8 shadow-md">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-xs font-medium backdrop-blur-sm">
              <Sun className="w-3.5 h-3.5 text-amber-300" />
              <span>{isBn ? 'শুভ দিন' : 'Patient Recovery Dashboard'}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {isBn
                ? `স্বাগতম, ${currentUser?.fullName || currentUser?.nickname}!`
                : `Welcome back, ${currentUser?.fullName || currentUser?.nickname}!`}
            </h1>
            <p className="text-blue-100 text-xs sm:text-sm max-w-lg leading-relaxed">
              Your private space for daily calming habits, appointments, and secure medical reports.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-3.5 text-center min-w-[100px]">
              <div className="flex items-center justify-center gap-1 text-amber-300 font-bold text-lg sm:text-xl">
                <Flame className="w-5 h-5 fill-amber-400" />
                <span>{progressSummary.activeDays}</span>
              </div>
              <span className="text-[10px] text-blue-100 block uppercase tracking-wider font-semibold mt-0.5">
                Active Days
              </span>
            </div>

            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-3.5 text-center min-w-[100px]">
              <div className="flex items-center justify-center gap-1 text-blue-200 font-bold text-lg sm:text-xl">
                <Sparkles className="w-5 h-5" />
                <span>{progressSummary.totalPoints}</span>
              </div>
              <span className="text-[10px] text-blue-100 block uppercase tracking-wider font-semibold mt-0.5">
                {t('common.points')}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-6 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-5">
            <div className="space-y-1 text-center sm:text-left">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                Today's Rhythms
              </span>
              <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">
                {completedCount} of {totalGoals} Goals Completed
              </h2>
              <p className="text-xs text-stone-500">
                Small 2-to-10 minute habits stored directly in your Pathway account.
              </p>
            </div>

            <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90">
                <circle cx="40" cy="40" r="32" className="stroke-stone-100 dark:stroke-stone-800" strokeWidth="8" fill="transparent" />
                <circle
                  cx="40"
                  cy="40"
                  r="32"
                  className="stroke-blue-600 transition-all duration-700"
                  strokeWidth="8"
                  strokeDasharray={201}
                  strokeDashoffset={201 - (201 * progressPercent) / 100}
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>
              <span className="absolute font-bold text-sm">{progressPercent}%</span>
            </div>
          </div>

          <div className="space-y-3">
            {goals.slice(0, 4).map((goal) => (
              <div
                key={goal.id}
                className="p-4 sm:p-5 rounded-2xl border bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 shadow-xs flex items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-700 flex items-center justify-center shrink-0">
                    {goal.completed ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-stone-900 dark:text-stone-100">{goal.title}</h4>
                    <p className="text-xs text-stone-500 mt-0.5 line-clamp-1">{goal.description}</p>
                    <span className="text-[11px] text-stone-400 mt-1 block">+{goal.pointsReward} pts</span>
                  </div>
                </div>
                <div className="shrink-0">
                  {goal.completed ? (
                    <span className="text-xs font-semibold text-blue-600 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t('common.done')}</span>
                    </span>
                  ) : (
                    <button
                      onClick={() => handleStartGoal(goal)}
                      className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs"
                    >
                      {t('common.start')}
                    </button>
                  )}
                </div>
              </div>
            ))}
            <div className="text-right pt-1">
              <Link to="/goals" className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1">
                <span>View all Daily Goals</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Smile className="w-4 h-4 text-blue-600" />
                <span>How are you feeling right now?</span>
              </h3>
              {moodSaved && <span className="text-xs font-semibold text-emerald-600">Saved to your log</span>}
            </div>
            <div className="grid grid-cols-5 gap-2 pt-1">
              {[
                { key: 'peaceful', label: 'Peaceful', emoji: '🌿' },
                { key: 'good', label: 'Good', emoji: '☀️' },
                { key: 'neutral', label: 'Neutral', emoji: '☁️' },
                { key: 'struggling', label: 'Struggling', emoji: '🌊' },
                { key: 'heavy', label: 'Heavy', emoji: '🌧️' },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => handleMoodSelect(m.key)}
                  className={`p-2.5 rounded-2xl border text-center transition flex flex-col items-center gap-1 ${
                    todaysMood === m.key
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 font-bold'
                      : 'border-stone-200 dark:border-stone-800 hover:bg-stone-50'
                  }`}
                >
                  <span className="text-xl">{m.emoji}</span>
                  <span className="text-[11px]">{m.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {nextVisit ? (
            <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">Upcoming Doctor Visit</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 font-semibold uppercase">
                  {nextVisit.status}
                </span>
              </div>
              <div>
                <h4 className="font-bold text-sm">{nextVisit.doctorName}</h4>
                <p className="text-xs text-stone-500">{nextVisit.time} &bull; {nextVisit.date}</p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to={`/waiting-room/${nextVisit.id}`}
                  className="flex-1 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs text-center flex items-center justify-center gap-1.5"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>Waiting Room</span>
                </Link>
                <Link to="/dashboard/appointments" className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs font-semibold">
                  Details
                </Link>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-5 shadow-xs text-center space-y-3">
              <Calendar className="w-8 h-8 text-stone-400 mx-auto" />
              <h4 className="font-bold text-sm">No upcoming visits scheduled</h4>
              <Link to="/doctors" className="inline-block px-4 py-2 rounded-xl bg-blue-700 text-white font-semibold text-xs">
                {t('doctors.bookVisit')}
              </Link>
            </div>
          )}

          <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold">
              <FileText className="w-4 h-4 text-blue-600" />
              <span>Medical Reports ({reportsCount})</span>
            </div>
            <p className="text-xs text-stone-500">Upload lab panels and manage doctor sharing permissions.</p>
            <Link to="/dashboard/reports" className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1">
              <span>Manage Reports</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/60 rounded-3xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300">
              <HeartHandshake className="w-4 h-4 shrink-0" />
              <h4 className="font-bold text-sm">Having a hard time today?</h4>
            </div>
            <p className="text-xs text-rose-900/80 dark:text-rose-200/80 leading-relaxed">
              Access calming coping tools or immediate crisis helplines without judgment.
            </p>
            <Link to="/relapse-support" className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 hover:underline">
              <span>Open Gentle Support</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 rounded-3xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-blue-800 dark:text-blue-200">
              <MessageSquareHeart className="w-4 h-4" />
              <h4 className="font-bold text-sm">Pathway AI Companion</h4>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Talk through cravings, grounding, or stress with Pathway AI.
            </p>
            <Link to="/chat" className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1 pt-1">
              <span>Open AI Chat</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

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
