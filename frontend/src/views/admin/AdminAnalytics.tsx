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

interface Retention {
  days: number;
  cohort: number;
  retained: number;
  rate: number | null;
}

interface Outcome {
  instrument: 'phq9' | 'gad7' | 'audit';
  usersTested: number;
  testsTaken: number;
  usersWithFollowUp: number;
  avgFirst: number | null;
  avgLatest: number | null;
  improvedPercent: number | null;
}

interface Engagement {
  totalPatients: number;
  activeToday: number;
  active7d: number;
  active30d: number;
  dailyActive: { day: string; activeUsers: number }[];
  retention7: Retention;
  retention30: Retention;
  outcomes: Outcome[];
  minGroupSize: number;
  trackingSince: string | null;
}

const OUTCOME_NAMES: Record<Outcome['instrument'], string> = {
  phq9: 'Low mood (PHQ-9, 0 to 27)',
  gad7: 'Anxiety (GAD-7, 0 to 21)',
  audit: 'Alcohol use (AUDIT, 0 to 40)'
};

const PANEL = 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6';

const shortDay = (day: string) => new Date(`${day}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

const RetentionTile: React.FC<{ title: string; data: Retention }> = ({ title, data }) => (
  <div className={PANEL}>
    <div className="text-xs text-slate-500">{title}</div>
    <div className="text-3xl font-extrabold mt-1">{data.rate === null ? 'No data yet' : `${data.rate}%`}</div>
    <p className="text-xs text-slate-500 mt-1">
      {data.cohort === 0
        ? `No patient joined ${data.days} to ${data.days + 30} days ago.`
        : `${data.retained} of the ${data.cohort} patients who joined ${data.days} to ${data.days + 30} days ago used the app again ${data.days} or more days after joining.`}
    </p>
  </div>
);

/** Totals only. No patient is named and groups under the minimum size are not shown. */
const EngagementSection: React.FC = () => {
  const [data, setData] = useState<Engagement | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/analytics/engagement').then((res) => {
      if (res.success && res.data?.engagement) setData(res.data.engagement);
      else setError(res.error || 'Failed to load engagement figures.');
    });
  }, []);

  if (error) {
    return (
      <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>Active users and outcomes: {error}</span>
      </div>
    );
  }
  if (!data) return <div className="p-4 text-xs text-slate-500">Loading active users and outcomes...</div>;

  const share = (count: number) => (data.totalPatients ? ` (${Math.round((count / data.totalPatients) * 100)}% of ${data.totalPatients})` : '');
  const tiles = [
    { label: 'Active today', value: data.activeToday },
    { label: 'Active in the last 7 days', value: data.active7d },
    { label: 'Active in the last 30 days', value: data.active30d }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-extrabold">Active patients and retention</h2>
        <p className="text-xs text-slate-500">
          A patient counts as active on a day they opened the app while signed in.
          {data.trackingSince ? ` Counted since ${shortDay(data.trackingSince)}; earlier days are estimated from finished goals, check-ins and last sign-in.` : ''}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {tiles.map((tile) => (
          <div key={tile.label} className={PANEL}>
            <div className="text-xs text-slate-500">{tile.label}</div>
            <div className="text-3xl font-extrabold mt-1">{tile.value}</div>
            <div className="text-xs text-slate-500 mt-1">patients{share(tile.value)}</div>
          </div>
        ))}
      </div>

      <div className={`${PANEL} space-y-4`}>
        <h3 className="font-bold text-sm">Patients active each day (last 30 days)</h3>
        <div className="w-full h-64 min-h-[256px]">
          <ResponsiveContainer width="100%" height={256}>
            <BarChart data={data.dailyActive.map((d) => ({ ...d, label: shortDay(d.day) }))}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" fontSize={11} interval={4} />
              <YAxis fontSize={11} allowDecimals={false} />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
              <Bar dataKey="activeUsers" name="Active patients" fill="#ff7a2f" radius={[4, 4, 0, 0]} maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <RetentionTile title="7-day retention" data={data.retention7} />
        <RetentionTile title="30-day retention" data={data.retention30} />
      </div>

      <div className={`${PANEL} space-y-3`}>
        <div>
          <h3 className="font-bold text-sm">Are patients getting better? (screening scores)</h3>
          <p className="text-xs text-slate-500">
            First score against latest score, for patients who took the same check on two different days. Lower is better.
            Averages appear once at least {data.minGroupSize} patients have a follow-up, so no single patient can be picked out.
            These are screening scores, not diagnoses.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <th className="py-2 pr-4 font-semibold">Check</th>
                <th className="py-2 pr-4 font-semibold text-right">Patients tested</th>
                <th className="py-2 pr-4 font-semibold text-right">With a follow-up</th>
                <th className="py-2 pr-4 font-semibold text-right">Average first score</th>
                <th className="py-2 pr-4 font-semibold text-right">Average latest score</th>
                <th className="py-2 font-semibold text-right">Score went down</th>
              </tr>
            </thead>
            <tbody>
              {data.outcomes.map((o) => (
                <tr key={o.instrument} className="border-b border-slate-100 dark:border-slate-800/60 last:border-0">
                  <td className="py-2.5 pr-4 font-semibold">{OUTCOME_NAMES[o.instrument]}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{o.usersTested}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{o.usersWithFollowUp}</td>
                  {o.avgFirst === null ? (
                    <td colSpan={3} className="py-2.5 text-right text-slate-400">
                      Needs {data.minGroupSize} patients with a follow-up
                    </td>
                  ) : (
                    <>
                      <td className="py-2.5 pr-4 text-right tabular-nums">{o.avgFirst}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums font-bold">{o.avgLatest}</td>
                      <td className="py-2.5 text-right tabular-nums">{o.improvedPercent}% of patients</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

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

      <EngagementSection />

      <h2 className="text-lg font-extrabold pt-2">Growth and revenue</h2>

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
