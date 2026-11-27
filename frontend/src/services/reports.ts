import { MedicalReport } from '../types';
import { api, getApiBaseUrl, getAuthToken } from './api';

export async function fetchReportsFromBackend(): Promise<MedicalReport[]> {
  const res = await api.get('/reports');
  if (res.success && Array.isArray(res.data?.reports)) {
    return res.data.reports;
  }
  return [];
}

export async function uploadMedicalReport(formData: FormData): Promise<{
  success: boolean;
  report?: MedicalReport;
  error?: string;
}> {
  const res = await api.post('/reports', formData, { timeoutMs: 30000 });
  if (res.success && res.data?.report) {
    return { success: true, report: res.data.report };
  }
  return { success: false, error: res.error || 'Failed to upload report.' };
}

export async function deleteMedicalReport(reportId: string): Promise<boolean> {
  const rawId = String(reportId).replace('rep-', '');
  const res = await api.delete(`/reports/${rawId}`);
  return res.success;
}

export async function toggleDoctorReportShare(reportId: string, doctorId: string): Promise<{
  success: boolean;
  shared?: boolean;
  error?: string;
}> {
  const rawId = String(reportId).replace('rep-', '');
  const res = await api.patch(`/reports/${rawId}/share`, { doctorId: Number(doctorId) });
  return {
    success: res.success,
    shared: res.data?.shared,
    error: res.error,
  };
}

export function getAuthorizedReportFileUrl(reportId: string): string {
  const rawId = String(reportId).replace('rep-', '');
  const token = getAuthToken();
  return `${getApiBaseUrl()}/reports/${rawId}/file${token ? `?token=${encodeURIComponent(token)}` : ''}`;
}
