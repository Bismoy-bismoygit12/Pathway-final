import React from 'react';
import { NavLink } from 'react-router-dom';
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
  Brain
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';

export const Sidebar: React.FC = () => {
  const { t } = useLanguage();
  const { currentUser } = useAuth();

  const patientItems = [
    { to: '/dashboard/patient', label: t('nav.myDay'), icon: Sun },
    { to: '/goals', label: t('nav.goals'), icon: CheckCircle2 },
    { to: '/program', label: t('nav.program'), icon: Brain },
    { to: '/dashboard/appointments', label: t('nav.appointments'), icon: Calendar },
    { to: '/chat', label: t('nav.chat'), icon: MessageSquareHeart },
    { to: '/library', label: t('nav.library'), icon: BookOpen },
    { to: '/dashboard/reports', label: t('nav.reports'), icon: FileText },
    { to: '/progress', label: t('nav.progress'), icon: TrendingUp },
    { to: '/rewards', label: t('nav.rewards'), icon: Award },
    { to: '/relapse-support', label: t('nav.relapse'), icon: HeartHandshake },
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
    <aside className="hidden md:flex flex-col w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 min-h-full p-4 space-y-6 transition-colors">
      {currentUser && (
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/20 border border-blue-100 dark:border-blue-900/40 rounded-2xl p-3.5">
          <div className="text-xs font-bold text-blue-900 dark:text-blue-200 truncate">
            {currentUser.fullName || currentUser.nickname}
          </div>
          <div className="text-[11px] text-blue-700 dark:text-blue-400 capitalize mt-0.5">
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
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-amber-100 to-orange-50 text-orange-800 border border-orange-300 dark:from-amber-500/20 dark:to-orange-600/10 dark:text-orange-300 dark:border-orange-500/40 font-semibold'
                    : 'border border-transparent text-slate-600 dark:text-slate-300 hover:text-orange-700 dark:hover:text-orange-300 hover:bg-orange-50 dark:hover:bg-orange-500/10'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mt-auto">
        <NavLink
          to="/emergency"
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100/60 transition"
        >
          <LifeBuoy className="w-4 h-4 shrink-0" />
          <span>{t('app.getHelpNow')}</span>
        </NavLink>
      </div>
    </aside>
  );
};
