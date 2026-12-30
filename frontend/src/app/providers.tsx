'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { LanguageProvider } from '@/context/LanguageContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { NotificationProvider } from '@/context/NotificationContext';
import { CmsProvider } from '@/context/CmsContext';
import { ResponsiveTables } from '@/components/common/ResponsiveTables';
import { ScrollToTop } from '@/components/common/ScrollToTop';
import { IntroSplash } from '@/components/common/IntroSplash';
import { AppShell } from '@/components/layout/AppShell';

/**
 * The app keeps the session, language and theme in the browser, so the
 * interactive tree starts once the browser has taken over. Until then the
 * intro splash is on screen.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  return (
    <>
      <IntroSplash />
      {ready && (
        <Suspense fallback={null}>
          <ScrollToTop />
          <LanguageProvider>
            <ThemeProvider>
              <AuthProvider>
                <CmsProvider>
                  <NotificationProvider>
                    <ResponsiveTables />
                    <AppShell>{children}</AppShell>
                  </NotificationProvider>
                </CmsProvider>
              </AuthProvider>
            </ThemeProvider>
          </LanguageProvider>
        </Suspense>
      )}
    </>
  );
}
