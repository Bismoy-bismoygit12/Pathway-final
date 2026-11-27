import { Appointment } from '../types';
import { api } from './api';

export async function fetchAppointmentsFromBackend(): Promise<Appointment[]> {
  const res = await api.get('/appointments/my');
  if (res.success && Array.isArray(res.data?.appointments)) {
    return res.data.appointments;
  }
  return [];
}

export async function createAppointment(data: {
  doctorId: string;
  date: string;
  time: string;
  mode: 'online' | 'in_person';
  concerns?: string;
  consentToShareData?: boolean;
  paymentMethod?: string;
}): Promise<{ success: boolean; error?: string; appointment?: Appointment }> {
  const res = await api.post('/appointments', {
    doctorId: data.doctorId,
    date: data.date,
    time: data.time,
    mode: data.mode,
    concerns: data.concerns || '',
    consentToShareData: data.consentToShareData ? 1 : 0,
    paymentMethod: data.paymentMethod || 'bkash',
  });

  if (res.success && res.data?.appointment) {
    return { success: true, appointment: res.data.appointment };
  }
  return { success: false, error: res.error || 'Failed to book appointment.' };
}

export async function cancelAppointment(
  appointmentId: string,
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  const rawId = String(appointmentId).replace('apt-', '');
  const res = await api.patch(`/appointments/${rawId}/status`, {
    status: 'cancelled',
    reason,
  });
  return { success: res.success, error: res.error };
}

export function downloadAppointmentIcs(apt: Appointment): void {
  const cleanDate = apt.date.replace(/[^0-9]/g, '') || new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Pathway Healthcare//EN',
    'BEGIN:VEVENT',
    `SUMMARY:Consultation with ${apt.doctorName}`,
    `DESCRIPTION:Pathway Healthcare Session - Mode: ${apt.mode}. Reason: ${apt.reason || 'Check-in'}`,
    `DTSTART:${cleanDate}T103000Z`,
    `DTEND:${cleanDate}T110000Z`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pathway-appointment-${apt.id}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
