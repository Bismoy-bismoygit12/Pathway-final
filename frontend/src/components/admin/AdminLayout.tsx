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
import { LogoMark } from '../common/Logo';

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
    <div className="app-canvas min-h-dvh text-slate-900 dark:text-slate-100 flex flex-col font-sans">
      <header className="sticky top-0 z-30 bg-[#0e0c0b]/90 backdrop-blur-xl text-white border-b border-white/[0.08] px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 -ml-1 rounded-lg hover:bg-slate-800 shrink-0"
            aria-label="Toggle admin menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <LogoMark className="w-7 h-7 text-white shrink-0" />
          <span className="font-display font-bold tracking-tight text-base sm:text-lg truncate">
            <span className="sm:hidden">Pathway Admin</span>
            <span className="hidden sm:inline">Pathway Super Admin</span>
          </span>
          <span className="hidden sm:inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-600/30 text-blue-300 border border-blue-500/40">
            {currentUser?.adminSubrole || 'super_admin'}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 text-xs shrink-0">
          <Link
            to="/"
            aria-label="Open public site"
            className="px-3 py-2 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 text-slate-100 font-medium flex items-center gap-1.5 transition"
          >
            <ExternalLink className="w-4 h-4" />
            <span className="hidden sm:inline">Public Site</span>
          </Link>
          <button
            onClick={() => logout('/admin/login')}
            aria-label="Sign out"
            className="px-3 py-2 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/20 text-rose-300 font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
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
          } lg:block lg:sticky lg:top-14 lg:self-start lg:h-[calc(100dvh-3.5rem)] lg:overflow-y-auto w-[min(16rem,85vw)] lg:w-64 shrink-0 bg-white dark:bg-[#0e0c0b] lg:bg-white/70 lg:dark:bg-white/[0.02] lg:backdrop-blur-xl border-r border-slate-200/80 dark:border-white/[0.07] p-3 space-y-1`}
        >
          <div className="px-3 py-2 mb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="text-sm font-semibold truncate">{currentUser?.fullName || 'Super Admin'}</div>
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
                  `side-link group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'side-link-active text-orange-900 dark:text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.05]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      weight={isActive ? 'fill' : 'duotone'}
                      className={`w-5 h-5 shrink-0 transition-transform duration-300 group-hover:scale-110 ${isActive ? 'text-blue-600 dark:text-blue-400' : ''}`}
                    />
                    <span>{item.label}</span>
                  </>
                )}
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
