'use client';

import React from 'react';
import { NavLink } from '@/lib/router';
import { Sun, CheckCircle2, Calendar, MessageSquareHeart, User, Stethoscope, Clock } from '@/lib/icons';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';

export const BottomNav: React.FC = () => {
  const { t } = useLanguage();
  const { currentUser } = useAuth();

  const patientItems = [
    { to: '/dashboard/patient', label: t('nav.myDay'), icon: Sun },
    { to: '/goals', label: t('nav.goals'), icon: CheckCircle2 },
    { to: '/dashboard/appointments', label: t('nav.appointments'), icon: Calendar },
    { to: '/chat', label: t('nav.chat'), icon: MessageSquareHeart },
    { to: '/dashboard/profile', label: t('nav.profileShort'), icon: User }
  ];

  const doctorItems = [
    { to: '/dashboard/doctor', label: 'Overview', icon: Stethoscope },
    { to: '/dashboard/appointments', label: 'Visits', icon: Calendar },
    { to: '/dashboard/doctor?tab=availability', label: 'Schedule', icon: Clock },
    { to: '/dashboard/doctor?tab=profile', label: 'Profile', icon: User }
  ];

  const items = currentUser?.role === 'doctor' ? doctorItems : patientItems;

  return (
    <nav
      aria-label="Mobile Navigation"
      className="glass lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200/80 dark:border-white/[0.08] px-1.5 sm:px-4 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-center justify-around shadow-[0_-12px_30px_-18px_rgba(0,0,0,0.5)] transition-colors"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center min-w-0 flex-1 py-1 px-1 sm:px-3 rounded-xl transition text-[11px] font-medium ${
                isActive
                  ? 'text-blue-700 dark:text-blue-300 font-semibold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`mb-0.5 flex h-8 w-14 items-center justify-center rounded-full transition-all duration-300 ${
                    isActive ? 'bg-orange-100 dark:bg-orange-500/20' : ''
                  }`}
                >
                  <Icon weight={isActive ? 'fill' : 'duotone'} className="w-5 h-5 shrink-0" />
                </span>
                <span className="truncate max-w-full">{item.label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
};
