'use client';

import React, { useEffect, useState } from 'react';
import { Link } from '@/lib/router';
import { Users, Stethoscope, Calendar, Clock, AlertCircle, CheckCircle2 } from '@/lib/icons';
import { api } from '../../services/api';

export const AdminDashboard: React.FC = () => {
  const [summary, setSummary] = useState<any>(null);
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/dashboard/summary').then((res) => {
      if (res.success && res.data?.summary) {
        setSummary(res.data.summary);
        setActivities(res.data.recentActivities || []);
      } else {
        setError(res.error || 'Failed to load dashboard metrics.');
      }
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="p-8 text-xs text-slate-500">Loading real-time MySQL metrics...</div>;
  if (error) {
    return (
      <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
        <AlertCircle className="w-4 h-4" />
        <span>{error}</span>
      </div>
    );
  }

  const cards = [
    { label: 'Total Registered Users', value: summary?.totalUsers ?? 0, sub: `${summary?.newRegistrations30d ?? 0} in last 30d`, icon: Users, to: '/admin/users' },
    { label: 'Total Doctors', value: summary?.totalDoctors ?? 0, sub: `${summary?.approvedDoctors ?? 0} approved • ${summary?.pendingDoctors ?? 0} pending`, icon: Stethoscope, to: '/admin/doctors' },
    { label: 'Total Appointments', value: summary?.totalAppointments ?? 0, sub: `${summary?.completedAppointments ?? 0} completed • ${summary?.pendingAppointments ?? 0} pending`, icon: Calendar, to: '/admin/appointments' },
    { label: 'Paid Revenue (BDT)', value: `৳${Number(summary?.totalRevenueBDT || 0).toLocaleString()}`, sub: `${summary?.paidTransactions ?? 0} paid transactions`, icon: CheckCircle2, to: '/admin/analytics' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Admin Dashboard</h1>
        <p className="text-xs text-slate-500">Live platform metrics computed directly from MySQL records.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              to={c.to}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-blue-400 transition space-y-2"
            >
              <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
                <span>{c.label}</span>
                <Icon className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-extrabold">{c.value}</div>
              <div className="text-[11px] text-slate-400">{c.sub}</div>
            </Link>
          );
        })}
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-sm flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-600" />
            <span>Recent Administrative Activities</span>
          </h2>
          <Link to="/admin/activity-logs" className="text-xs font-semibold text-blue-600 hover:underline">
            View all logs
          </Link>
        </div>

        {activities.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">No administrative activities logged yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {activities.map((a) => (
              <div key={a.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900 dark:text-white">{a.action}</span>
                  <span className="text-slate-500"> &bull; {a.target}</span>
                  <div className="text-[11px] text-slate-400">{a.actor_name} ({a.actor_role})</div>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">
                  {new Date(a.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
