'use client';

import React, { Suspense, useState } from 'react';
import { useLocation } from '@/lib/router';
import { useAuth } from '@/context/AuthContext';
import { Header } from './Header';
import { Footer } from './Footer';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { QuickExitButton } from '@/components/common/QuickExit';
import { GetHelpModal } from '@/components/common/GetHelpModal';
import { CookieBanner } from '@/components/common/CookieBanner';
import { OfflineBanner } from '@/components/common/OfflineBanner';
import { SessionTimeoutModal } from '@/components/common/SessionTimeoutModal';
import { FloatingChatWidget } from '@/components/chat/FloatingChatWidget';
import { ScrollReveal } from '@/components/common/ScrollReveal';
import { PageLoader } from '@/components/common/PageLoader';
import { CravingSupport } from '@/components/recovery/CravingSupport';
import { DailyReminderWatcher } from '@/components/recovery/DailyReminder';

const PORTAL_PATHS = [
  '/dashboard',
  '/my-day',
  '/goals',
  '/program',
  '/training',
  '/visits',
  '/reports',
  '/progress',
  '/rewards',
  '/me',
  '/subscription',
  '/notifications',
  '/community',
  '/relapse-support',
  '/my-reasons',
  '/wellbeing-check',
  '/chat',
  '/library',
];

/** Frame around every screen: header, portal sidebar, footer and the floating helpers. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { isAuthenticated, currentUser } = useAuth();
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);

  const { pathname } = location;
  const isAdminRoute = pathname.startsWith('/admin');
  const isVideoCallRoute = pathname.startsWith('/video-call/');
  const isWeatherExitRoute = pathname === '/weather-forecast';

  // The weather page (Quick Exit) and the admin panel bring their own frame.
  if (isWeatherExitRoute || isAdminRoute) {
    return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
  }

  const isPortalRoute =
    isAuthenticated &&
    currentUser?.role !== 'admin' &&
    PORTAL_PATHS.some((path) => pathname.startsWith(path));

  return (
    <div className="app-canvas min-h-dvh text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      <OfflineBanner onOpenEmergency={() => setIsEmergencyModalOpen(true)} />
      {!isVideoCallRoute && <Header />}

      <div className="flex-1 flex w-full">
        {isPortalRoute && !isVideoCallRoute && (
          <aside className="hidden lg:block w-64 border-r border-slate-200/80 dark:border-white/[0.06] bg-white/70 dark:bg-white/[0.02] backdrop-blur-xl shrink-0 self-stretch">
            <div className="sticky top-16 h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain p-4">
              <Sidebar />
            </div>
          </aside>
        )}

        <div className="flex-1 min-w-0 flex flex-col">
          <main
            className={`flex-1 w-full min-w-0 ${
              isVideoCallRoute
                ? 'p-0'
                : isPortalRoute
                ? 'p-3.5 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-6xl'
                : 'p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto'
            }`}
          >
            <ScrollReveal />
            <Suspense fallback={<PageLoader />}>
              <div key={pathname} className="page-enter">
                {children}
              </div>
            </Suspense>
          </main>
          {/* Portal pages keep the footer beside the sidebar, so the sidebar stays put all the way down */}
          {isPortalRoute && !isVideoCallRoute && (
            <div className="pb-16 lg:pb-0">
              <Footer />
            </div>
          )}
        </div>
      </div>

      {isPortalRoute && !isVideoCallRoute && <BottomNav />}
      {!isVideoCallRoute && !isPortalRoute && <Footer />}

      {!isVideoCallRoute && (
        <>
          <QuickExitButton variant="floating" hasBottomNav={isPortalRoute} />
          <CravingSupport hasBottomNav={isPortalRoute} onOpenEmergency={() => setIsEmergencyModalOpen(true)} />
          <DailyReminderWatcher />
          {pathname !== '/chat' && (
            <FloatingChatWidget hasBottomNav={isPortalRoute} onOpenEmergency={() => setIsEmergencyModalOpen(true)} />
          )}
        </>
      )}

      <GetHelpModal isOpen={isEmergencyModalOpen} onClose={() => setIsEmergencyModalOpen(false)} />
      <SessionTimeoutModal />
      <CookieBanner />
    </div>
  );
}
