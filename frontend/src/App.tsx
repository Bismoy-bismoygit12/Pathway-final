import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';

import { LanguageProvider } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { CmsProvider } from './context/CmsContext';

import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { Sidebar } from './components/layout/Sidebar';
import { BottomNav } from './components/layout/BottomNav';
import { QuickExitButton } from './components/common/QuickExit';
import { GetHelpModal } from './components/common/GetHelpModal';
import { CookieBanner } from './components/common/CookieBanner';
import { OfflineBanner } from './components/common/OfflineBanner';
import { SessionTimeoutModal } from './components/common/SessionTimeoutModal';
import { FloatingChatWidget } from './components/chat/FloatingChatWidget';
import { AdminLayout } from './components/admin/AdminLayout';

// Public Pages
import { Home as HomePage } from './pages/Home';
import { About as AboutPage } from './pages/About';
import { Services as ServicesPage } from './pages/Services';
import { Emergency as EmergencyPage } from './pages/Emergency';
import { Pricing as PricingPage } from './pages/Pricing';
import { HowItWorks as HowItWorksPage } from './pages/HowItWorks';
import { Faq as FaqPage } from './pages/Faq';
import { Contact as ContactPage } from './pages/Contact';
import { PrivacyPolicy as PrivacyPolicyPage } from './pages/PrivacyPolicy';
import { Terms as TermsPage } from './pages/Terms';
import { CookiePolicy as CookiePolicyPage } from './pages/CookiePolicy';
import { WeatherQuickExitPage } from './pages/WeatherQuickExitPage';
import { FindPsychiatrist as FindPsychiatristPage } from './pages/FindPsychiatrist';
import { DoctorProfile as DoctorProfilePage } from './pages/DoctorProfile';
import { Library as LibraryPage } from './pages/Library';
import { ArticleDetail as ArticleDetailPage } from './pages/ArticleDetail';

// Auth Pages
import { Login as LoginPage } from './pages/Login';
import { SignUp as SignUpPage } from './pages/SignUp';
import { DoctorRegister as DoctorRegisterPage } from './pages/DoctorRegister';
import { VerifyEmail as VerifyEmailPage } from './pages/VerifyEmail';
import { ForgotPassword as ForgotPasswordPage } from './pages/ForgotPassword';
import { ResetPassword as ResetPasswordPage } from './pages/ResetPassword';

// Patient & Doctor Portal Pages
import { Dashboard as DashboardPage } from './pages/Dashboard';
import { DoctorDashboard as DoctorDashboardPage } from './pages/DoctorDashboard';
import { DailyGoals as DailyGoalsPage } from './pages/DailyGoals';
import { Appointments as AppointmentsPage } from './pages/Appointments';
import { BookVisit as BookVisitPage } from './pages/BookVisit';
import { WaitingRoom as WaitingRoomPage } from './pages/WaitingRoom';
import { VideoCall as VideoCallPage } from './pages/VideoCall';
import { PostVisit as PostVisitPage } from './pages/PostVisit';
import { MedicalReports as MedicalReportsPage } from './pages/MedicalReports';
import { Progress as ProgressPage } from './pages/Progress';
import { Rewards as RewardsPage } from './pages/Rewards';
import { Chat as ChatPage } from './pages/Chat';
import { Profile as ProfilePage } from './pages/Profile';
import { RelapseSupport as RelapseSupportPage } from './pages/RelapseSupport';
import { SubscriptionPage } from './pages/Subscription';
import { PaymentGatewayPage } from './pages/PaymentGateway';
import { NotificationsPage } from './pages/NotificationsPage';
import { CommunityPage } from './pages/Community';

// Admin Pages
import { AdminLogin } from './pages/admin/AdminLogin';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminAnalytics } from './pages/admin/AdminAnalytics';
import { AdminUsers } from './pages/admin/AdminUsers';
import { AdminDoctors } from './pages/admin/AdminDoctors';
import { AdminAppointments } from './pages/admin/AdminAppointments';
import { AdminCms } from './pages/admin/AdminCms';
import { AdminMedia } from './pages/admin/AdminMedia';
import { AdminAdmins } from './pages/admin/AdminAdmins';
import { AdminLogs } from './pages/admin/AdminLogs';
import { AdminSettings } from './pages/admin/AdminSettings';
import { AdminPayments } from './pages/admin/AdminPayments';
import { AdminGateways } from './pages/admin/AdminGateways';

import { UserRole } from './types';

const RoleProtectedRoute: React.FC<{
  children: React.ReactNode;
  allowedRoles: UserRole[];
  redirectTo?: string;
}> = ({ children, allowedRoles, redirectTo = '/login' }) => {
  const { currentUser, isAuthenticated, isLoadingAuth } = useAuth();
  const location = useLocation();

  if (isLoadingAuth) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-xs text-slate-500">
        Verifying session...
      </div>
    );
  }

  if (!isAuthenticated || !currentUser) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(currentUser.role)) {
    const fallback =
      currentUser.role === 'admin'
        ? '/admin/dashboard'
        : currentUser.role === 'doctor'
        ? '/dashboard/doctor'
        : '/dashboard/patient';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
};

const RoleDashboardRedirect: React.FC = () => {
  const { currentUser, isAuthenticated, isLoadingAuth } = useAuth();
  if (isLoadingAuth) {
    return <div className="py-20 text-center text-xs text-slate-500">Loading dashboard...</div>;
  }
  if (!isAuthenticated || !currentUser) {
    return <Navigate to="/login" replace />;
  }
  if (currentUser.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  if (currentUser.role === 'doctor') return <Navigate to="/dashboard/doctor" replace />;
  return <Navigate to="/dashboard/patient" replace />;
};

const AppContent: React.FC = () => {
  const location = useLocation();
  const { isAuthenticated, currentUser } = useAuth();
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);

  const isAdminRoute = location.pathname.startsWith('/admin');
  const isVideoCallRoute = location.pathname.startsWith('/video-call/');
  const isWeatherExitRoute = location.pathname === '/weather-forecast';

  if (isWeatherExitRoute) {
    return <WeatherQuickExitPage />;
  }

  // Dedicated Admin Shell (isolated from public header/footer/chat)
  if (isAdminRoute) {
    return (
      <Routes>
        <Route path="/admin" element={<AdminLogin />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <RoleProtectedRoute allowedRoles={['admin']} redirectTo="/admin/login">
              <AdminLayout />
            </RoleProtectedRoute>
          }
        >
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="analytics" element={<AdminAnalytics />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="doctors" element={<AdminDoctors />} />
          <Route path="appointments" element={<AdminAppointments />} />
          <Route path="cms" element={<AdminCms />} />
          <Route path="media" element={<AdminMedia />} />
          <Route path="admins" element={<AdminAdmins />} />
          <Route path="activity-logs" element={<AdminLogs />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="gateways" element={<AdminGateways />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
      </Routes>
    );
  }

  const portalPaths = [
    '/dashboard',
    '/my-day',
    '/goals',
    '/visits',
    '/reports',
    '/progress',
    '/rewards',
    '/me',
    '/subscription',
    '/notifications',
    '/community',
    '/relapse-support',
  ];
  const isPortalRoute =
    isAuthenticated &&
    currentUser?.role !== 'admin' &&
    portalPaths.some((path) => location.pathname.startsWith(path));

  return (
    <div className="min-h-dvh bg-slate-50 dark:bg-[#0a0f1d] text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      <OfflineBanner onOpenEmergency={() => setIsEmergencyModalOpen(true)} />
      {!isVideoCallRoute && <Header />}

      <div className="flex-1 flex w-full">
        {isPortalRoute && !isVideoCallRoute && (
          <aside className="hidden lg:block w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
            <div className="sticky top-16 p-4">
              <Sidebar />
            </div>
          </aside>
        )}

        <main
          className={`flex-1 w-full min-w-0 ${
            isVideoCallRoute
              ? 'p-0'
              : isPortalRoute
              ? 'p-3.5 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-6xl'
              : 'p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto'
          }`}
        >
          <Routes>
            {/* Public Marketing & Informational */}
            <Route path="/" element={<HomePage />} />
            <Route path="/home" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/emergency" element={<EmergencyPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/privacy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/cookies" element={<CookiePolicyPage />} />
            <Route path="/weather-forecast" element={<WeatherQuickExitPage />} />

            {/* Auth */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<SignUpPage />} />
            <Route path="/signup" element={<SignUpPage />} />
            <Route path="/register/doctor" element={<DoctorRegisterPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Directory & Library */}
            <Route path="/doctors" element={<FindPsychiatristPage />} />
            <Route path="/doctors/:id" element={<DoctorProfilePage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/library/:id" element={<ArticleDetailPage />} />

            {/* Unified Role-Aware Dashboard Routes */}
            <Route path="/dashboard" element={<RoleDashboardRedirect />} />
            <Route
              path="/dashboard/patient"
              element={
                <RoleProtectedRoute allowedRoles={['patient']}>
                  <DashboardPage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/dashboard/doctor"
              element={
                <RoleProtectedRoute allowedRoles={['doctor']}>
                  <DoctorDashboardPage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/dashboard/appointments"
              element={
                <RoleProtectedRoute allowedRoles={['patient', 'doctor']}>
                  <AppointmentsPage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/dashboard/reports"
              element={
                <RoleProtectedRoute allowedRoles={['patient']}>
                  <MedicalReportsPage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/dashboard/profile"
              element={
                <RoleProtectedRoute allowedRoles={['patient']}>
                  <ProfilePage />
                </RoleProtectedRoute>
              }
            />

            {/* Booking & Consultation Workflows */}
            <Route
              path="/book/:doctorId"
              element={
                <RoleProtectedRoute allowedRoles={['patient']}>
                  <BookVisitPage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/waiting-room/:appointmentId"
              element={
                <RoleProtectedRoute allowedRoles={['patient', 'doctor']}>
                  <WaitingRoomPage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/video-call/:appointmentId"
              element={
                <RoleProtectedRoute allowedRoles={['patient', 'doctor']}>
                  <VideoCallPage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/post-visit/:appointmentId"
              element={
                <RoleProtectedRoute allowedRoles={['patient']}>
                  <PostVisitPage />
                </RoleProtectedRoute>
              }
            />

            {/* Patient Portal Convenience Aliases */}
            <Route
              path="/my-day"
              element={
                <RoleProtectedRoute allowedRoles={['patient']}>
                  <DashboardPage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/goals"
              element={
                <RoleProtectedRoute allowedRoles={['patient']}>
                  <DailyGoalsPage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/visits"
              element={
                <RoleProtectedRoute allowedRoles={['patient', 'doctor']}>
                  <AppointmentsPage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <RoleProtectedRoute allowedRoles={['patient']}>
                  <MedicalReportsPage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/progress"
              element={
                <RoleProtectedRoute allowedRoles={['patient']}>
                  <ProgressPage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/rewards"
              element={
                <RoleProtectedRoute allowedRoles={['patient']}>
                  <RewardsPage />
                </RoleProtectedRoute>
              }
            />
            <Route path="/chat" element={<ChatPage />} />
            <Route
              path="/community"
              element={
                <RoleProtectedRoute allowedRoles={['patient']}>
                  <CommunityPage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/subscription"
              element={
                <RoleProtectedRoute allowedRoles={['patient']}>
                  <SubscriptionPage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/payment-gateway"
              element={
                <RoleProtectedRoute allowedRoles={['patient']}>
                  <PaymentGatewayPage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <RoleProtectedRoute allowedRoles={['patient', 'doctor']}>
                  <NotificationsPage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/me"
              element={
                <RoleProtectedRoute allowedRoles={['patient']}>
                  <ProfilePage />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/relapse-support"
              element={
                <RoleProtectedRoute allowedRoles={['patient']}>
                  <RelapseSupportPage />
                </RoleProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
        </main>
      </div>

      {isPortalRoute && !isVideoCallRoute && <BottomNav />}
      {!isVideoCallRoute && (
        <div className={isPortalRoute ? 'pb-16 lg:pb-0' : ''}>
          <Footer />
        </div>
      )}

      {!isVideoCallRoute && (
        <>
          <QuickExitButton variant="floating" hasBottomNav={isPortalRoute} />
          <FloatingChatWidget
            hasBottomNav={isPortalRoute}
            onOpenEmergency={() => setIsEmergencyModalOpen(true)}
          />
        </>
      )}

      <GetHelpModal isOpen={isEmergencyModalOpen} onClose={() => setIsEmergencyModalOpen(false)} />
      <SessionTimeoutModal />
      <CookieBanner />
    </div>
  );
};

export default function App() {
  return (
    <Router>
      <LanguageProvider>
        <ThemeProvider>
          <AuthProvider>
            <CmsProvider>
              <NotificationProvider>
                <AppContent />
              </NotificationProvider>
            </CmsProvider>
          </AuthProvider>
        </ThemeProvider>
      </LanguageProvider>
    </Router>
  );
}
