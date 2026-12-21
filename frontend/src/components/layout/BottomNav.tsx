import React from 'react';
import { NavLink } from 'react-router-dom';
import { Sun, CheckCircle2, Calendar, MessageSquareHeart, User, Stethoscope, Clock } from 'lucide-react';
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
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-1.5 sm:px-4 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-center justify-around shadow-lg transition-colors"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center min-w-0 flex-1 py-1 px-1 sm:px-3 rounded-xl transition text-[10px] sm:text-[11px] font-medium ${
                isActive
                  ? 'text-blue-700 dark:text-blue-400 font-bold scale-105'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`
            }
          >
            <Icon className="w-5 h-5 mb-0.5 shrink-0" />
            <span className="truncate max-w-full">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};
