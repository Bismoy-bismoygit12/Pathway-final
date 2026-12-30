import type { TrustedContact } from '../types';
import { api } from './api';

function mapContact(row: any): TrustedContact {
  return {
    id: String(row.id),
    name: row.name,
    relationship: row.relationship || '',
    phone: row.phone,
    canNotifyOnRelapse: true,
    notifyOnRisk: Boolean(row.notifyOnRisk),
  };
}

export async function fetchTrustedContacts(): Promise<{ success: boolean; contacts: TrustedContact[]; error?: string }> {
  const res = await api.get('/users/trusted-contacts');
  if (res.success) {
    return { success: true, contacts: (res.data?.contacts || []).map(mapContact) };
  }
  return { success: false, contacts: [], error: res.error };
}

export async function addTrustedContact(input: { name: string; relationship?: string; phone: string; notifyOnRisk?: boolean }) {
  const res = await api.post('/users/trusted-contacts', input);
  return {
    success: res.success,
    contact: res.success && res.data?.contact ? mapContact(res.data.contact) : undefined,
    error: res.error,
    fieldErrors: res.fieldErrors,
  };
}

/** Turns the "text this person if the AI notices risk" switch on or off for one contact. */
export async function setTrustedContactAlert(id: string, notifyOnRisk: boolean) {
  const res = await api.patch(`/users/trusted-contacts/${encodeURIComponent(id)}`, { notifyOnRisk });
  return {
    success: res.success,
    contact: res.success && res.data?.contact ? mapContact(res.data.contact) : undefined,
    error: res.error,
  };
}

export async function removeTrustedContact(id: string) {
  return api.delete(`/users/trusted-contacts/${encodeURIComponent(id)}`);
}

/** The discreet check-in text sent to a trusted contact. */
export function trustedCheckInMessage(senderName: string, isBn: boolean): string {
  return isBn
    ? `হাই, আমি ${senderName}। আজ আমার একটু সাপোর্ট দরকার। সময় পেলে আমাকে একটা কল দিবে?`
    : `Hi, it's ${senderName}. I could use a little friendly support today. Could you give me a call when you are free?`;
}

/** Bangladeshi 01XXXXXXXXX -> 8801XXXXXXXXX for WhatsApp links. */
export function toInternationalBd(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.startsWith('0') ? `88${digits}` : digits;
}

export function smsLink(phone: string, body: string): string {
  // "?&body=" works on both iOS and Android.
  return `sms:${phone}?&body=${encodeURIComponent(body)}`;
}

export function whatsappLink(phone: string, body: string): string {
  return `https://wa.me/${toInternationalBd(phone)}?text=${encodeURIComponent(body)}`;
}
