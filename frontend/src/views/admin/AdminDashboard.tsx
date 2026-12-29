'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Link } from '@/lib/router';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';
import { Users, Stethoscope, Calendar, AlertCircle, CheckCircle2, Wallet, ArrowUpRight, BarChart3, Search, Inbox, FileEdit, ScrollText } from '@/lib/icons';
import { api } from '../../services/api';

const DONUT = ['#ff7a2f', '#ffffff', '#ffb27c', '#8a4a26', '#4a3226', '#c9bdb4'];

const pillFor = (status: string) => {
  const s = String(status || '').toLowerCase();
  if (/(approved|completed|confirmed|paid|active|verified)/.test(s)) return 'adm-pill-good';
  if (/(pending|progress|scheduled|review)/.test(s)) return 'adm-pill-warn';
  if (/(reject|cancel|fail|suspend|blocked|no_show)/.test(s)) return 'adm-pill-bad';
  return '';
};

export const AdminDashboard: React.FC = () => {
  const [summary, setSummary] = useState<any>(null);
  const [activities, setActivities] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [roleTab, setRoleTab] = useState('all');
  const [query, setQuery] = useState('');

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
    // Charts are optional: they only appear when the analytics endpoint returns data
    api
      .get('/admin/analytics/growth')
      .then((res) => {
        if (res.success && res.data?.analytics) setAnalytics(res.data.analytics);
      })
      .catch(() => undefined);
  }, []);

  const monthly: any[] = Array.isArray(analytics?.monthlySeries) ? analytics.monthlySeries : [];
  const apptStatus: any[] = Array.isArray(analytics?.appointmentsByStatus) ? analytics.appointmentsByStatus : [];
  const doctorStatus: any[] = Array.isArray(analytics?.doctorsByStatus) ? analytics.doctorsByStatus : [];
  const apptTotal = apptStatus.reduce((sum, row) => sum + Number(row.count || 0), 0);
  const doctorTotal = doctorStatus.reduce((sum, row) => sum + Number(row.count || 0), 0);

  const roles = useMemo(() => Array.from(new Set(activities.map((a) => a.actor_role).filter(Boolean))) as string[], [activities]);
  const shown = activities.filter((a) => {
    const q = query.trim().toLowerCase();
    const inRole = roleTab === 'all' || a.actor_role === roleTab;
    const inQuery = !q || [a.action, a.target, a.actor_name].some((v) => String(v || '').toLowerCase().includes(q));
    return inRole && inQuery;
  });

  if (loading) return <div className="adm-panel p-8 text-xs text-slate-500">Loading real-time MySQL metrics...</div>;
  if (error) {
    return (
      <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
        <AlertCircle className="w-4 h-4" />
        <span>{error}</span>
      </div>
    );
  }

  const cards = [
    { label: 'Registered users', value: summary?.totalUsers ?? 0, sub: `${summary?.newRegistrations30d ?? 0} new in last 30 days`, icon: Users, to: '/admin/users', hot: true },
    { label: 'Doctors', value: summary?.totalDoctors ?? 0, sub: `${summary?.approvedDoctors ?? 0} approved, ${summary?.pendingDoctors ?? 0} pending`, icon: Stethoscope, to: '/admin/doctors' },
    { label: 'Appointments', value: summary?.totalAppointments ?? 0, sub: `${summary?.completedAppointments ?? 0} completed`, icon: Calendar, to: '/admin/appointments' },
    { label: 'Paid transactions', value: summary?.paidTransactions ?? 0, sub: 'All time', icon: CheckCircle2, to: '/admin/payments' },
  ];

  const minis = [
    { label: 'Completed visits', value: summary?.completedAppointments ?? 0, to: '/admin/appointments' },
    { label: 'Pending visits', value: summary?.pendingAppointments ?? 0, to: '/admin/appointments' },
    { label: 'Doctors to review', value: summary?.pendingDoctors ?? 0, to: '/admin/doctors' },
  ];

  const shortcuts = [
    { label: 'Review doctors', note: `${summary?.pendingDoctors ?? 0} waiting for approval`, icon: Stethoscope, to: '/admin/doctors' },
    { label: 'Contact messages', note: 'Read and answer visitors', icon: Inbox, to: '/admin/messages' },
    { label: 'Edit the website', note: 'Pages, FAQs and articles', icon: FileEdit, to: '/admin/cms' },
    { label: 'Activity logs', note: 'Everything admins have done', icon: ScrollText, to: '/admin/activity-logs' },
  ];

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Admin Dashboard</h1>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Revenue */}
        <section className="adm-panel adm-hero xl:col-span-5 p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-[#cfc5bd]">Paid revenue</p>
            <span className="adm-chip !h-8 !text-[11px]">
              <Wallet weight="regular" className="w-3.5 h-3.5" /> BDT
            </span>
          </div>
          <div className="mt-2 flex items-end justify-between gap-4">
            <p className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-white">
              ৳{Number(summary?.totalRevenueBDT || 0).toLocaleString()}
            </p>
            {monthly.length > 1 && (
              <div className="hidden sm:block h-16 w-36" aria-hidden="true">
                <ResponsiveContainer width="100%" height={64}>
                  <AreaChart data={monthly}>
                    <defs>
                      <linearGradient id="admSpark" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ff7a2f" stopOpacity={0.45} />
                        <stop offset="100%" stopColor="#ff7a2f" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Area type="monotone" dataKey="revenueBDT" stroke="#ff8a3f" strokeWidth={2} fill="url(#admSpark)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
          <p className="mt-2 text-[11px] text-[#a3978e]">From {summary?.paidTransactions ?? 0} paid transactions</p>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link to="/admin/payments" className="adm-btn"><ArrowUpRight weight="bold" className="w-3.5 h-3.5" /> Payments</Link>
            <Link to="/admin/analytics" className="adm-btn-ghost"><BarChart3 weight="regular" className="w-3.5 h-3.5" /> Analytics</Link>
            <Link to="/admin/appointments" className="adm-btn-ghost"><Calendar weight="regular" className="w-3.5 h-3.5" /> Appointments</Link>
          </div>

          <div className="mt-auto pt-5 grid grid-cols-3 gap-2">
            {minis.map((m) => (
              <Link key={m.label} to={m.to} className="rounded-2xl border border-white/10 bg-white/[0.05] p-3 transition hover:border-orange-400/50">
                <p className="truncate text-[10px] text-[#cfc5bd]">{m.label}</p>
                <p className="mt-1 text-base font-semibold text-white">{Number(m.value).toLocaleString()}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Stat cards */}
        <div className="xl:col-span-3 grid grid-cols-2 gap-4">
          {cards.map((c) => (
            <Link key={c.label} to={c.to} className={`adm-panel ${c.hot ? 'adm-hot' : ''} p-4 flex flex-col justify-between min-h-[9.5rem] transition hover:-translate-y-0.5`}>
              <span className="adm-tile"><c.icon weight="regular" className="w-4 h-4" /></span>
              <div>
                <p className={`text-[11px] ${c.hot ? 'text-[#3a1c08]' : 'text-[#a3978e]'}`}>{c.label}</p>
                <p className={`mt-0.5 font-display text-2xl font-semibold ${c.hot ? 'text-[#1a0f08]' : 'text-white'}`}>{Number(c.value).toLocaleString()}</p>
                <p className={`mt-0.5 text-[10px] ${c.hot ? 'text-[#4a2610]' : 'text-[#7d726a]'}`}>{c.sub}</p>
              </div>
            </Link>
          ))}
        </div>

        {/* Registrations chart */}
        <section className="adm-panel xl:col-span-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">New registrations</h2>
              <p className="text-[11px] text-[#a3978e]">Patients and doctors, last 6 months</p>
            </div>
            <div className="flex items-center gap-3 text-[10px] text-[#cfc5bd]">
              <span className="flex items-center gap-1"><i className="h-1.5 w-1.5 rounded-full bg-[#ff7a2f]" />Patients</span>
              <span className="flex items-center gap-1"><i className="h-1.5 w-1.5 rounded-full bg-white" />Doctors</span>
            </div>
          </div>
          {monthly.length === 0 ? (
            <p className="py-16 text-center text-xs text-[#a3978e]">No registration data available yet.</p>
          ) : (
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height={224}>
                <BarChart data={monthly} barGap={3}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="month" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis fontSize={10} allowDecimals={false} tickLine={false} axisLine={false} width={28} />
                  <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                  <Bar dataKey="patients" name="Patients" fill="#ff7a2f" radius={[6, 6, 6, 6]} maxBarSize={18} />
                  <Bar dataKey="doctors" name="Doctors" fill="#ffffff" radius={[6, 6, 6, 6]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Appointments by status */}
        {apptStatus.length > 0 && (
          <section className="adm-panel p-5">
            <h2 className="text-sm font-semibold">Appointments by status</h2>
            <p className="text-[11px] text-[#a3978e]">All appointments in the database</p>
            <div className="mt-4 flex items-center gap-5">
              <div className="relative h-36 w-36 shrink-0">
                <ResponsiveContainer width="100%" height={144}>
                  <PieChart>
                    <Pie data={apptStatus} dataKey="count" nameKey="status" innerRadius={46} outerRadius={68} paddingAngle={3} cornerRadius={5} stroke="none">
                      {apptStatus.map((row, i) => <Cell key={row.status} fill={DONUT[i % DONUT.length]} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-semibold text-white">{apptTotal.toLocaleString()}</span>
                  <span className="text-[9px] text-[#a3978e]">in total</span>
                </div>
              </div>
              <ul className="min-w-0 flex-1 space-y-2 text-xs">
                {apptStatus.map((row, i) => (
                  <li key={row.status} className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2 capitalize text-[#cfc5bd]">
                      <i className="h-2 w-2 shrink-0 rounded-[3px]" style={{ background: DONUT[i % DONUT.length] }} />
                      <span className="truncate">{String(row.status).replace(/_/g, ' ')}</span>
                    </span>
                    <span className="font-semibold text-white">{row.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* Doctors by status */}
        {doctorStatus.length > 0 && (
          <section className="adm-panel p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Doctor verification</h2>
              <Link to="/admin/doctors" className="adm-btn-ghost !h-8 !text-[11px]">Open doctors</Link>
            </div>
            <ul className="mt-4 space-y-4">
              {doctorStatus.map((row) => (
                <li key={row.status}>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="flex items-center gap-2.5">
                      <span className="adm-tile"><Stethoscope weight="regular" className="w-4 h-4" /></span>
                      <span className="font-semibold capitalize text-white">{String(row.status).replace(/_/g, ' ')}</span>
                    </span>
                    <span className="text-right">
                      <span className="block font-semibold text-white">{row.count}</span>
                      <span className="block text-[10px] text-[#a3978e]">of {doctorTotal} doctors</span>
                    </span>
                  </div>
                  <div className="adm-bar mt-2"><i style={{ width: `${doctorTotal ? Math.round((Number(row.count) / doctorTotal) * 100) : 0}%` }} /></div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Shortcuts */}
        <section className="adm-panel p-5">
          <h2 className="text-sm font-semibold">Shortcuts</h2>
          <ul className="mt-3 space-y-1">
            {shortcuts.map((s) => (
              <li key={s.label}>
                <Link to={s.to} className="group flex items-center gap-3 rounded-xl p-2 transition hover:bg-white/[0.05]">
                  <span className="adm-tile"><s.icon weight="regular" className="w-4 h-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-white">{s.label}</span>
                    <span className="block truncate text-[10px] text-[#a3978e]">{s.note}</span>
                  </span>
                  <ArrowUpRight weight="bold" className="w-3.5 h-3.5 text-[#ff7a2f] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Recent activities */}
      <section className="adm-panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-sm font-semibold">Recent activities</h2>
            <span className="adm-pill !px-2">{activities.length}</span>
            {roles.length > 1 && (
              <div className="adm-tabs">
                {['all', ...roles].map((r) => (
                  <button key={r} type="button" onClick={() => setRoleTab(r)} className={`adm-tab ${roleTab === r ? 'adm-tab-on' : ''}`}>
                    {r.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search weight="regular" className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#a3978e]" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" aria-label="Search activities" className="h-9 w-40 rounded-xl pl-8 pr-3 text-xs" />
            </div>
            <Link to="/admin/activity-logs" className="adm-btn-ghost !h-9">View all</Link>
          </div>
        </div>

        {shown.length === 0 ? (
          <p className="py-10 text-center text-xs text-[#a3978e]">
            {activities.length === 0 ? 'No administrative activities logged yet.' : 'No activities match this filter.'}
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-[36rem] text-left text-xs">
              <thead>
                <tr>
                  <th className="px-4">Action</th>
                  <th className="px-4">Target</th>
                  <th className="px-4">Admin</th>
                  <th className="px-4">Date</th>
                  <th className="px-4">Role</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((a) => (
                  <tr key={a.id}>
                    <td className="border-b px-4 py-3 font-semibold text-white">{a.action}</td>
                    <td className="border-b px-4 py-3 text-[#cfc5bd]">{a.target}</td>
                    <td className="border-b px-4 py-3 text-[#cfc5bd]">{a.actor_name}</td>
                    <td className="border-b px-4 py-3 text-[#cfc5bd]">{new Date(a.created_at).toLocaleString()}</td>
                    <td className="border-b px-4 py-3"><span className={`adm-pill ${pillFor(a.actor_role)}`}>{String(a.actor_role || '').replace(/_/g, ' ')}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
