'use client';

import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from '@/lib/router';
import {
  Globe,
  Bell,
  User,
  LogOut,
  Menu,
  X,
  PhoneCall,
  Sun,
  Moon,
  ShieldCheck,
  Award,
  LayoutDashboard,
  Shield,
  ChevronRight
} from '@/lib/icons';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { useNotifications } from '../../context/NotificationContext';
import { useCms } from '../../context/CmsContext';
import { QuickExitButton } from '../common/QuickExit';
import { LogoMark } from '../common/Logo';
import { GetHelpModal } from '../common/GetHelpModal';
import avatarList from '../../data/avatars.json';

export const Header: React.FC = () => {
  const { currentUser, isAuthenticated, logout } = useAuth();
  const { language, toggleLanguage, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { unreadCount, notifications, markAsRead } = useNotifications();
  const { sections, isPreview } = useCms();

  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const isBn = language === 'bn';
  const navCms = sections.navigation || {};
  const showAnnouncement = navCms.showAnnouncementBar !== false;
  const announcementText = isBn
    ? navCms.announcementBn || 'শান্ত পদক্ষেপে সুস্থতার প্রতিশ্রুতি • নির্ভরযোগ্য স্বাস্থ্য সহায়তা'
    : navCms.announcementEn || 'Committed to Health & Recovery. Guided with Compassion.';

  const defaultNavItems = [
    { id: 'nav-services', url: '/services', labelEn: 'Services', labelBn: 'সেবাসমূহ', enabled: true },
    { id: 'nav-doctors', url: '/doctors', labelEn: 'Doctors', labelBn: 'ডাক্তার খুঁজুন', enabled: true },
    { id: 'nav-library', url: '/library', labelEn: 'Library', labelBn: 'তথ্যভাণ্ডার', enabled: true },
    { id: 'nav-about', url: '/about', labelEn: 'About', labelBn: 'আমাদের সম্পর্কে', enabled: true },
    { id: 'nav-faq', url: '/faq', labelEn: 'FAQ', labelBn: 'সচরাচর জিজ্ঞাসা', enabled: true },
    { id: 'nav-contact', url: '/contact', labelEn: 'Contact', labelBn: 'যোগাযোগ', enabled: true },
  ];

  const navItems: any[] = Array.isArray(navCms.items) && navCms.items.length > 0
    ? navCms.items.filter((i: any) => i.enabled !== false)
    : defaultNavItems;

  const userAvatarObj = avatarList.find((a) => a.id === currentUser?.avatar) || avatarList[0];

  const dashboardTarget =
    currentUser?.role === 'admin'
      ? '/admin/dashboard'
      : currentUser?.role === 'doctor'
      ? '/dashboard/doctor'
      : '/dashboard/patient';

  return (
    <>
      {isPreview && (
        <div className="bg-amber-500 text-slate-950 text-xs font-bold py-1.5 px-4 text-center">
          CMS DRAFT PREVIEW MODE — Unpublished changes are visible only to authenticated administrators.
        </div>
      )}

      {showAnnouncement && (
        <div className="bg-[#060505] text-slate-300 text-[11px] sm:text-xs font-medium py-1.5 px-3 sm:px-6 lg:px-8 border-b border-white/[0.06]">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse shrink-0" />
              <span className="truncate">{announcementText}</span>
            </div>

            <div className="hidden md:flex items-center gap-4 text-slate-400 shrink-0">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                <span>{isBn ? 'নির্ভরযোগ্য সেবা' : 'Quality You Can Trust'}</span>
              </span>
              <span className="text-slate-600">|</span>
              <span className="flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-cyan-400" />
                <span>{isBn ? 'যাচাইকৃত বিশেষজ্ঞ' : 'Verified Specialists'}</span>
              </span>
            </div>
          </div>
        </div>
      )}

      <header className="glass sticky top-0 z-30 border-b border-slate-200/80 dark:border-white/[0.07] transition-colors">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-3 xl:gap-6 min-w-0">
            <Link
              to="/"
              className="flex items-center gap-2 sm:gap-2.5 rounded-lg group shrink-0"
            >
              <LogoMark className="logo-live w-8 h-8 sm:w-9 sm:h-9 text-stone-900 dark:text-white shrink-0" />

              <div className="flex flex-col">
                <div className="flex items-center gap-1">
                  <span className="font-display font-bold text-lg sm:text-xl tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                    {t('app.name')}
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500 dark:bg-orange-400 shrink-0" />
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium -mt-1 hidden md:block lg:hidden xl:block whitespace-nowrap">
                  {isBn ? 'শান্ত পদক্ষেপে সুস্থতা' : 'Gentle Recovery Support'}
                </span>
              </div>
            </Link>

            {/* Bangla nav labels are wider, so in Bangla the inline nav starts at xl and the menu button covers lg. */}
            <nav className={`hidden items-center gap-0.5 ${isBn ? 'xl:flex' : 'lg:flex xl:gap-1'}`}>
              {navItems.map((item) => {
                const isActive = location.pathname === item.url;
                const label = isBn ? item.labelBn : item.labelEn;
                return (
                  <Link
                    key={item.id || item.url}
                    to={item.url}
                    target={item.openInNewTab ? '_blank' : undefined}
                    rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                    aria-current={isActive ? 'page' : undefined}
                    className={`nav-link px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <QuickExitButton />

            <button
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="group hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/[0.05] text-slate-700 dark:text-slate-200 hover:border-orange-400/60 transition cursor-pointer shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-[18px] h-[18px] text-amber-400 transition-transform duration-500 group-hover:rotate-90" />
              ) : (
                <Moon className="w-[18px] h-[18px] text-blue-600 transition-transform duration-500 group-hover:-rotate-12" />
              )}
            </button>

            <button
              onClick={toggleLanguage}
              aria-label="Switch language"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white/70 dark:bg-white/[0.05] hover:border-orange-400/60 border border-slate-200 dark:border-white/10 transition cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>{language === 'en' ? 'বাংলা' : 'English'}</span>
            </button>

            <button
              onClick={() => setIsHelpOpen(true)}
              aria-label={t('app.getHelpNow')}
              className="help-pill inline-flex items-center justify-center gap-1.5 h-9 w-9 md:w-auto md:px-4 lg:w-9 lg:px-0 xl:w-auto xl:px-4 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[13px] font-semibold transition-all cursor-pointer shrink-0 whitespace-nowrap"
            >
              <PhoneCall className="w-4 h-4 shrink-0" weight="fill" />
              <span className="hidden md:inline lg:hidden xl:inline">{t('app.getHelpNow')}</span>
            </button>

            {isAuthenticated && currentUser ? (
              <div className="flex items-center gap-2 relative">
                {currentUser.role !== 'admin' && (
                  <div className="relative">
                    <button
                      onClick={() => setIsNotifOpen(!isNotifOpen)}
                      aria-label="Notifications"
                      className="p-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition relative cursor-pointer"
                    >
                      <Bell className="w-4 h-4" />
                      {unreadCount > 0 && (
                        <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500" />
                      )}
                    </button>

                    {isNotifOpen && (
                      <div className="menu-in fixed inset-x-3 top-16 sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 sm:w-80 bg-white dark:bg-[#161312] rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10 p-4 z-50">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                          <span className="font-semibold text-xs uppercase tracking-wider text-slate-500">
                            {t('nav.notifications')}
                          </span>
                          <Link
                            to="/notifications"
                            onClick={() => setIsNotifOpen(false)}
                            className="text-xs text-blue-600 hover:underline font-medium"
                          >
                            View all
                          </Link>
                        </div>

                        <div className="mt-2 divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
                          {notifications.length === 0 ? (
                            <p className="text-xs text-slate-400 py-4 text-center">No notifications</p>
                          ) : (
                            notifications.slice(0, 4).map((n) => (
                              <div
                                key={n.id}
                                onClick={() => {
                                  markAsRead(n.id);
                                  if (n.link) {
                                    navigate(n.link);
                                    setIsNotifOpen(false);
                                  }
                                }}
                                className={`py-2.5 px-2 rounded-xl text-left cursor-pointer transition ${
                                  !n.read ? 'bg-blue-50/50 dark:bg-blue-950/20' : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                                }`}
                              >
                                <div className="font-medium text-xs text-slate-900 dark:text-slate-100">
                                  {isBn ? n.titleBn : n.title}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                                  {isBn ? n.bodyBn : n.body}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="relative">
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    aria-label="User Account Menu"
                    className="flex items-center gap-2 p-1 sm:pl-2.5 rounded-full border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                  >
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 max-w-[90px] xl:max-w-[110px] truncate hidden md:inline">
                      {currentUser.fullName || currentUser.nickname}
                    </span>
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-semibold border ${userAvatarObj.color}`}>
                      {currentUser.role === 'admin' ? <Shield className="w-3.5 h-3.5 text-blue-700" /> : userAvatarObj.emoji}
                    </div>
                  </button>

                  {isUserMenuOpen && (
                    <div className="menu-in absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] bg-white dark:bg-[#161312] rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10 p-2 z-50">
                      <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
                        <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                          {currentUser.fullName || currentUser.nickname}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{currentUser.email}</div>
                        <span className="inline-block mt-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                          {currentUser.role === 'admin' ? currentUser.adminSubrole || 'admin' : currentUser.role}
                        </span>
                      </div>

                      <Link
                        to={dashboardTarget}
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                      >
                        <LayoutDashboard className="w-4 h-4 text-blue-600" />
                        <span>{currentUser.role === 'admin' ? 'Admin Panel' : 'Dashboard'}</span>
                      </Link>

                      {currentUser.role !== 'admin' && (
                        <Link
                          to={currentUser.role === 'doctor' ? '/dashboard/doctor?tab=profile' : '/dashboard/profile'}
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        >
                          <User className="w-4 h-4 text-slate-500" />
                          <span>{t('nav.profile')}</span>
                        </Link>
                      )}

                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          logout(currentUser.role === 'admin' ? '/admin/login' : '/');
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition text-left mt-1 border-t border-slate-100 dark:border-slate-800 pt-2 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>{t('nav.logout')}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Link
                  to="/login"
                  className="px-3 py-2 rounded-full text-[13px] font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition hidden md:inline-block whitespace-nowrap"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center h-9 px-3.5 sm:px-4 rounded-full bg-blue-700 text-white text-[13px] font-semibold whitespace-nowrap shrink-0"
                >
                  <span className="sm:hidden">{isBn ? 'নিবন্ধন' : 'Sign Up'}</span>
                  <span className="hidden sm:inline">{t('nav.signup')}</span>
                </Link>
              </div>
            )}

            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle mobile menu"
              className={`${isBn ? 'xl:hidden' : 'lg:hidden'} p-1.5 sm:p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0`}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className={`mobile-menu ${isBn ? 'xl:hidden' : 'lg:hidden'} px-4 pt-3 pb-5 border-t border-slate-200 dark:border-white/[0.07] bg-white dark:bg-[#0e0c0b] space-y-2 max-h-[calc(100dvh-3.5rem)] overflow-y-auto shadow-lg`}>
            <div className="sm:hidden grid grid-cols-2 gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={toggleTheme}
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-400" />
                    <span>{isBn ? 'হালকা মোড' : 'Light Mode'}</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-blue-600" />
                    <span>{isBn ? 'ডার্ক মোড' : 'Dark Mode'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={toggleLanguage}
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>{language === 'en' ? 'বাংলা' : 'English'}</span>
              </button>
            </div>

            <div className="space-y-1">
              {navItems.map((item, idx) => (
                <Link
                  key={item.id || item.url}
                  to={item.url}
                  onClick={() => setIsMobileMenuOpen(false)}
                  style={{ animationDelay: `${idx * 40}ms` }}
                  className="mobile-menu-item flex items-center justify-between px-3 py-3 rounded-xl text-base font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/[0.05]"
                >
                  <span>{isBn ? item.labelBn : item.labelEn}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </Link>
              ))}
            </div>

            {!isAuthenticated && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-center px-3 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                  >
                    {t('nav.login')}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-center px-3 py-2.5 rounded-xl text-xs font-semibold bg-blue-700 text-white"
                  >
                    {t('nav.signup')}
                  </Link>
                </div>
                <Link
                  to="/register/doctor"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-xl text-xs font-medium text-center text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Doctor Application
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <GetHelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
    </>
  );
};
