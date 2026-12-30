'use client';

import React from 'react';
import { NavLink } from '@/lib/router';
import {
  Sun,
  CheckCircle2,
  Calendar,
  MessageSquareHeart,
  BookOpen,
  FileText,
  TrendingUp,
  Award,
  LifeBuoy,
  User,
  HeartHandshake,
  Stethoscope,
  Clock,
  Brain,
  Heart,
  Lightbulb,
  ClipboardList
} from '@/lib/icons';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';

export const Sidebar: React.FC = () => {
  const { t, language } = useLanguage();
  const { currentUser } = useAuth();

  const patientItems = [
    { to: '/dashboard/patient', label: t('nav.myDay'), icon: Sun },
    { to: '/goals', label: t('nav.goals'), icon: CheckCircle2 },
    { to: '/program', label: t('nav.program'), icon: Brain },
    { to: '/training', label: language === 'bn' ? 'ট্রেনিং' : 'Training', icon: Lightbulb },
    { to: '/dashboard/appointments', label: t('nav.appointments'), icon: Calendar },
    { to: '/chat', label: t('nav.chat'), icon: MessageSquareHeart },
    { to: '/library', label: t('nav.library'), icon: BookOpen },
    { to: '/dashboard/reports', label: t('nav.reports'), icon: FileText },
    { to: '/progress', label: t('nav.progress'), icon: TrendingUp },
    { to: '/wellbeing-check', label: language === 'bn' ? 'সুস্থতা যাচাই' : 'Wellbeing check', icon: ClipboardList },
    { to: '/rewards', label: t('nav.rewards'), icon: Award },
    { to: '/relapse-support', label: t('nav.relapse'), icon: HeartHandshake },
    { to: '/my-reasons', label: language === 'bn' ? 'আমার কারণ' : 'My reasons', icon: Heart },
    { to: '/dashboard/profile', label: t('nav.profile'), icon: User },
  ];

  const doctorItems = [
    { to: '/dashboard/doctor', label: 'Doctor Overview', icon: Stethoscope },
    { to: '/dashboard/appointments', label: 'My Appointments', icon: Calendar },
    { to: '/dashboard/doctor?tab=availability', label: 'Availability Schedule', icon: Clock },
    { to: '/dashboard/doctor?tab=profile', label: 'Credentials & Profile', icon: User },
  ];

  const navItems = currentUser?.role === 'doctor' ? doctorItems : patientItems;

  return (
    <div className="flex flex-col min-h-full space-y-5">
      {currentUser && (
        <div className="lux-card !rounded-2xl p-3.5">
          <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
            {currentUser.fullName || currentUser.nickname}
          </div>
          <div className="text-xs text-blue-700 dark:text-blue-400 capitalize mt-0.5">
            {currentUser.role} Portal
            {currentUser.role === 'doctor' && currentUser.approvalStatus
              ? ` • ${currentUser.approvalStatus}`
              : ''}
          </div>
        </div>
      )}

      <nav className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `side-link group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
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
      </nav>

      <div className="pt-4 border-t border-slate-200/70 dark:border-white/[0.07] mt-auto">
        <NavLink
          to="/emergency"
          className="flex items-center gap-2.5 px-3 py-3 rounded-xl text-sm font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-400/20 hover:bg-emerald-100 dark:hover:bg-emerald-500/15 transition"
        >
          <LifeBuoy className="w-5 h-5 shrink-0" />
          <span>{t('app.getHelpNow')}</span>
        </NavLink>
      </div>
    </div>
  );
};
