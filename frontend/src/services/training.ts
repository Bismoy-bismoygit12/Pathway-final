import { api } from './api';
import type { ChatRisk } from '../lib/risk';

// Pathway training: the user finds a path, learns one short lesson a day with an AI trainer,
// and decides which of their doctors may see the progress. Every rule (what is unlocked, who may
// see what) is checked on the server; this file only talks to it.

export type Lang = 'en' | 'bn';
export interface Text2 {
  en: string;
  bn: string;
}

export interface TrainingTrack {
  key: string;
  kind: 'online' | 'offline';
  title: Text2;
  blurb: Text2;
}

export type DayStatus = 'done' | 'open' | 'tomorrow' | 'locked';

export interface TrainingDayInfo {
  day: number;
  level: number;
  title: Text2;
  status: DayStatus;
  completedAt: string | null;
  taskSubmitted: boolean;
  quizPassed: boolean;
  quizTries: number;
}

export interface TrainingSuggestion {
  key: string;
  title: Text2;
  why: Text2;
}

export interface TrainingCertificate {
  code: string;
  holderName: string;
  trackKey: string;
  trackTitle?: Text2 | null;
  issuedAt: string;
}

export interface TrainingState {
  tracks: TrainingTrack[];
  unlockRule: 'next_day' | 'immediate';
  totalDays: number;
  aiReady: boolean;
  enrollment: {
    status: 'discovery' | 'active' | 'paused' | 'completed';
    trackKey: string | null;
    experience: 'new' | 'some' | null;
    minutesPerDay: number | null;
    difficulty: 'easy' | 'normal' | 'stretch';
    consented: boolean;
    startedAt: string | null;
    pausedAt: string | null;
    suggestions: TrainingSuggestion[] | null;
    note: string | null;
  } | null;
  days: TrainingDayInfo[];
  progress: { daysDone: number; totalDays: number; percent: number; level: number | null; lastCompletedAt: string | null };
  certificate: TrainingCertificate | null;
}

export interface DiscoveryQuestion {
  id: string;
  text: Text2;
  options: { id: string; label: Text2 }[];
}

export interface TrainingLesson {
  day: number;
  level: number;
  title: Text2;
  intro: Text2;
  points: { en: string[]; bn: string[] };
  task: Text2;
  quiz: { q: Text2; options: { en: string[]; bn: string[] } }[];
}

export interface TrainingDayDetail {
  lesson: TrainingLesson;
  track: { key: string; kind: 'online' | 'offline'; title: Text2 };
  status: DayStatus;
  paused: boolean;
  work: {
    taskAnswer: string;
    taskFeedback: string | null;
    taskSubmitted: boolean;
    quizPassed: boolean;
    quizTries: number;
    completedAt: string | null;
  };
}

/** Sent instead of the trainer's answer when a message is about relapse or self-harm. */
export interface SafetyNotice {
  safety: true;
  /** From the app's shared risk path, the same shape the AI Helper chat gets. */
  risk?: ChatRisk;
  message: string;
  links: { emergency: string; doctors: string; visits: string };
}

export interface AccessDoctor {
  doctorId: number;
  name: string;
  lastVisit: string | null;
  allowed: boolean;
  allowedAt: string | null;
}

type Result<T> = { ok: true; data: T } | { ok: false; error: string; code?: string };

async function unwrap<T>(call: Promise<{ success: boolean; data?: any; error?: string; code?: string }>): Promise<Result<T>> {
  const res = await call;
  if (res.success && res.data) return { ok: true, data: res.data as T };
  return { ok: false, error: res.error || 'Something went wrong. Please try again.', code: res.code };
}

const AI_TIMEOUT = { timeoutMs: 50000 };

export const training = {
  state: () => unwrap<TrainingState>(api.get('/training')),
  discovery: () => unwrap<{ questions: DiscoveryQuestion[]; tryout: Text2 }>(api.get('/training/discovery')),
  consent: () => unwrap<TrainingState>(api.post('/training/consent', { agree: true })),
  submitDiscovery: (answers: Record<string, string>, tryout: string, language: Lang) =>
    unwrap<TrainingState | SafetyNotice>(api.post('/training/discovery', { answers, tryout, language }, AI_TIMEOUT)),
  savePlan: (trackKey: string, experience: 'new' | 'some', minutesPerDay: number) =>
    unwrap<TrainingState>(api.post('/training/plan', { trackKey, experience, minutesPerDay })),
  pause: () => unwrap<TrainingState>(api.post('/training/pause')),
  resume: () => unwrap<TrainingState>(api.post('/training/resume')),
  day: (day: number) => unwrap<TrainingDayDetail>(api.get(`/training/days/${day}`)),
  ask: (day: number, message: string, history: { role: string; text: string }[], language: Lang) =>
    unwrap<{ reply: string } | SafetyNotice>(api.post(`/training/days/${day}/ask`, { message, history, language }, AI_TIMEOUT)),
  submitTask: (day: number, answer: string, language: Lang) =>
    unwrap<{ feedback: string | null; feedbackNote: string | null; dayCompleted: boolean; state: TrainingState } | SafetyNotice>(
      api.post(`/training/days/${day}/task`, { answer, language }, AI_TIMEOUT)
    ),
  submitQuiz: (day: number, answers: number[], language: Lang) =>
    unwrap<{ passed: boolean; tryAgain: number[]; message: string; dayCompleted: boolean; state: TrainingState }>(
      api.post(`/training/days/${day}/quiz`, { answers, language })
    ),
  certificate: (explanation: string, language: Lang) =>
    unwrap<{ certificate: TrainingCertificate; note: string | null; state: TrainingState } | SafetyNotice>(
      api.post('/training/certificate', { explanation, language }, AI_TIMEOUT)
    ),
  verify: (code: string) => unwrap<{ certificate: TrainingCertificate }>(api.get(`/training/certificates/${encodeURIComponent(code)}`)),
  access: () => unwrap<{ doctors: AccessDoctor[] }>(api.get('/training/access')),
  setAccess: (doctorId: number, allow: boolean) => unwrap<{ doctors: AccessDoctor[] }>(api.put(`/training/access/${doctorId}`, { allow })),
};

export function isSafety(value: unknown): value is SafetyNotice {
  return Boolean(value && typeof value === 'object' && (value as SafetyNotice).safety === true);
}
