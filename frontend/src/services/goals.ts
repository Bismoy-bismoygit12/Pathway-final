import { Goal } from '../types';
import { api } from './api';
import { BODY_POOL, CHOICE_POOL, COPING_POOL, EVENING_POOL, GoalTemplate, MORNING_POOL } from '../data/dailyGoalPool';
import { getCbtProgress, getCurrentModule, getNextProgramItem } from './cbtProgress';

// The daily plan is rebuilt every new calendar day. Each day picks a different
// activity from each pool, adds today's CBT program session and a practice task
// from the module the user is on, so the goals change and follow the program.

type UserId = string | number | null | undefined;

interface DailyPlan {
  date: string;
  dayNumber: number;
  goals: Goal[];
}

export interface DayHistory {
  done: number;
  total: number;
}

export const GOALS_CHANGED_EVENT = 'pathway:goals-changed';

const planKey = (u: UserId) => `pathway_daily_plan_${u ?? 'guest'}`;
const historyKey = (u: UserId) => `pathway_goal_history_${u ?? 'guest'}`;
const DOCTOR_GOALS_KEY = 'pathway_doctor_goals';

export function localDateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function daysBetween(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.split('-').map(Number);
  const [ty, tm, td] = toKey.split('-').map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
}

function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

/** Picks a different item each consecutive day (rotates through the pool). */
function pickForDay<T>(pool: T[], dayIndex: number, salt: string): T {
  return pool[(dayIndex + hash(salt)) % pool.length];
}

function fromTemplate(t: GoalTemplate, source: Goal['source']): Goal {
  return {
    id: t.key,
    goalKey: t.key,
    title: t.title,
    titleBn: t.titleBn,
    category: t.category,
    timeOfDay: t.timeOfDay,
    durationMinutes: t.durationMinutes,
    minDurationSeconds: t.minDurationSeconds,
    pointsReward: t.pointsReward,
    source,
    completed: false,
    description: t.description,
    descriptionBn: t.descriptionBn,
    whyItHelps: t.whyItHelps,
    whyItHelpsBn: t.whyItHelpsBn,
    steps: t.steps,
    reflectionPrompt: t.reflectionPrompt,
    reflectionPromptBn: t.reflectionPromptBn
  };
}

function buildProgramGoals(userId: UserId, dayIndex: number): Goal[] {
  const progress = getCbtProgress(userId);
  const next = getNextProgramItem(progress);
  const module = getCurrentModule(progress);
  const goals: Goal[] = [];

  if (next) {
    const { item } = next;
    const isLesson = item.kind === 'lesson';
    goals.push({
      id: `cbt-${item.id}`,
      goalKey: `cbt-${item.id}`,
      programItemId: item.id,
      programLabel: `Module ${next.module.number}: ${next.module.title.en}`,
      programLabelBn: `মডিউল ${next.module.number}: ${next.module.title.bn}`,
      title: `CBT Session: ${item.title.en}`,
      titleBn: `CBT সেশন: ${item.title.bn}`,
      category: 'cbt',
      timeOfDay: 'anytime',
      durationMinutes: item.minutes,
      minDurationSeconds: 0,
      pointsReward: isLesson ? 40 : 50,
      source: 'suggested',
      completed: false,
      description: isLesson
        ? `Today's lesson from your CBT recovery program (Module ${next.module.number}: ${next.module.title.en}).`
        : `Today's worksheet from your CBT recovery program (Module ${next.module.number}: ${next.module.title.en}).`,
      descriptionBn: isLesson
        ? `আপনার CBT রিকভারি প্রোগ্রামের আজকের পাঠ (মডিউল ${next.module.number}: ${next.module.title.bn})।`
        : `আপনার CBT রিকভারি প্রোগ্রামের আজকের ওয়ার্কশিট (মডিউল ${next.module.number}: ${next.module.title.bn})।`,
      whyItHelps: next.module.goal.en,
      whyItHelpsBn: next.module.goal.bn,
      steps: isLesson
        ? [
            { text: 'Open the session and read the lesson slowly.', textBn: 'সেশনটি খুলে পাঠটি ধীরে পড়ুন।' },
            { text: 'Read the key points and think of an example from your own life.', textBn: 'মূল কথাগুলো পড়ুন এবং নিজের জীবন থেকে একটি উদাহরণ ভাবুন।' },
            { text: 'Mark the lesson as done.', textBn: 'পাঠটি সম্পন্ন হিসেবে চিহ্নিত করুন।' }
          ]
        : [
            { text: 'Open the worksheet in a quiet place.', textBn: 'শান্ত জায়গায় ওয়ার্কশিটটি খুলুন।' },
            { text: 'Answer each question honestly. There are no wrong answers.', textBn: 'প্রতিটি প্রশ্নের সৎ উত্তর দিন। কোনো ভুল উত্তর নেই।' },
            { text: 'Save it. You can come back and edit it any time.', textBn: 'সেভ করুন। যেকোনো সময় ফিরে এসে বদলাতে পারবেন।' }
          ]
    });
  }

  const practice = module.practice[dayIndex % module.practice.length];
  goals.push({
    id: `practice-${module.id}`,
    goalKey: `practice-${module.id}`,
    title: `Practice: ${module.title.en}`,
    titleBn: `অনুশীলন: ${module.title.bn}`,
    category: 'cbt',
    timeOfDay: 'day',
    durationMinutes: 5,
    minDurationSeconds: 30,
    pointsReward: 30,
    source: 'suggested',
    completed: false,
    description: practice.en,
    descriptionBn: practice.bn,
    whyItHelps: 'CBT works through practice between sessions. Using a skill in real life is what makes it stick.',
    whyItHelpsBn: 'সেশনের মাঝের অনুশীলনের মাধ্যমেই CBT কাজ করে। বাস্তব জীবনে দক্ষতা ব্যবহার করলেই তা স্থায়ী হয়।',
    steps: [
      { text: practice.en, textBn: practice.bn },
      { text: 'Notice what happened: thoughts, feelings, and what you did.', textBn: 'কী হলো খেয়াল করুন: চিন্তা, অনুভূতি, আর আপনি কী করলেন।' },
      { text: 'Write one line about how it went.', textBn: 'কেমন গেল এক লাইনে লিখুন।' }
    ],
    reflectionPrompt: 'How did the practice go?',
    reflectionPromptBn: 'অনুশীলন কেমন গেল?'
  });

  return goals;
}

function getDoctorGoalTemplates(): Goal[] {
  try {
    const raw = localStorage.getItem(DOCTOR_GOALS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function buildPlan(userId: UserId, date: string): DailyPlan {
  const start = localDateKey(new Date(getCbtProgress(userId).startedAt));
  const dayIndex = Math.max(0, daysBetween(start, date));
  const salt = String(userId ?? 'guest');

  const doctorGoals = getDoctorGoalTemplates().map((g) => ({ ...g, completed: false, completedAt: undefined, reflection: undefined }));

  const core: Goal[] = [
    fromTemplate(pickForDay(MORNING_POOL, dayIndex, `${salt}-am`), 'suggested'),
    ...buildProgramGoals(userId, dayIndex),
    fromTemplate(pickForDay(COPING_POOL, dayIndex, `${salt}-cope`), 'suggested'),
    fromTemplate(pickForDay(BODY_POOL, dayIndex, `${salt}-body`), 'suggested'),
    fromTemplate(pickForDay(EVENING_POOL, dayIndex, `${salt}-pm`), 'suggested')
  ];

  const choiceStart = (dayIndex * 3 + hash(`${salt}-x`)) % CHOICE_POOL.length;
  const choices = [0, 1, 2].map((i) => fromTemplate(CHOICE_POOL[(choiceStart + i) % CHOICE_POOL.length], 'choice'));

  return { date, dayNumber: dayIndex + 1, goals: [...doctorGoals, ...core, ...choices] };
}

function readPlan(userId: UserId): DailyPlan | null {
  try {
    const raw = localStorage.getItem(planKey(userId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writePlan(userId: UserId, plan: DailyPlan) {
  localStorage.setItem(planKey(userId), JSON.stringify(plan));
  const history = getGoalHistory(userId);
  history[plan.date] = { done: plan.goals.filter((g) => g.completed).length, total: plan.goals.length };
  localStorage.setItem(historyKey(userId), JSON.stringify(history));
  window.dispatchEvent(new CustomEvent(GOALS_CHANGED_EVENT));
}

/** Today's plan. A new plan with new goals is created when the date changes. */
export function getTodaysPlan(userId?: UserId): DailyPlan {
  const today = localDateKey();
  const existing = readPlan(userId);
  if (existing && existing.date === today && Array.isArray(existing.goals)) {
    // Keep the CBT session goal in step with the program if the user moved ahead.
    const progress = getCbtProgress(userId);
    let changed = false;
    existing.goals.forEach((g) => {
      if (g.programItemId && !g.completed && progress.completed[g.programItemId]) {
        g.completed = true;
        g.completedAt = progress.completed[g.programItemId];
        syncCompletion(g);
        changed = true;
      }
    });
    if (changed) writePlan(userId, existing);
    return existing;
  }
  const plan = buildPlan(userId, today);
  writePlan(userId, plan);
  return plan;
}

export function getDailyGoals(userId?: UserId): Goal[] {
  return getTodaysPlan(userId).goals;
}

export function saveDailyGoals(goals: Goal[], userId?: UserId) {
  const plan = getTodaysPlan(userId);
  writePlan(userId, { ...plan, goals });
}

/** Kept for existing callers: goals now come from the local daily plan. */
export async function fetchGoalsFromBackend(userId?: UserId): Promise<Goal[]> {
  return getDailyGoals(userId);
}

export function getGoalHistory(userId?: UserId): Record<string, DayHistory> {
  try {
    const raw = localStorage.getItem(historyKey(userId));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

/** Consecutive days (ending today or yesterday) with at least one finished goal. */
export function getGoalStreak(userId?: UserId): number {
  const history = getGoalHistory(userId);
  const d = new Date();
  if (!(history[localDateKey(d)]?.done > 0)) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (history[localDateKey(d)]?.done > 0) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

function syncCompletion(goal: Goal) {
  api
    .post('/goals/complete', {
      goalId: goal.goalKey || goal.id,
      title: goal.title,
      points: goal.pointsReward
    })
    .catch((e) => console.warn('Goal completion sync pending', e));
}

export function completeDailyGoal(
  goalId: string,
  reflection?: string,
  userId?: UserId
): { success: boolean; goal?: Goal; pointsEarned: number } {
  const plan = getTodaysPlan(userId);
  const goal = plan.goals.find((g) => String(g.id) === String(goalId));
  if (!goal) return { success: false, pointsEarned: 0 };
  if (goal.completed) return { success: true, goal, pointsEarned: 0 };

  goal.completed = true;
  goal.completedAt = new Date().toISOString();
  if (reflection && reflection.trim()) goal.reflection = reflection.trim().slice(0, 2000);
  writePlan(userId, plan);
  syncCompletion(goal);

  return { success: true, goal, pointsEarned: goal.pointsReward };
}

/** Called by the CBT program when a lesson or worksheet is finished. */
export function completeProgramGoal(userId: UserId, programItemId: string) {
  const plan = getTodaysPlan(userId);
  const goal = plan.goals.find((g) => g.programItemId === programItemId);
  if (!goal || goal.completed) return { success: false, pointsEarned: 0 };
  return completeDailyGoal(goal.id, undefined, userId);
}

export function addDoctorGoal(goal: Omit<Goal, 'id' | 'completed' | 'source'>): Goal {
  const id = `doc-${Date.now()}`;
  const newGoal: Goal = { ...goal, id, goalKey: id, source: 'doctor', completed: false, timeOfDay: goal.timeOfDay || 'anytime' };
  const list = getDoctorGoalTemplates();
  list.unshift(newGoal);
  localStorage.setItem(DOCTOR_GOALS_KEY, JSON.stringify(list.slice(0, 10)));
  // Show it in today's plan right away.
  Object.keys(localStorage)
    .filter((k) => k.startsWith('pathway_daily_plan_'))
    .forEach((k) => {
      try {
        const plan: DailyPlan = JSON.parse(localStorage.getItem(k) || '');
        if (!plan.goals.some((g) => g.id === id)) {
          plan.goals.unshift(newGoal);
          localStorage.setItem(k, JSON.stringify(plan));
        }
      } catch {
        /* ignore broken entries */
      }
    });
  return newGoal;
}
