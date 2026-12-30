import { useSyncExternalStore } from 'react';
import { api } from './api';

// Private patient data kept in this browser: CBT worksheet answers, program progress, the daily
// plan (with its reflections) and goal history. It is stored encrypted (AES-GCM). The key comes from
// the server after sign-in and is held in memory only, so after logout or Quick Exit the saved data
// stays on the device but cannot be read until the same user signs in again.
//
// Reads and writes are synchronous against an in-memory copy; encryption happens right after.

type UserId = string | number | null | undefined;
type VaultName = 'progress' | 'plan' | 'history' | 'doctorGoals' | 'recovery' | 'assessments';

export const VAULT_NAMES: VaultName[] = ['progress', 'plan', 'history', 'doctorGoals', 'recovery', 'assessments'];
type VaultData = Partial<Record<VaultName, any>>;

/** locked: signed out. unavailable: the key or the saved data could not be opened, nothing is overwritten. */
export type VaultStatus = 'locked' | 'loading' | 'ready' | 'unavailable';

interface OpenVault {
  userId: string;
  key: CryptoKey;
  storageKey: string;
  data: VaultData;
  /** The stored text this tab last read or wrote, to notice changes made by another tab. */
  lastRaw: string | null;
}

let status: VaultStatus = 'locked';
let vault: OpenVault | null = null;
let attempt = 0;
let pendingWrites = 0;
let lastWrite: Promise<boolean> = Promise.resolve(true);
const listeners = new Set<() => void>();

function setStatus(next: VaultStatus) {
  status = next;
  listeners.forEach((l) => l());
}

export function useVaultStatus(): VaultStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status
  );
}

// ---------------------------------------------------------------- Encryption
const toBase64 = (bytes: Uint8Array) => {
  let s = '';
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s);
};
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

async function encrypt(v: OpenVault, text: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, v.key, new TextEncoder().encode(text));
  return JSON.stringify({ v: 1, iv: toBase64(iv), data: toBase64(new Uint8Array(sealed)) });
}

async function decrypt(v: OpenVault, raw: string): Promise<VaultData> {
  const box = JSON.parse(raw);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(box.iv) }, v.key, fromBase64(box.data));
  return JSON.parse(new TextDecoder().decode(plain));
}

// ---------------------------------------------------------------- Private files (photos, voice notes)
/** Locks a file with the signed-in patient's key. Null when their data is not open. */
export async function sealBytes(userId: UserId, bytes: ArrayBuffer): Promise<{ iv: string; data: ArrayBuffer } | null> {
  const v = vault;
  if (!v || v.userId !== String(userId)) return null;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, v.key, bytes);
  return { iv: toBase64(iv), data };
}

export async function openBytes(userId: UserId, sealed: { iv: string; data: ArrayBuffer }): Promise<ArrayBuffer | null> {
  const v = vault;
  if (!v || v.userId !== String(userId)) return null;
  try {
    return await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(sealed.iv) }, v.key, sealed.data);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- Read and write
/** The signed-in patient whose data is open, if any. */
export function vaultUserId(): string | null {
  return vault?.userId ?? null;
}

export function readVault<T>(userId: UserId, name: VaultName): T | null {
  if (!vault || vault.userId !== String(userId)) return null;
  const value = vault.data[name];
  return value === undefined ? null : structuredClone(value);
}

export function writeVault(userId: UserId, name: VaultName, value: unknown) {
  if (!vault || vault.userId !== String(userId)) return;
  vault.data[name] = structuredClone(value);
  persist(vault);
}

function persist(v: OpenVault) {
  const text = JSON.stringify(v.data);
  pendingWrites++;
  // One at a time, so an older version can never land on top of a newer one.
  lastWrite = lastWrite.then(async () => {
    try {
      const raw = await encrypt(v, text);
      localStorage.setItem(v.storageKey, raw);
      v.lastRaw = raw;
      return true;
    } catch (e) {
      console.warn('Could not save private data on this device', e);
      return false;
    } finally {
      pendingWrites--;
    }
  });
}

/** Resolves when everything written so far is stored. False means the latest save failed. */
export function flushVault(): Promise<boolean> {
  return vault ? lastWrite : Promise.resolve(false);
}

/** Picks up what another tab saved, so this tab does not overwrite it with an older copy. */
async function syncFromOtherTab() {
  const v = vault;
  if (!v || pendingWrites > 0) return;
  const raw = localStorage.getItem(v.storageKey);
  if (!raw || raw === v.lastRaw) return;
  try {
    const data = await decrypt(v, raw);
    if (vault !== v || pendingWrites > 0) return;
    v.data = data;
    v.lastRaw = raw;
    window.dispatchEvent(new CustomEvent('pathway:cbt-progress'));
    window.dispatchEvent(new CustomEvent('pathway:goals-changed'));
    window.dispatchEvent(new CustomEvent('pathway:recovery-changed'));
  } catch {
    /* keep this tab's copy */
  }
}

// Browser only: Next.js also loads this module on the server while building.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (vault && e.key === vault.storageKey) syncFromOtherTab();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncFromOtherTab();
  });
}

// ---------------------------------------------------------------- Data saved before encryption
const legacyKeys = (userId: string): Record<VaultName, string> => ({
  progress: `pathway_cbt_progress_${userId}`,
  plan: `pathway_daily_plan_${userId}`,
  history: `pathway_goal_history_${userId}`,
  doctorGoals: 'pathway_doctor_goals',
  // Never existed unencrypted. The name can match nothing in storage.
  recovery: `pathway_recovery_never_plain_${userId}`,
  assessments: `pathway_assessments_never_plain_${userId}`
});

/** Joins old unencrypted data with the vault without dropping an answer from either side. */
function mergeLegacy(name: VaultName, current: any, legacy: any) {
  if (current === undefined) return legacy;
  if (name === 'history') return { ...legacy, ...current };
  if (name !== 'progress') return current;
  const entries = { ...current.entries };
  Object.entries<any[]>(legacy.entries || {}).forEach(([id, list]) => {
    const known = new Set((entries[id] || []).map((e: any) => e.id));
    entries[id] = [...(entries[id] || []), ...list.filter((e) => !known.has(e.id))].sort((a, b) =>
      String(b.date).localeCompare(String(a.date))
    );
  });
  return {
    startedAt: [current.startedAt, legacy.startedAt].filter(Boolean).sort()[0],
    completed: { ...legacy.completed, ...current.completed },
    // Old data can only reappear if an old open tab saved it after the move, so it is the newer answer.
    answers: { ...current.answers, ...legacy.answers },
    entries
  };
}

async function moveLegacyData(v: OpenVault) {
  const found: string[] = [];
  Object.entries(legacyKeys(v.userId)).forEach(([name, key]) => {
    const raw = localStorage.getItem(key);
    if (raw === null) return;
    found.push(key);
    try {
      v.data[name as VaultName] = mergeLegacy(name as VaultName, v.data[name as VaultName], JSON.parse(raw));
    } catch {
      /* unreadable even before encryption existed */
    }
  });
  if (!found.length) return;

  const expected = JSON.stringify(v.data);
  persist(v);
  if (!(await lastWrite)) return;
  // Remove the readable copy only after the locked copy is proven to open again.
  const stored = localStorage.getItem(v.storageKey);
  if (stored && JSON.stringify(await decrypt(v, stored)) === expected) {
    found.forEach((key) => localStorage.removeItem(key));
  }
}

// ---------------------------------------------------------------- Open and close
export async function unlockVault(userId: string) {
  if (vault?.userId === userId && status === 'ready') return;
  const mine = ++attempt;
  vault = null;
  setStatus('loading');
  try {
    const res = await api.get<{ key: string }>('/users/device-key');
    if (mine !== attempt) return;
    if (!res.success || !res.data?.key) throw new Error(res.error || 'No device key');

    const bytes = fromBase64(res.data.key);
    const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
    // The key's fingerprint is part of the name, so data locked with another key is never overwritten.
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const fingerprint = Array.from(digest.slice(0, 6), (b) => b.toString(16).padStart(2, '0')).join('');

    const next: OpenVault = { userId, key, storageKey: `pathway_vault_${userId}_${fingerprint}`, data: {}, lastRaw: null };
    const load = async () => {
      for (let raw = localStorage.getItem(next.storageKey); raw !== next.lastRaw; raw = localStorage.getItem(next.storageKey)) {
        next.data = raw ? await decrypt(next, raw) : {};
        next.lastRaw = raw;
      }
    };
    const open = async () => {
      await load();
      await moveLegacyData(next);
    };
    // Two tabs opening together must not both move the old data: the second would undo newer saves.
    if (navigator.locks) await navigator.locks.request(next.storageKey, open);
    else await open();
    await load();
    if (mine !== attempt) return;
    vault = next;
    setStatus('ready');
  } catch (e) {
    if (mine !== attempt) return;
    console.warn('Private data could not be opened', e);
    setStatus('unavailable');
  }
}

/** Forgets the key and the readable copy. The encrypted copy stays for the next sign-in. */
export function lockVault() {
  attempt++;
  vault = null;
  if (status !== 'locked') setStatus('locked');
}

/**
 * Removes this patient's private data from this device for good: the locked copy, any older
 * readable copy, and the key held in memory. Used when the patient deletes their account.
 */
export function wipeVault(userId: string) {
  if (vault?.userId === userId) lockVault();
  const doomed: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(`pathway_vault_${userId}_`)) doomed.push(key);
  }
  Object.entries(legacyKeys(userId)).forEach(([name, key]) => {
    // The old doctor-goals key was shared by every account on the device, so it is left alone.
    if (name !== 'doctorGoals') doomed.push(key);
  });
  doomed.forEach((key) => localStorage.removeItem(key));
}
