'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2 } from '@/lib/icons';
import { api } from '../../services/api';

export const AdminAppointments: React.FC = () => {
  const [appointments, setAppointments] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    const res = await api.get(`/admin/appointments?status=${statusFilter}`);
    if (res.success && Array.isArray(res.data?.appointments)) {
      setAppointments(res.data.appointments);
    } else {
      setError(res.error || 'Failed to load appointments.');
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleStatusChange = async (id: number, status: string) => {
    setError('');
    setFeedback('');
    const res = await api.patch(`/admin/appointments/${id}/status`, { status });
    if (res.success) {
      setFeedback(res.data?.message || `Appointment #${id} updated to ${status}.`);
      load();
    } else {
      setError(res.error || 'Failed to update appointment status.');
    }
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Appointment Management</h1>
          <p className="text-slate-500">Platform-wide consultations and lifecycle status management.</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border bg-white dark:bg-slate-900 dark:border-slate-800"
        >
          <option value="all">All Statuses</option>
          <option value="requested">Requested</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="rtable w-full text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[11px]">
            <tr>
              <th className="p-3">ID</th>
              <th className="p-3">Patient</th>
              <th className="p-3">Doctor</th>
              <th className="p-3">Scheduled</th>
              <th className="p-3">Fee / Payment</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr><td colSpan={7} className="p-6 text-center text-slate-400">Loading appointments...</td></tr>
            ) : appointments.length === 0 ? (
              <tr><td colSpan={7} className="p-6 text-center text-slate-400">No appointments found.</td></tr>
            ) : (
              appointments.map((a) => (
                <tr key={a.id}>
                  <td className="p-3 font-mono">#{a.id}</td>
                  <td className="p-3">
                    <div className="font-semibold">{a.patientName}</div>
                    <div className="text-slate-400">{a.patientEmail}</div>
                  </td>
                  <td className="p-3">
                    <div className="font-semibold">{a.doctorName}</div>
                    <div className="text-slate-400">{a.consultation_mode}</div>
                  </td>
                  <td className="p-3">{new Date(a.scheduled_at).toLocaleString()}</td>
                  <td className="p-3">৳{a.feeBDT} ({a.paymentStatus || 'n/a'})</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold uppercase text-[10px]">
                      {a.status}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <select
                      value={a.status}
                      onChange={(e) => handleStatusChange(a.id, e.target.value)}
                      className="p-1.5 rounded-lg border bg-white dark:bg-slate-900"
                    >
                      <option value="requested">Requested</option>
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
