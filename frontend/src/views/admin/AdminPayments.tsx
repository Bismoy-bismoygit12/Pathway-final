'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, XCircle, RotateCcw, Search, AlertCircle } from '@/lib/icons';
import { api } from '../../services/api';

interface AdminPayment {
  id: number;
  purpose: 'consultation' | 'subscription';
  planMonths: number | null;
  amount: number;
  method: string;
  gatewayMode: string;
  payerNumber: string | null;
  trxId: string | null;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  adminNote: string | null;
  payerName: string | null;
  payerEmail: string | null;
  payerPhone: string | null;
  doctorName: string | null;
  createdAt: string;
  paidAt: string | null;
}

const STATUS_STYLE: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  paid: 'bg-emerald-100 text-emerald-800',
  failed: 'bg-rose-100 text-rose-800',
  refunded: 'bg-slate-200 text-slate-700',
};

export const AdminPayments: React.FC = () => {
  const [status, setStatus] = useState<'pending' | 'paid' | 'failed' | 'refunded' | 'all'>('pending');
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<AdminPayment[]>([]);
  const [summary, setSummary] = useState({ pending: 0, paid: 0, paidTotal: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const qs = new URLSearchParams({ status, search }).toString();
    const res = await api.get(`/admin/payments?${qs}`);
    if (res.success) {
      setRows(res.data.payments || []);
      setSummary(res.data.summary || { pending: 0, paid: 0, paidTotal: 0 });
    } else {
      setMessage({ ok: false, text: res.error || 'Failed to load payments.' });
    }
    setLoading(false);
  }, [status, search]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (p: AdminPayment, action: 'approve' | 'reject' | 'refund') => {
    let note = '';
    if (action !== 'approve') {
      const typed = window.prompt(
        action === 'reject'
          ? 'Why is this payment rejected? The patient will see this note.'
          : 'Refund note (optional):',
        action === 'reject' ? 'Transaction ID not found in our statement' : ''
      );
      if (typed === null) return;
      note = typed;
    }
    setBusyId(p.id);
    const res = await api.patch(`/admin/payments/${p.id}`, { action, note });
    setBusyId(null);
    setMessage({ ok: res.success, text: res.success ? res.data?.message : res.error || 'Failed.' });
    if (res.success) load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Payments</h1>
        <p className="text-sm text-slate-500 mt-1">
          Check each Transaction ID in your bKash / Nagad app or statement, then approve or reject it. Approving a
          membership payment turns on Premium for that patient automatically.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Waiting for verification</p>
          <p className="text-2xl font-bold text-amber-600">{summary.pending}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Approved payments</p>
          <p className="text-2xl font-bold">{summary.paid}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Total received</p>
          <p className="text-2xl font-bold text-emerald-600">৳{summary.paidTotal.toLocaleString()}</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="inline-flex p-1 bg-slate-200/60 dark:bg-slate-800 rounded-xl text-xs">
          {(['pending', 'paid', 'failed', 'refunded', 'all'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`px-3 py-1.5 rounded-lg capitalize font-medium ${
                status === s ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {s === 'failed' ? 'rejected' : s}
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search TrxID, phone, name or email"
            className="w-full pl-9 pr-3 py-2 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
        </div>
      </div>

      {message && (
        <div
          className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
            message.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
          }`}
        >
          {message.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {message.text}
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="rtable w-full text-left text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500">
            <tr>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Patient</th>
              <th className="py-3 px-4">For</th>
              <th className="py-3 px-4">Amount</th>
              <th className="py-3 px-4">Method / TrxID</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-500 text-xs">
                  Loading...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-500 text-xs">
                  No payments here.
                </td>
              </tr>
            ) : (
              rows.map((p) => (
                <tr key={p.id} className="align-top">
                  <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(p.createdAt).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' })}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium">{p.payerName || '-'}</div>
                    <div className="text-xs text-slate-500">{p.payerEmail}</div>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    {p.purpose === 'subscription'
                      ? `Premium ${p.planMonths || 1} month(s)`
                      : `Consultation${p.doctorName ? ` with ${p.doctorName}` : ''}`}
                  </td>
                  <td className="py-3 px-4 font-semibold whitespace-nowrap">৳{p.amount.toLocaleString()}</td>
                  <td className="py-3 px-4 text-xs">
                    <div className="uppercase font-semibold">
                      {p.method} {p.gatewayMode === 'api' ? '(auto)' : ''}
                    </div>
                    {p.trxId && <div className="font-mono">{p.trxId}</div>}
                    {p.payerNumber && <div className="text-slate-500">from {p.payerNumber}</div>}
                    {p.adminNote && <div className="text-slate-400 mt-1">{p.adminNote}</div>}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${STATUS_STYLE[p.status]}`}>
                      {p.status === 'failed' ? 'rejected' : p.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                    {p.status === 'pending' && (
                      <>
                        <button
                          disabled={busyId === p.id}
                          onClick={() => act(p, 'approve')}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          disabled={busyId === p.id}
                          onClick={() => act(p, 'reject')}
                          className="px-2.5 py-1.5 rounded-lg border border-rose-300 text-rose-700 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    )}
                    {p.status === 'paid' && (
                      <button
                        disabled={busyId === p.id}
                        onClick={() => act(p, 'refund')}
                        className="px-2.5 py-1.5 rounded-lg border text-xs inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Mark refunded
                      </button>
                    )}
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
