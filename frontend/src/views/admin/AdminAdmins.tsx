'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck, Plus, Trash2, MailCheck } from '@/lib/icons';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { FieldError } from '../../components/common/FieldError';
import { adminCreateSchema, validateForm, type FieldErrors } from '../../lib/validation';

export const AdminAdmins: React.FC = () => {
  const { currentUser } = useAuth();
  const isSuperAdmin = currentUser?.adminSubrole === 'super_admin';

  const [admins, setAdmins] = useState<any[]>([]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [subrole, setSubrole] = useState('admin');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const loadAdmins = async () => {
    const res = await api.get('/admin/admins');
    if (res.success && Array.isArray(res.data?.admins)) {
      setAdmins(res.data.admins);
    } else if (res.error) {
      setError(res.error);
    }
  };

  useEffect(() => {
    loadAdmins();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    const check = validateForm(adminCreateSchema, { fullName, email, password });
    if (!check.ok) {
      setFieldErrors(check.errors);
      setError(check.firstError);
      return;
    }
    setFieldErrors({});
    const res = await api.post('/admin/admins', {
      full_name: fullName,
      email,
      password,
      admin_subrole: subrole,
    });
    if (res.success) {
      setFullName('');
      setEmail('');
      setPassword('');
      setFeedback(res.data?.message || 'Administrator account created.');
      if (res.data?.requiresEmailVerification && res.data?.emailSent === false) {
        setError(res.data?.message || 'Verification code email could not be sent.');
        setFeedback('');
      }
      loadAdmins();
    } else {
      setError(res.error || 'Failed to create admin.');
    }
  };

  const toggleStatus = async (id: number, currentActive: boolean) => {
    const res = await api.patch(`/admin/admins/${id}/status`, { is_active: !currentActive });
    if (res.success) loadAdmins();
    else setError(res.error || 'Failed to update admin status.');
  };

  const resendCode = async (admin: any) => {
    setError('');
    setFeedback('');
    const res = await api.post(`/admin/admins/${admin.id}/resend-code`, {});
    if (res.success) setFeedback(res.data?.message || `A new verification code was sent to ${admin.email}.`);
    else setError(res.error || 'Failed to resend verification code.');
  };

  const removeAdmin = async (admin: any) => {
    if (!window.confirm(`Remove ${admin.full_name} (${admin.email}) as an admin? This permanently deletes the account and cannot be undone.`)) return;
    setError('');
    setFeedback('');
    const res = await api.delete(`/admin/admins/${admin.id}`);
    if (res.success) {
      setFeedback(`${admin.full_name} has been removed.`);
      loadAdmins();
    } else {
      setError(res.error || 'Failed to remove admin.');
    }
  };

  return (
    <div className="space-y-6 text-xs">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-blue-600" />
          <span>Admin Management</span>
        </h1>
        <p className="text-slate-500">Super Admin controls delegated administrative accounts. A new admin gets a 6-digit verification code by email and must enter it at their first sign in.</p>
      </div>

      {feedback && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">{feedback}</div>}
      {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">{error}</div>}

      {isSuperAdmin && (
        <form onSubmit={handleCreate} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <div>
            <label className="font-semibold block mb-1">Full Name</label>
            <input aria-invalid={!!fieldErrors.fullName} required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full p-2.5 rounded-xl border" />
            <FieldError message={fieldErrors.fullName} />
          </div>
          <div>
            <label className="font-semibold block mb-1">Email</label>
            <input aria-invalid={!!fieldErrors.email} required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-2.5 rounded-xl border" />
            <FieldError message={fieldErrors.email} />
          </div>
          <div>
            <label className="font-semibold block mb-1">Password</label>
            <input aria-invalid={!!fieldErrors.password} required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-2.5 rounded-xl border" />
            <FieldError message={fieldErrors.password} />
          </div>
          <div>
            <label className="font-semibold block mb-1">Role</label>
            <select value={subrole} onChange={(e) => setSubrole(e.target.value)} className="w-full p-2.5 rounded-xl border">
              <option value="admin">Admin</option>
              <option value="doctor_manager">Doctor Manager</option>
              <option value="content_manager">Content Manager</option>
            </select>
          </div>
          <button type="submit" className="py-2.5 px-4 rounded-xl bg-blue-700 text-white font-semibold flex items-center justify-center gap-1">
            <Plus className="w-4 h-4" />
            <span>Add Admin</span>
          </button>
        </form>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="rtable w-full text-left">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase text-[11px]">
            <tr>
              <th className="p-3">Admin</th>
              <th className="p-3">Role</th>
              <th className="p-3">Status</th>
              <th className="p-3">Last Login</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {admins.map((a) => (
              <tr key={a.id}>
                <td className="p-3">
                  <div className="font-bold">{a.full_name}</div>
                  <div className="text-slate-500">{a.email}</div>
                </td>
                <td className="p-3 uppercase font-semibold">{a.admin_subrole}</td>
                <td className="p-3">
                  <div>{a.is_active ? 'Active' : 'Disabled'}</div>
                  {a.email_verified === false && (
                    <div className="mt-1 inline-block px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[10px] font-semibold">
                      Email not verified
                    </div>
                  )}
                </td>
                <td className="p-3">{a.last_login_at ? new Date(a.last_login_at).toLocaleString() : 'Never'}</td>
                <td className="p-3 text-right">
                  {isSuperAdmin && a.admin_subrole !== 'super_admin' && a.id !== currentUser?.numericId && (
                    <div className="inline-flex flex-wrap justify-end gap-2">
                      {a.email_verified === false && (
                        <button
                          onClick={() => resendCode(a)}
                          className="px-3 py-1 rounded-lg border border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 font-semibold inline-flex items-center gap-1"
                        >
                          <MailCheck className="w-3.5 h-3.5" />
                          <span>Resend code</span>
                        </button>
                      )}
                      <button
                        onClick={() => toggleStatus(a.id, a.is_active)}
                        className="px-3 py-1 rounded-lg border font-semibold"
                      >
                        {a.is_active ? 'Disable' : 'Activate'}
                      </button>
                      <button
                        onClick={() => removeAdmin(a)}
                        className="px-3 py-1 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-semibold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
