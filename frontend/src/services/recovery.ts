import { useEffect, useState } from 'react';
import { Goal } from '../types';
import { GOALS_CHANGED_EVENT, getGoalHistory, localDateKey } from './goals';
import { readVault, useVaultStatus, vaultUserId, writeVault } from './patientVault';
import { deletePrivateFile, savePrivateFile } from './privateMedia';

// Daily check-ins, craving moments, setbacks, the patient's own reasons, the companion's look and
// reminder times. All of it is private: it lives in the locked data on this device, next to the
// CBT answers. Nothing here is ever taken away from the patient, and a setback never resets a count.

type UserId = string | number | null | undefined;

export type Mood = 'peaceful' | 'good' | 'neutral' | 'struggling' | 'heavy';

export interface DayCheckin {
  mood?: Mood;
  /** 0 to 10 */
  craving?: number;
  skipped?: boolean;
  at: string;
}

export interface CravingMoment {
  id: string;
  at: string;
  outcome?: 'eased' | 'still';
}

export interface Reason {
  id: string;
  kind: 'text' | 'photo' | 'voice';
  text?: string;
  createdAt: string;
}

export interface CompanionLook {
  color: string;
  accessory: string;
  place: string;
}

export interface ReminderSettings {
  enabled: boolean;
  /** One or two times of day, "HH:MM". Never more than two. */
  times: string[];
}

export interface RecoveryData {
  checkins: Record<string, DayCheckin>;
  cravings: CravingMoment[];
  setbacks: string[];
  reasons: Reason[];
  /** What the patient says they used to spend per day, in taka. Never assumed. */
  dailySpend?: number;
  look: CompanionLook;
  seenUnlocks: string[];
  reminder: ReminderSettings;
  remindersShown: { date: string; times: string[] };
  focus?: { date: string; goalId: string };
  /** Last totals the server reported, so goals finished on another device still count on every page. */
  server?: { activeDays: number; goalsDone: number };
}

export const RECOVERY_CHANGED_EVENT = 'pathway:recovery-changed';
export const OPEN_CRAVING_EVENT = 'pathway:open-craving';
export const MAX_REASONS = 12;
export const MAX_VOICE_SECONDS = 60;

const DEFAULT_LOOK: CompanionLook = { color: 'lavender', accessory: 'none', place: 'room' };

const empty = (): RecoveryData => ({
  checkins: {},
  cravings: [],
  setbacks: [],
  reasons: [],
  look: { ...DEFAULT_LOOK },
  seenUnlocks: [],
  reminder: { enabled: false, times: ['20:00'] },
  remindersShown: { date: '', times: [] }
});

export function getRecovery(userId?: UserId): RecoveryData {
  const saved = readVault<Partial<RecoveryData>>(userId, 'recovery');
  const base = empty();
  if (!saved) return base;
  return {
    ...base,
    ...saved,
    look: { ...base.look, ...saved.look },
    reminder: { ...base.reminder, ...saved.reminder },
    remindersShown: { ...base.remindersShown, ...saved.remindersShown }
  };
}

function update(userId: UserId, change: (data: RecoveryData) => void): RecoveryData {
  const data = getRecovery(userId);
  change(data);
  writeVault(userId, 'recovery', data);
  window.dispatchEvent(new CustomEvent(RECOVERY_CHANGED_EVENT));
  return data;
}

/** Re-renders the caller when private recovery data or the goals change. */
export function useRecoveryVersion(): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener(RECOVERY_CHANGED_EVENT, bump);
    window.addEventListener(GOALS_CHANGED_EVENT, bump);
    return () => {
      window.removeEventListener(RECOVERY_CHANGED_EVENT, bump);
      window.removeEventListener(GOALS_CHANGED_EVENT, bump);
    };
  }, []);
  return version;
}

// ---------------------------------------------------------------- Daily check-in
export function getTodaysCheckin(userId?: UserId): DayCheckin | null {
  return getRecovery(userId).checkins[localDateKey()] || null;
}

export function saveCheckin(userId: UserId, mood: Mood, craving: number) {
  update(userId, (d) => {
    d.checkins[localDateKey()] = { mood, craving: Math.min(10, Math.max(0, Math.round(craving))), at: new Date().toISOString() };
  });
}

/** Skipping is always allowed and is never counted against the patient. */
export function skipCheckin(userId: UserId) {
  update(userId, (d) => {
    if (!d.checkins[localDateKey()]) d.checkins[localDateKey()] = { skipped: true, at: new Date().toISOString() };
  });
}

/** One small task for today, chosen to fit how the patient said they feel. */
export function pickFocusGoal(goals: Goal[], checkin: DayCheckin | null): Goal | null {
  const open = goals.filter((g) => !g.completed && g.source !== 'choice');
  if (!open.length) return null;
  const hard = (checkin?.craving ?? 0) >= 6 || checkin?.mood === 'struggling' || checkin?.mood === 'heavy';
  if (hard) {
    const calming = open.find((g) => ['craving', 'breathing', 'mindfulness'].includes(g.category));
    if (calming) return calming;
  }
  // The shortest task first: small enough to start right now.
  return [...open].sort((a, b) => a.durationMinutes - b.durationMinutes)[0];
}

export function getFocusGoalId(userId?: UserId): string | null {
  const focus = getRecovery(userId).focus;
  return focus && focus.date === localDateKey() ? focus.goalId : null;
}

export function setFocusGoalId(userId: UserId, goalId: string) {
  update(userId, (d) => {
    d.focus = { date: localDateKey(), goalId };
  });
}

// ---------------------------------------------------------------- Good days and setbacks
function shiftDate(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return localDateKey(new Date(y, m - 1, d + days));
}

/** Days the patient showed up: a finished goal or a check-in. */
function activeDates(userId: UserId, data: RecoveryData): Set<string> {
  const days = new Set<string>();
  Object.entries(getGoalHistory(userId)).forEach(([date, h]) => {
    if (h?.done > 0) days.add(date);
  });
  Object.entries(data.checkins).forEach(([date, c]) => {
    if (!c.skipped) days.add(date);
  });
  return days;
}

export interface RecoveryTotals {
  /** All good days ever. A setback takes away only its own day, never the days before it. */
  goodDays: number;
  goalsDone: number;
  setbacks: number;
  lastSetback: string | null;
}

/** Keeps the server's totals. They only ever go up here. */
export function noteServerSummary(userId: UserId, activeDays: number, goalsDone: number) {
  const known = getRecovery(userId).server;
  const next = { activeDays: Math.max(known?.activeDays || 0, activeDays || 0), goalsDone: Math.max(known?.goalsDone || 0, goalsDone || 0) };
  if (known && known.activeDays === next.activeDays && known.goalsDone === next.goalsDone) return;
  update(userId, (d) => {
    d.server = next;
  });
}

/** serverActiveDays covers goals finished on another device. */
export function getTotals(userId?: UserId, serverActiveDays = 0, serverGoalsDone = 0): RecoveryTotals {
  const data = getRecovery(userId);
  serverActiveDays = Math.max(serverActiveDays, data.server?.activeDays || 0);
  serverGoalsDone = Math.max(serverGoalsDone, data.server?.goalsDone || 0);
  const active = activeDates(userId, data);
  const setbacks = new Set(data.setbacks);
  const localGood = [...active].filter((d) => !setbacks.has(d)).length;
  const serverGood = Math.max(0, serverActiveDays - setbacks.size);
  const localGoals = Object.values(getGoalHistory(userId)).reduce((sum, h) => sum + (h?.done || 0), 0);
  return {
    goodDays: Math.max(localGood, serverGood),
    goalsDone: Math.max(localGoals, serverGoalsDone),
    setbacks: setbacks.size,
    lastSetback: data.setbacks.length ? [...data.setbacks].sort().pop()! : null
  };
}

export function hadSetbackToday(userId?: UserId): boolean {
  return getRecovery(userId).setbacks.includes(localDateKey());
}

export function logSetback(userId: UserId) {
  update(userId, (d) => {
    const today = localDateKey();
    if (!d.setbacks.includes(today)) d.setbacks.push(today);
  });
}

/** For a setback logged by mistake. */
export function undoSetbackToday(userId: UserId) {
  update(userId, (d) => {
    d.setbacks = d.setbacks.filter((s) => s !== localDateKey());
  });
}

// ---------------------------------------------------------------- Craving moments
export function logCravingMoment(userId: UserId): string {
  const id = `crv-${Date.now()}`;
  update(userId, (d) => {
    d.cravings = [{ id, at: new Date().toISOString() }, ...d.cravings].slice(0, 300);
  });
  return id;
}

export function setCravingOutcome(userId: UserId, id: string, outcome: 'eased' | 'still') {
  update(userId, (d) => {
    const moment = d.cravings.find((c) => c.id === id);
    if (moment) moment.outcome = outcome;
  });
}

// ---------------------------------------------------------------- My reasons
export function addTextReason(userId: UserId, text: string): boolean {
  const clean = text.trim().slice(0, 300);
  if (!clean) return false;
  let added = false;
  update(userId, (d) => {
    if (d.reasons.length >= MAX_REASONS) return;
    d.reasons.unshift({ id: `rsn-${Date.now()}`, kind: 'text', text: clean, createdAt: new Date().toISOString() });
    added = true;
  });
  return added;
}

export async function addMediaReason(userId: UserId, kind: 'photo' | 'voice', blob: Blob, caption = ''): Promise<boolean> {
  if (getRecovery(userId).reasons.length >= MAX_REASONS) return false;
  const id = `rsn-${Date.now()}`;
  if (!(await savePrivateFile(userId, id, blob))) return false;
  update(userId, (d) => {
    d.reasons.unshift({ id, kind, text: caption.trim().slice(0, 120) || undefined, createdAt: new Date().toISOString() });
  });
  return true;
}

export function removeReason(userId: UserId, id: string) {
  const reason = getRecovery(userId).reasons.find((r) => r.id === id);
  update(userId, (d) => {
    d.reasons = d.reasons.filter((r) => r.id !== id);
  });
  if (reason && reason.kind !== 'text') deletePrivateFile(userId, id);
}

// ---------------------------------------------------------------- Weekly report
export interface WeeklyReport {
  days: { date: string; good: boolean; setback: boolean; goals: number; craving: number | null }[];
  goodDays: number;
  goalsDone: number;
  checkins: number;
  averageCraving: number | null;
  cravingsEased: number;
  cravingMoments: number;
  /** Null until the patient enters their own amount. */
  moneySavedWeek: number | null;
}

export function getWeeklyReport(userId?: UserId): WeeklyReport {
  const data = getRecovery(userId);
  const history = getGoalHistory(userId);
  const active = activeDates(userId, data);
  const today = localDateKey();
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = shiftDate(today, i - 6);
    const setback = data.setbacks.includes(date);
    const checkin = data.checkins[date];
    return {
      date,
      setback,
      good: active.has(date) && !setback,
      goals: history[date]?.done || 0,
      craving: checkin && !checkin.skipped && typeof checkin.craving === 'number' ? checkin.craving : null
    };
  });
  const first = days[0].date;
  const moments = data.cravings.filter((c) => localDateKey(new Date(c.at)) >= first);
  const levels = days.map((d) => d.craving).filter((c): c is number => c !== null);
  const goodDays = days.filter((d) => d.good).length;
  return {
    days,
    goodDays,
    goalsDone: days.reduce((sum, d) => sum + d.goals, 0),
    checkins: levels.length,
    averageCraving: levels.length ? Math.round((levels.reduce((a, b) => a + b, 0) / levels.length) * 10) / 10 : null,
    cravingsEased: moments.filter((c) => c.outcome === 'eased').length,
    cravingMoments: moments.length,
    moneySavedWeek: data.dailySpend ? data.dailySpend * goodDays : null
  };
}

export function setDailySpend(userId: UserId, amount: number | null) {
  update(userId, (d) => {
    if (amount && amount > 0) d.dailySpend = Math.min(1000000, Math.round(amount));
    else delete d.dailySpend;
  });
}

// ---------------------------------------------------------------- Companion
export interface Unlockable {
  id: string;
  slot: keyof CompanionLook;
  name: { en: string; bn: string };
  /** Opens at this many good days, or this many finished goals. */
  days?: number;
  goals?: number;
}

export const UNLOCKABLES: Unlockable[] = [
  { id: 'lavender', slot: 'color', name: { en: 'Lavender', bn: 'ল্যাভেন্ডার' } },
  { id: 'sky', slot: 'color', name: { en: 'Sky blue', bn: 'আকাশি' }, goals: 5 },
  { id: 'mint', slot: 'color', name: { en: 'Mint', bn: 'পুদিনা সবুজ' }, goals: 15 },
  { id: 'sunrise', slot: 'color', name: { en: 'Sunrise', bn: 'ভোরের আলো' }, goals: 40 },
  { id: 'rose', slot: 'color', name: { en: 'Rose', bn: 'গোলাপি' }, goals: 80 },
  { id: 'none', slot: 'accessory', name: { en: 'Nothing', bn: 'কিছু না' } },
  { id: 'scarf', slot: 'accessory', name: { en: 'Warm scarf', bn: 'উষ্ণ স্কার্ফ' }, days: 3 },
  { id: 'cap', slot: 'accessory', name: { en: 'Sun cap', bn: 'রোদ টুপি' }, days: 7 },
  { id: 'flower', slot: 'accessory', name: { en: 'Flower', bn: 'ফুল' }, days: 14 },
  { id: 'star', slot: 'accessory', name: { en: 'Guiding star', bn: 'পথের তারা' }, days: 30 },
  { id: 'lantern', slot: 'accessory', name: { en: 'Lantern', bn: 'লণ্ঠন' }, days: 90 },
  { id: 'room', slot: 'place', name: { en: 'Quiet room', bn: 'শান্ত ঘর' } },
  { id: 'garden', slot: 'place', name: { en: 'Garden', bn: 'বাগান' }, days: 7 },
  { id: 'river', slot: 'place', name: { en: 'Riverside', bn: 'নদীর পাড়' }, days: 30 },
  { id: 'hill', slot: 'place', name: { en: 'Sunrise hill', bn: 'ভোরের পাহাড়' }, days: 90 }
];

export function isUnlocked(item: Unlockable, totals: RecoveryTotals): boolean {
  if (item.days) return totals.goodDays >= item.days;
  if (item.goals) return totals.goalsDone >= item.goals;
  return true;
}

export function getLook(userId?: UserId): CompanionLook {
  return getRecovery(userId).look;
}

/** The look of whoever is signed in, for the floating companion. Default look when signed out. */
export function useCompanionLook(): CompanionLook {
  useRecoveryVersion();
  useVaultStatus();
  const userId = typeof window === 'undefined' ? null : vaultUserId();
  return userId ? getLook(userId) : DEFAULT_LOOK;
}

export function setLook(userId: UserId, slot: keyof CompanionLook, id: string) {
  update(userId, (d) => {
    d.look[slot] = id;
  });
}

/** Things that opened since the patient last looked. Marks them as seen. */
export function takeNewUnlocks(userId: UserId, totals: RecoveryTotals): Unlockable[] {
  const data = getRecovery(userId);
  const fresh = UNLOCKABLES.filter((u) => (u.days || u.goals) && isUnlocked(u, totals) && !data.seenUnlocks.includes(u.id));
  if (fresh.length) {
    update(userId, (d) => {
      d.seenUnlocks = [...d.seenUnlocks, ...fresh.map((u) => u.id)];
    });
  }
  return fresh;
}

export function nextUnlock(totals: RecoveryTotals): { item: Unlockable; left: number; unit: 'days' | 'goals' } | null {
  const waiting = UNLOCKABLES.filter((u) => !isUnlocked(u, totals)).map((item) =>
    item.days
      ? { item, left: item.days - totals.goodDays, unit: 'days' as const }
      : { item, left: (item.goals || 0) - totals.goalsDone, unit: 'goals' as const }
  );
  return waiting.sort((a, b) => a.left - b.left)[0] || null;
}

// ---------------------------------------------------------------- Reminders
export function setReminder(userId: UserId, reminder: ReminderSettings) {
  update(userId, (d) => {
    d.reminder = { enabled: reminder.enabled, times: reminder.times.slice(0, 2) };
  });
}

/**
 * The reminder time that is due right now, if any. At most two a day, only at the times the
 * patient picked, and never once today's check-in is done.
 */
export function dueReminder(userId: UserId, now = new Date()): string | null {
  const data = getRecovery(userId);
  if (!data.reminder.enabled) return null;
  const today = localDateKey(now);
  if (data.checkins[today]) return null;
  const shown = data.remindersShown.date === today ? data.remindersShown.times : [];
  if (shown.length >= 2) return null;
  const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return data.reminder.times.slice(0, 2).find((t) => t <= clock && !shown.includes(t)) || null;
}

export function markReminderShown(userId: UserId, time: string) {
  update(userId, (d) => {
    const today = localDateKey();
    const shown = d.remindersShown.date === today ? d.remindersShown.times : [];
    d.remindersShown = { date: today, times: [...shown, time] };
  });
}
