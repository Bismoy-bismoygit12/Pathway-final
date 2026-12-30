'use client';

import React, { useMemo, useState } from 'react';
import { NavLink, Link, useNavigate } from '@/lib/router';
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
  Inbox,
  Search,
  Star
} from '@/lib/icons';
import { useAuth } from '../../context/AuthContext';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { LogoMark } from '../common/Logo';

const ADMIN_GROUPS = [
  {
    title: 'Menu',
    items: [
      { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
      { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
      { to: '/admin/users', label: 'Users', icon: Users },
      { to: '/admin/doctors', label: 'Doctors', icon: Stethoscope },
      { to: '/admin/reviews', label: 'Reviews', icon: Star },
      { to: '/admin/appointments', label: 'Appointments', icon: Calendar },
      { to: '/admin/payments', label: 'Payments', icon: Wallet },
      { to: '/admin/messages', label: 'Messages', icon: Inbox },
    ],
  },
  {
    title: 'Website',
    items: [
      { to: '/admin/cms', label: 'Website CMS', icon: FileEdit },
      { to: '/admin/media', label: 'Media Library', icon: ImageIcon },
    ],
  },
  {
    title: 'Account',
    items: [
      { to: '/admin/admins', label: 'Admins', icon: ShieldCheck },
      { to: '/admin/activity-logs', label: 'Activity Logs', icon: ScrollText },
      { to: '/admin/gateways', label: 'Gateways', icon: PlugZap },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const ALL_ITEMS = ADMIN_GROUPS.flatMap((g) => g.items);

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');

  const name = currentUser?.fullName || 'Super Admin';
  const firstName = name.split(' ')[0];
  const initials = name.split(/\s+/).map((part: string) => part[0]).slice(0, 2).join('').toUpperCase();
  const role = String(currentUser?.adminSubrole || 'super_admin').replace(/_/g, ' ');
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const today = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  // The search box jumps to an admin section by name
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? ALL_ITEMS.filter((item) => item.label.toLowerCase().includes(q)) : [];
  }, [query]);

  const go = (to: string) => {
    setQuery('');
    navigate(to);
  };

  return (
    <div className="adm dark min-h-dvh font-sans">
      <div className="adm-frame">
        {mobileOpen && <div onClick={() => setMobileOpen(false)} aria-hidden="true" className="fixed inset-0 bg-black/60 backdrop-blur-xs z-30 lg:hidden" />}

        <aside className={`adm-side ${mobileOpen ? 'adm-side-open' : ''}`}>
          <div className="flex items-center justify-between px-2 pt-1 pb-5">
            <Link to="/admin/dashboard" className="flex items-center gap-2.5">
              <LogoMark className="w-7 h-7 text-white shrink-0" />
              <span className="font-display text-lg font-semibold tracking-tight text-white">Pathway</span>
            </Link>
            <button onClick={() => setMobileOpen(false)} className="adm-icon-btn adm-mobile-only" aria-label="Close admin menu">
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="flex-1 space-y-5 overflow-y-auto overscroll-contain pr-1">
            {ADMIN_GROUPS.map((group) => (
              <div key={group.title}>
                <p className="adm-side-title">{group.title}</p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) => `adm-nav ${isActive ? 'adm-nav-active' : ''}`}
                      >
                        {({ isActive }) => (
                          <>
                            <Icon weight={isActive ? 'fill' : 'regular'} className="w-[18px] h-[18px] shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="adm-side-card mt-4">
            <p className="text-sm font-semibold text-white">Public website</p>
            <p className="mt-1 text-[11px] leading-snug text-[#a3978e]">See the site the way visitors see it.</p>
            <Link to="/" className="adm-white-btn mt-3">
              <ExternalLink className="w-3.5 h-3.5" />
              Open site
            </Link>
          </div>
          <button onClick={() => logout('/admin/login')} className="adm-nav mt-2 w-full text-rose-300 hover:text-rose-200">
            <LogOut weight="regular" className="w-[18px] h-[18px] shrink-0" />
            <span>Sign out</span>
          </button>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="adm-top">
            <div className="flex items-center gap-3 min-w-0">
              <button onClick={() => setMobileOpen(true)} className="adm-icon-btn adm-mobile-only" aria-label="Open admin menu">
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <p className="truncate font-display text-xl sm:text-2xl font-semibold tracking-tight text-white">
                  {greeting}, {firstName}
                </p>
                <p className="truncate text-xs text-[#a3978e]">Pathway admin panel. Signed in as {role}.</p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              <form
                className="relative hidden md:block"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (matches[0]) go(matches[0].to);
                }}
              >
                <Search weight="regular" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a3978e]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search admin sections"
                  aria-label="Search admin sections"
                  className="adm-search"
                />
                {matches.length > 0 && (
                  <ul className="adm-search-list">
                    {matches.map((item) => (
                      <li key={item.to}>
                        <button type="button" onClick={() => go(item.to)} className="adm-nav w-full">
                          <item.icon weight="regular" className="w-4 h-4 shrink-0" />
                          {item.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </form>
              <span className="adm-chip adm-date">
                <Calendar weight="regular" className="w-4 h-4 text-[#a3978e]" />
                {today}
              </span>
              <Link to="/admin/settings" className="adm-chip adm-account">
                <span className="adm-avatar">{initials}</span>
                <span className="hidden sm:block min-w-0 text-left">
                  <span className="block truncate text-xs font-semibold text-white">{name}</span>
                  <span className="block truncate text-[10px] capitalize text-[#a3978e]">{role}</span>
                </span>
              </Link>
            </div>
          </header>

          <main className="adm-main">
            <ErrorBoundary fallbackTitle="An admin module failed to render safely">{children}</ErrorBoundary>
          </main>
        </div>
      </div>
    </div>
  );
};
