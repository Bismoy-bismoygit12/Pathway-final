import { openBytes, sealBytes } from './patientVault';

// Photos and voice notes a patient saves as their own reasons. They stay in this browser only,
// locked with the same key as the rest of the private data, so nobody else on the device can open them.

type UserId = string | number | null | undefined;

const DB_NAME = 'pathway_private_media';
const STORE = 'files';

interface StoredFile {
  iv: string;
  data: ArrayBuffer;
  type: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = work(tx.objectStore(STORE));
        tx.oncomplete = () => {
          db.close();
          resolve(req.result);
        };
        tx.onerror = tx.onabort = () => {
          db.close();
          reject(tx.error);
        };
      })
  );
}

const keyFor = (userId: UserId, id: string) => `${userId}:${id}`;

export async function savePrivateFile(userId: UserId, id: string, blob: Blob): Promise<boolean> {
  try {
    const sealed = await sealBytes(userId, await blob.arrayBuffer());
    if (!sealed) return false;
    await run('readwrite', (s) => s.put({ ...sealed, type: blob.type } satisfies StoredFile, keyFor(userId, id)));
    return true;
  } catch (e) {
    console.warn('Could not save the private file on this device', e);
    return false;
  }
}

export async function readPrivateFile(userId: UserId, id: string): Promise<Blob | null> {
  try {
    const stored = await run<StoredFile | undefined>('readonly', (s) => s.get(keyFor(userId, id)));
    if (!stored) return null;
    const bytes = await openBytes(userId, stored);
    return bytes ? new Blob([bytes], { type: stored.type }) : null;
  } catch {
    return null;
  }
}

export async function deletePrivateFile(userId: UserId, id: string): Promise<void> {
  try {
    await run('readwrite', (s) => s.delete(keyFor(userId, id)));
  } catch {
    /* nothing to remove */
  }
}

/** Removes every photo and voice note this patient saved on this device. */
export async function deleteAllPrivateFiles(userId: UserId): Promise<void> {
  try {
    await run('readwrite', (s) => s.delete(IDBKeyRange.bound(`${userId}:`, `${userId}:\uffff`)));
  } catch {
    /* nothing to remove */
  }
}
