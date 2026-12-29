'use client';

import React, { useState } from 'react';
import { NavLink, Link } from '@/lib/router';
import {
  LayoutDashboard,
  BarChart3,
  Users,
  Stethoscope,
  Calendar,
  FileEdit,
  Image as ImageIcon,
  ShieldCheck,
  ScrollText,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Wallet,
  PlugZap,
  Inbox
} from '@/lib/icons';
import { useAuth } from '../../context/AuthContext';
import { ErrorBoundary } from '../common/ErrorBoundary';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/doctors', label: 'Doctors', icon: Stethoscope },
  { to: '/admin/appointments', label: 'Appointments', icon: Calendar },
  { to: '/admin/payments', label: 'Payments', icon: Wallet },
  { to: '/admin/messages', label: 'Contact Messages', icon: Inbox },
  { to: '/admin/cms', label: 'Website CMS', icon: FileEdit },
  { to: '/admin/media', label: 'Media Library', icon: ImageIcon },
  { to: '/admin/admins', label: 'Admins', icon: ShieldCheck },
  { to: '/admin/activity-logs', label: 'Activity Logs', icon: ScrollText },
  { to: '/admin/gateways', label: 'Gateways (Pay / SMS / Images / AI)', icon: PlugZap },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="sticky top-0 z-30 bg-slate-900 text-white border-b border-slate-800 px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 -ml-1 rounded-lg hover:bg-slate-800 shrink-0"
            aria-label="Toggle admin menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="font-extrabold tracking-tight text-sm sm:text-base truncate">
            <span className="sm:hidden">Pathway Admin</span>
            <span className="hidden sm:inline">Pathway Super Admin</span>
          </span>
          <span className="hidden sm:inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-600/30 text-blue-300 border border-blue-500/40">
            {currentUser?.adminSubrole || 'super_admin'}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 text-xs shrink-0">
          <Link
            to="/home"
            aria-label="Open public site"
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Public Site</span>
          </Link>
          <button
            onClick={() => logout('/admin/login')}
            aria-label="Sign out"
            className="px-3 py-2 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex relative">
        {mobileOpen && (
          <div
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 top-14 bg-slate-950/50 backdrop-blur-xs z-30 lg:hidden"
          />
        )}
        <aside
          className={`${
            mobileOpen ? 'block fixed top-14 bottom-0 left-0 z-40 shadow-2xl overflow-y-auto overscroll-contain' : 'hidden'
          } lg:block lg:sticky lg:top-14 lg:self-start lg:h-[calc(100dvh-3.5rem)] lg:overflow-y-auto w-[min(16rem,85vw)] lg:w-60 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-3 space-y-1`}
        >
          <div className="px-3 py-2 mb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="text-xs font-bold truncate">{currentUser?.fullName || 'Super Admin'}</div>
            <div className="text-[11px] text-slate-500 truncate">{currentUser?.email}</div>
          </div>

          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2.5 lg:py-2 rounded-xl text-sm lg:text-xs font-semibold transition ${
                    isActive
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </aside>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl">
          <ErrorBoundary fallbackTitle="An admin module failed to render safely">
            {children}
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
};
