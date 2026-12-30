'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, Mail, MailOpen, Phone, Trash2, Inbox, RefreshCw } from '@/lib/icons';
import { api } from '../../services/api';

interface ContactMessage {
  id: number;
  name: string | null;
  contact_info: string;
  message: string;
  is_read: boolean;
  created_at: string;
  read_at: string | null;
}

type StatusFilter = 'all' | 'unread' | 'read';

export const AdminMessages: React.FC = () => {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [unread, setUnread] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    const qs = new URLSearchParams({ status, search, limit: '200' });
    const res = await api.get(`/admin/contact-messages?${qs.toString()}`);
    // Backend replies { success, data: { messages, unread, total } }
    const body = res.data?.data ?? res.data;
    if (res.success && Array.isArray(body?.messages)) {
      setMessages(body.messages);
      setUnread(Number(body.unread) || 0);
      setTotal(Number(body.total) || 0);
    } else {
      setError(res.error || 'Failed to load contact messages.');
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const setRead = async (msg: ContactMessage, isRead: boolean) => {
    setBusyId(msg.id);
    const res = await api.patch(`/admin/contact-messages/${msg.id}`, { is_read: isRead });
    setBusyId(null);
    if (!res.success) {
      setError(res.error || 'Failed to update message.');
      return;
    }
    setMessages((list) =>
      status === 'all'
        ? list.map((m) => (m.id === msg.id ? { ...m, is_read: isRead } : m))
        : list.filter((m) => m.id !== msg.id)
    );
    if (msg.is_read !== isRead) setUnread((n) => Math.max(0, n + (isRead ? -1 : 1)));
  };

  const toggleOpen = (msg: ContactMessage) => {
    const next = openId === msg.id ? null : msg.id;
    setOpenId(next);
    if (next !== null && !msg.is_read) setRead(msg, true);
  };

  const remove = async (msg: ContactMessage) => {
    setBusyId(msg.id);
    const res = await api.delete(`/admin/contact-messages/${msg.id}`);
    setBusyId(null);
    setConfirmDeleteId(null);
    if (!res.success) {
      setError(res.error || 'Failed to delete message.');
      return;
    }
    setMessages((list) => list.filter((m) => m.id !== msg.id));
    setTotal((n) => Math.max(0, n - 1));
    if (!msg.is_read) setUnread((n) => Math.max(0, n - 1));
  };

  const isEmail = (v: string) => v.includes('@');

  return (
    <div className="space-y-6 text-xs">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Contact Messages</h1>
          <p className="text-slate-500">Messages people sent from the public "Contact Us" page.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200 font-bold">
            {unread} unread
          </span>
          <span className="px-3 py-1.5 rounded-full bg-slate-200 dark:bg-slate-800 font-semibold">{total} shown</span>
        </div>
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
          onKeyDown={(e) => e.key === 'Enter' && load()}
          placeholder="Search name, email/phone, or message..."
          className="flex-1 min-w-[220px] p-2.5 rounded-xl border bg-white dark:bg-slate-900"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as StatusFilter)}
          className="px-3 py-2.5 rounded-xl border bg-white dark:bg-slate-900"
        >
          <option value="all">All messages</option>
          <option value="unread">Unread only</option>
          <option value="read">Read only</option>
        </select>
        <button onClick={load} className="px-4 py-2.5 rounded-xl bg-blue-700 text-white font-semibold flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" />
          Search
        </button>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            Loading messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="p-10 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
            <Inbox className="w-8 h-8 mx-auto" />
            <div>No contact messages yet.</div>
          </div>
        ) : (
          messages.map((msg) => {
            const open = openId === msg.id;
            const busy = busyId === msg.id;
            return (
              <div
                key={msg.id}
                className={`rounded-2xl border bg-white dark:bg-slate-900 ${
                  msg.is_read ? 'border-slate-200 dark:border-slate-800' : 'border-blue-300 dark:border-blue-700 shadow-xs'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleOpen(msg)}
                  className="w-full text-left p-4 flex items-start gap-3"
                  aria-expanded={open}
                >
                  <span className={`mt-1 w-2 h-2 rounded-full shrink-0 ${msg.is_read ? 'bg-transparent' : 'bg-blue-600'}`} />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className={`text-sm ${msg.is_read ? 'font-semibold' : 'font-extrabold'}`}>
                        {msg.name || 'Anonymous'}
                      </span>
                      <span className="text-slate-500 flex items-center gap-1">
                        {isEmail(msg.contact_info) ? <Mail className="w-3 h-3" /> : <Phone className="w-3 h-3" />}
                        {msg.contact_info}
                      </span>
                      <span className="ml-auto text-slate-400 whitespace-nowrap">
                        {new Date(msg.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className={`text-slate-600 dark:text-slate-300 ${open ? 'whitespace-pre-wrap break-words' : 'truncate'}`}>
                      {msg.message}
                    </p>
                  </div>
                </button>

                {open && (
                  <div className="px-4 pb-4 pl-9 flex flex-wrap gap-2">
                    <a
                      href={isEmail(msg.contact_info) ? `mailto:${msg.contact_info}` : `tel:${msg.contact_info}`}
                      className="px-3 py-2 rounded-xl bg-blue-700 text-white font-semibold flex items-center gap-1.5"
                    >
                      {isEmail(msg.contact_info) ? <Mail className="w-3.5 h-3.5" /> : <Phone className="w-3.5 h-3.5" />}
                      {isEmail(msg.contact_info) ? 'Reply by email' : 'Call'}
                    </a>
                    <button
                      disabled={busy}
                      onClick={() => setRead(msg, !msg.is_read)}
                      className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-semibold flex items-center gap-1.5 disabled:opacity-60"
                    >
                      {msg.is_read ? <Mail className="w-3.5 h-3.5" /> : <MailOpen className="w-3.5 h-3.5" />}
                      {msg.is_read ? 'Mark as unread' : 'Mark as read'}
                    </button>
                    {confirmDeleteId === msg.id ? (
                      <>
                        <button
                          disabled={busy}
                          onClick={() => remove(msg)}
                          className="px-3 py-2 rounded-xl bg-rose-600 text-white font-semibold disabled:opacity-60"
                        >
                          Yes, delete
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-semibold"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteId(msg.id)}
                        className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-semibold flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
