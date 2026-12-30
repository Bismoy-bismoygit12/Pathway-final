import { InstrumentId } from '../data/assessments';
import { api } from './api';
import { localDateKey } from './goals';
import { readVault, writeVault } from './patientVault';

// Screening results. Only the total score and the day are saved: the answers to the individual
// questions are added up in the browser and then forgotten. A copy of the totals is kept in the
// locked data on this device, so the graph still works when the server cannot be reached.

type UserId = string | number | null | undefined;

export interface AssessmentResult {
  instrument: InstrumentId;
  score: number;
  /** The patient's own calendar day, YYYY-MM-DD. */
  takenOn: string;
  /** False until the server has it. */
  synced?: boolean;
}

const keyOf = (r: AssessmentResult) => `${r.instrument}|${r.takenOn}`;
const sorted = (list: AssessmentResult[]) => [...list].sort((a, b) => a.takenOn.localeCompare(b.takenOn));

export function getLocalResults(userId: UserId): AssessmentResult[] {
  return sorted(readVault<AssessmentResult[]>(userId, 'assessments') || []);
}

function storeLocal(userId: UserId, list: AssessmentResult[]) {
  writeVault(userId, 'assessments', sorted(list));
}

async function push(result: AssessmentResult): Promise<boolean> {
  const res = await api.post('/assessments', { instrument: result.instrument, score: result.score, takenOn: result.takenOn });
  return res.success;
}

/** Saves today's result. Taking the same questionnaire twice in a day keeps the later one. */
export async function saveResult(userId: UserId, instrument: InstrumentId, score: number): Promise<{ result: AssessmentResult; all: AssessmentResult[] }> {
  const result: AssessmentResult = { instrument, score, takenOn: localDateKey(), synced: false };
  const rest = getLocalResults(userId).filter((r) => keyOf(r) !== keyOf(result));
  storeLocal(userId, [...rest, result]);
  result.synced = await push(result);
  const all = sorted([...rest, result]);
  storeLocal(userId, all);
  return { result, all };
}

/** Results from the server joined with the copy on this device. `online` is false when the server did not answer. */
export async function loadResults(userId: UserId): Promise<{ results: AssessmentResult[]; online: boolean }> {
  const local = getLocalResults(userId);
  const res = await api.get<{ results: { instrument: InstrumentId; score: number; takenOn: string }[] }>('/assessments');
  if (!res.success || !Array.isArray(res.data?.results)) return { results: local, online: false };

  const merged = new Map<string, AssessmentResult>();
  res.data.results.forEach((r) => merged.set(keyOf(r), { instrument: r.instrument, score: r.score, takenOn: r.takenOn, synced: true }));
  // Results taken while the server was unreachable are sent now.
  for (const r of local) {
    if (r.synced === false) merged.set(keyOf(r), { ...r, synced: await push(r) });
  }
  const results = sorted([...merged.values()]);
  storeLocal(userId, results);
  return { results, online: true };
}
