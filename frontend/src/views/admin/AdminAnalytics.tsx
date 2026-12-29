'use client';

import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { AlertCircle, BarChart3 } from '@/lib/icons';
import { api } from '../../services/api';
import { ErrorBoundary } from '../../components/common/ErrorBoundary';

const AnalyticsContent: React.FC = () => {
  const [monthlySeries, setMonthlySeries] = useState<any[]>([]);
  const [appointmentsByStatus, setAppointmentsByStatus] = useState<any[]>([]);
  const [doctorsByStatus, setDoctorsByStatus] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/analytics/growth')
      .then((res) => {
        if (res.success && res.data?.analytics) {
          const a = res.data.analytics;
          setMonthlySeries(Array.isArray(a.monthlySeries) ? a.monthlySeries : []);
          setAppointmentsByStatus(Array.isArray(a.appointmentsByStatus) ? a.appointmentsByStatus : []);
          setDoctorsByStatus(Array.isArray(a.doctorsByStatus) ? a.doctorsByStatus : []);
        } else {
          setError(res.error || 'Failed to load analytics data.');
        }
      })
      .catch((err) => setError(err?.message || 'Unexpected analytics error.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 text-xs text-slate-500">Loading database analytics...</div>;
  }

  if (error) {
    return (
      <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-blue-600" />
          <span>Platform Analytics</span>
        </h1>
        <p className="text-xs text-slate-500">
          Real monthly registrations, appointments, and revenue aggregated from MySQL.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-sm">Monthly Registrations (Last 6 Months)</h2>
          {monthlySeries.length === 0 ? (
            <p className="text-xs text-slate-400 py-16 text-center">No registration data available yet.</p>
          ) : (
            <div className="w-full h-64 min-h-[256px]">
              <ResponsiveContainer width="100%" height={256}>
                <BarChart data={monthlySeries}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="month" fontSize={11} />
                  <YAxis fontSize={11} allowDecimals={false} />
                  <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Bar dataKey="patients" name="Patients" fill="#ff7a2f" radius={[6, 6, 6, 6]} maxBarSize={22} />
                  <Bar dataKey="doctors" name="Doctors" fill="#ffffff" radius={[6, 6, 6, 6]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-sm">Monthly Appointments & Revenue (BDT)</h2>
          {monthlySeries.length === 0 ? (
            <p className="text-xs text-slate-400 py-16 text-center">No appointment or payment history available yet.</p>
          ) : (
            <div className="w-full h-64 min-h-[256px]">
              <ResponsiveContainer width="100%" height={256}>
                <AreaChart data={monthlySeries}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="month" fontSize={11} />
                  <YAxis fontSize={11} allowDecimals={false} />
                  <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Area type="monotone" dataKey="appointments" name="Appointments" stroke="#ff7a2f" fill="#ff7a2f" fillOpacity={0.22} />
                  <Area type="monotone" dataKey="revenueBDT" name="Revenue (BDT)" stroke="#ffffff" fill="#ffffff" fillOpacity={0.08} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
          <h2 className="font-bold text-sm">Doctors by Verification Status</h2>
          {doctorsByStatus.length === 0 ? (
            <p className="text-xs text-slate-400">No doctor records found.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {doctorsByStatus.map((row) => (
                <div key={row.status} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <span className="capitalize font-semibold">{row.status}</span>
                  <span className="font-bold">{row.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
          <h2 className="font-bold text-sm">Appointments by Status</h2>
          {appointmentsByStatus.length === 0 ? (
            <p className="text-xs text-slate-400">No appointment records found.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {appointmentsByStatus.map((row) => (
                <div key={row.status} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <span className="capitalize font-semibold">{row.status}</span>
                  <span className="font-bold">{row.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const AdminAnalytics: React.FC = () => (
  <ErrorBoundary fallbackTitle="Analytics failed to render safely">
    <AnalyticsContent />
  </ErrorBoundary>
);
