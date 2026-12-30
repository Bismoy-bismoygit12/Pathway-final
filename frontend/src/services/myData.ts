import { api } from './api';
import { VAULT_NAMES, readVault, wipeVault } from './patientVault';
import { deleteAllPrivateFiles, readPrivateFile } from './privateMedia';

// "My data": one file with everything Pathway holds about the signed-in patient, and a way to
// delete all of it. Some data lives on the server (account, visits, payments, total scores) and
// some only in this browser (CBT answers, daily check-ins, reasons), so both places are covered.

type UserId = string | number;

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function deviceData(userId: UserId) {
  const data: Record<string, unknown> = {};
  VAULT_NAMES.forEach((name) => {
    const value = readVault<unknown>(userId, name);
    if (value !== null) data[name] = value;
  });
  // Photos and voice notes saved as "my reasons" are included as files inside the download.
  const files: Record<string, string> = {};
  const reasons = ((data.recovery as any)?.reasons || []) as { id: string; kind: string }[];
  for (const reason of reasons) {
    if (reason.kind === 'text') continue;
    const blob = await readPrivateFile(userId, reason.id);
    if (blob) files[reason.id] = await toDataUrl(blob);
  }
  if (Object.keys(files).length) data.reasonFiles = files;
  return data;
}

export interface ExportOutcome {
  /** False when the account part could not be fetched and the file holds this device's data only. */
  accountIncluded: boolean;
}

/** Builds the file and hands it to the browser as a download. */
export async function downloadMyData(userId: UserId): Promise<ExportOutcome> {
  const [server, device] = await Promise.all([api.get<{ data: unknown }>('/users/me/export', { timeoutMs: 30000 }), deviceData(userId)]);
  const accountIncluded = server.success && !!server.data?.data;
  const file = {
    about: 'Your Pathway data. "account" is what is stored on the Pathway server. "thisDevice" is private data kept only in this browser.',
    exportedAt: new Date().toISOString(),
    account: accountIncluded ? server.data!.data : null,
    thisDevice: device
  };
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `pathway-my-data-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { accountIncluded };
}

/**
 * Deletes the account on the server and then the private data on this device.
 * The device is only cleared once the server has confirmed, so a wrong password loses nothing.
 */
export async function deleteMyAccount(userId: UserId, password: string): Promise<{ success: boolean; code?: string; status?: number; error?: string }> {
  const res = await api.post('/users/me/delete', { password }, { timeoutMs: 30000 });
  if (!res.success) return { success: false, code: res.code, status: res.status, error: res.error };
  await deleteAllPrivateFiles(userId);
  wipeVault(String(userId));
  return { success: true };
}
