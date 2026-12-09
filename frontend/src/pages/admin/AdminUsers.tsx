import React, { useEffect, useState } from 'react';
import { Search, Eye, AlertCircle, CheckCircle2 } from 'lucide-react';
import { api } from '../../services/api';

export const AdminUsers: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('patient');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [selectedDetail, setSelectedDetail] = useState<any>(null);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    const qs = new URLSearchParams({ role: roleFilter, status: statusFilter, search });
    const res = await api.get(`/admin/users?${qs.toString()}`);
    if (res.success && Array.isArray(res.data?.users)) {
      setUsers(res.data.users);
    } else {
      setError(res.error || 'Failed to load users.');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadUsers();
  }, [roleFilter, statusFilter]);

  const handleOpenDetail = async (id: number) => {
    setError('');
    const res = await api.get(`/admin/users/${id}`);
    if (res.success) {
      setSelectedDetail(res.data);
    } else {
      setError(res.error || 'Failed to load user details.');
    }
  };

  const handleStatusChange = async (id: number, account_status: string) => {
    setError('');
    setFeedback('');
    const res = await api.patch(`/admin/users/${id}/status`, { account_status });
    if (res.success) {
      setFeedback(res.data?.message || `Account status updated to ${account_status}.`);
      loadUsers();
      if (selectedDetail?.user?.id === id) handleOpenDetail(id);
    } else {
      setError(res.error || 'Failed to update account status.');
    }
  };

  return (
    <div className="space-y-6 text-xs">
      <div>
        <h1 className="text-2xl font-extrabold">User Management</h1>
        <p className="text-slate-500">View registered users and manage account statuses.</p>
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

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadUsers()}
            placeholder="Search name, email, or phone..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border bg-white dark:bg-slate-900 dark:border-slate-800"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border bg-white dark:bg-slate-900 dark:border-slate-800"
        >
          <option value="patient">Patients</option>
          <option value="doctor">Doctors</option>
          <option value="all">All Users</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border bg-white dark:bg-slate-900 dark:border-slate-800"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
          <option value="locked">Locked</option>
          <option value="inactive">Inactive</option>
        </select>
        <button onClick={loadUsers} className="px-4 py-2.5 rounded-xl bg-blue-700 text-white font-semibold">
          Search
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="rtable w-full text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[11px]">
            <tr>
              <th className="p-3">User</th>
              <th className="p-3">Email Verified</th>
              <th className="p-3">Status</th>
              <th className="p-3">Appointments</th>
              <th className="p-3">Reports</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-slate-400">Loading users...</td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-slate-400">No users found.</td></tr>
            ) : (
              users.map((u) => (
                <tr key={u.id}>
                  <td className="p-3">
                    <div className="font-bold">{u.full_name}</div>
                    <div className="text-slate-500">{u.email}</div>
                  </td>
                  <td className="p-3">{u.email_verified ? 'Verified' : 'Unverified'}</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold uppercase text-[10px]">
                      {u.account_status}
                    </span>
                  </td>
                  <td className="p-3">{u.appointmentCount}</td>
                  <td className="p-3">{u.reportCount}</td>
                  <td className="p-3 text-right space-x-2">
                    <button onClick={() => handleOpenDetail(u.id)} className="px-2.5 py-1 rounded-lg border font-semibold inline-flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" />
                      <span>Inspect</span>
                    </button>
                    {u.account_status === 'active' ? (
                      <button onClick={() => handleStatusChange(u.id, 'locked')} className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold">
                        Lock
                      </button>
                    ) : (
                      <button onClick={() => handleStatusChange(u.id, 'active')} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold">
                        Activate
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedDetail && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 space-y-4 border max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base">User Detail: {selectedDetail.user?.full_name}</h3>
              <button onClick={() => setSelectedDetail(null)} className="font-semibold text-slate-500">Close</button>
            </div>
            <div className="space-y-1">
              <div><strong>Email:</strong> {selectedDetail.user?.email}</div>
              <div><strong>Phone:</strong> {selectedDetail.user?.phone || 'Not provided'}</div>
              <div><strong>City:</strong> {selectedDetail.user?.city || 'Not provided'}</div>
              <div><strong>Verified:</strong> {selectedDetail.user?.email_verified ? 'Yes' : 'No'}</div>
              <div><strong>Status:</strong> {selectedDetail.user?.account_status}</div>
              <div><strong>Registered:</strong> {new Date(selectedDetail.user?.created_at).toLocaleString()}</div>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-center">
                <div className="font-extrabold text-base">{selectedDetail.metrics?.appointmentsCount ?? 0}</div>
                <div className="text-[10px] text-slate-500">Appointments</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-center">
                <div className="font-extrabold text-base">{selectedDetail.metrics?.goalsCompleted ?? 0}</div>
                <div className="text-[10px] text-slate-500">Goals Completed</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-center">
                <div className="font-extrabold text-base">{selectedDetail.metrics?.reportsUploaded ?? 0}</div>
                <div className="text-[10px] text-slate-500">Reports</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
