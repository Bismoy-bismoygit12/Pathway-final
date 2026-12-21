import { ALL_PROGRAM_ITEMS, CBT_MODULES, CbtModule, ProgramItem } from '../data/cbtProgram';

export type FieldValue = string | number | string[];
export type ExerciseValues = Record<string, FieldValue>;

export interface ExerciseEntry {
  id: string;
  date: string;
  values: ExerciseValues;
}

export interface CbtProgress {
  startedAt: string;
  completed: Record<string, string>;
  answers: Record<string, ExerciseValues>;
  entries: Record<string, ExerciseEntry[]>;
}

const key = (userId?: string | number | null) => `pathway_cbt_progress_${userId ?? 'guest'}`;

export const CBT_PROGRESS_EVENT = 'pathway:cbt-progress';

function emptyProgress(): CbtProgress {
  return { startedAt: new Date().toISOString(), completed: {}, answers: {}, entries: {} };
}

export function getCbtProgress(userId?: string | number | null): CbtProgress {
  try {
    const raw = localStorage.getItem(key(userId));
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...emptyProgress(), ...parsed };
    }
  } catch {
    /* fall through to a fresh record */
  }
  const fresh = emptyProgress();
  localStorage.setItem(key(userId), JSON.stringify(fresh));
  return fresh;
}

function save(userId: string | number | null | undefined, progress: CbtProgress) {
  localStorage.setItem(key(userId), JSON.stringify(progress));
  window.dispatchEvent(new CustomEvent(CBT_PROGRESS_EVENT));
}

export function markItemComplete(userId: string | number | null | undefined, itemId: string) {
  const p = getCbtProgress(userId);
  if (!p.completed[itemId]) {
    p.completed[itemId] = new Date().toISOString();
    save(userId, p);
  }
  return p;
}

export function saveExerciseAnswers(userId: string | number | null | undefined, exerciseId: string, values: ExerciseValues) {
  const p = getCbtProgress(userId);
  p.answers[exerciseId] = values;
  save(userId, p);
  return p;
}

export function addExerciseEntry(userId: string | number | null | undefined, exerciseId: string, values: ExerciseValues) {
  const p = getCbtProgress(userId);
  const list = p.entries[exerciseId] || [];
  list.unshift({ id: `${Date.now()}`, date: new Date().toISOString(), values });
  p.entries[exerciseId] = list.slice(0, 100);
  save(userId, p);
  return p;
}

export function deleteExerciseEntry(userId: string | number | null | undefined, exerciseId: string, entryId: string) {
  const p = getCbtProgress(userId);
  p.entries[exerciseId] = (p.entries[exerciseId] || []).filter((e) => e.id !== entryId);
  save(userId, p);
  return p;
}

/** The next lesson or worksheet the user has not finished yet, in program order. */
export function getNextProgramItem(progress: CbtProgress): { module: CbtModule; item: ProgramItem } | null {
  return ALL_PROGRAM_ITEMS.find(({ item }) => !progress.completed[item.id]) || null;
}

/** The module the user is working on now (or the last one when everything is done). */
export function getCurrentModule(progress: CbtProgress): CbtModule {
  return getNextProgramItem(progress)?.module || CBT_MODULES[CBT_MODULES.length - 1];
}

export function getModuleProgress(progress: CbtProgress, module: CbtModule) {
  const done = module.items.filter((i) => progress.completed[i.id]).length;
  return { done, total: module.items.length, percent: Math.round((done / module.items.length) * 100) };
}

export function getOverallProgress(progress: CbtProgress) {
  const total = ALL_PROGRAM_ITEMS.length;
  const done = ALL_PROGRAM_ITEMS.filter(({ item }) => progress.completed[item.id]).length;
  return { done, total, percent: Math.round((done / total) * 100) };
}
