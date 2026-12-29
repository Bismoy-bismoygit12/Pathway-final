'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle } from '@/lib/icons';
import { api } from '../../services/api';

export const AdminLogs: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = async () => {
    setLoading(true);
    setError('');
    const qs = new URLSearchParams({ category, search, limit: '100' });
    const res = await api.get(`/admin/logs?${qs.toString()}`);
    if (res.success && Array.isArray(res.data?.logs)) {
      setLogs(res.data.logs);
    } else {
      setError(res.error || 'Failed to load activity logs.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadLogs();
  }, [category]);

  return (
    <div className="space-y-6 text-xs">
      <div>
        <h1 className="text-2xl font-extrabold">Activity Logs</h1>
        <p className="text-slate-500">Audit trail of logins, doctor verifications, CMS publishes, and settings updates.</p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && loadLogs()}
          placeholder="Search action, target, or actor..."
          className="flex-1 min-w-[220px] p-2.5 rounded-xl border bg-white dark:bg-slate-900"
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-2.5 rounded-xl border bg-white dark:bg-slate-900">
          <option value="all">All Categories</option>
          <option value="admin_action">Admin Actions</option>
          <option value="doctor_review">Doctor Reviews</option>
          <option value="doctor_registration">Doctor Registrations</option>
          <option value="user_registration">User Registrations</option>
          <option value="website_content">Website CMS</option>
          <option value="appointment">Appointments</option>
          <option value="account_change">Account Changes</option>
        </select>
        <button onClick={loadLogs} className="px-4 py-2.5 rounded-xl bg-blue-700 text-white font-semibold">Search</button>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="rtable w-full text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[11px]">
            <tr>
              <th className="p-3">Time</th>
              <th className="p-3">Category</th>
              <th className="p-3">Action & Target</th>
              <th className="p-3">Actor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr><td colSpan={4} className="p-6 text-center text-slate-400">Loading logs...</td></tr>
            ) : logs.length === 0 ? (
              <tr><td colSpan={4} className="p-6 text-center text-slate-400">No logs found.</td></tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td className="p-3 whitespace-nowrap text-slate-500">{new Date(log.created_at).toLocaleString()}</td>
                  <td className="p-3"><span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold">{log.category}</span></td>
                  <td className="p-3">
                    <div className="font-bold">{log.action}</div>
                    <div className="text-slate-500">{log.target} — {log.details}</div>
                  </td>
                  <td className="p-3">{log.actor_name} ({log.actor_role})</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
