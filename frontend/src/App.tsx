import React, { Suspense, lazy, useState } from 'react';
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
import { VaultGate } from './components/common/VaultGate';
import { GetHelpModal } from './components/common/GetHelpModal';
import { CookieBanner } from './components/common/CookieBanner';
import { OfflineBanner } from './components/common/OfflineBanner';
import { SessionTimeoutModal } from './components/common/SessionTimeoutModal';
import { FloatingChatWidget } from './components/chat/FloatingChatWidget';
import { ResponsiveTables } from './components/common/ResponsiveTables';
import { ScrollReveal } from './components/common/ScrollReveal';
import { ScrollToTop } from './components/common/ScrollToTop';
import { AdminLayout } from './components/admin/AdminLayout';

// Public Pages
import { Home as HomePage } from './pages/Home';
const AboutPage = lazy(() => import('./pages/About').then((m) => ({ default: m.About })));
const ServicesPage = lazy(() => import('./pages/Services').then((m) => ({ default: m.Services })));
const EmergencyPage = lazy(() => import('./pages/Emergency').then((m) => ({ default: m.Emergency })));
const PricingPage = lazy(() => import('./pages/Pricing').then((m) => ({ default: m.Pricing })));
const HowItWorksPage = lazy(() => import('./pages/HowItWorks').then((m) => ({ default: m.HowItWorks })));
const FaqPage = lazy(() => import('./pages/Faq').then((m) => ({ default: m.Faq })));
const ContactPage = lazy(() => import('./pages/Contact').then((m) => ({ default: m.Contact })));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicy').then((m) => ({ default: m.PrivacyPolicy })));
const TermsPage = lazy(() => import('./pages/Terms').then((m) => ({ default: m.Terms })));
const CookiePolicyPage = lazy(() => import('./pages/CookiePolicy').then((m) => ({ default: m.CookiePolicy })));
const WeatherQuickExitPage = lazy(() => import('./pages/WeatherQuickExitPage').then((m) => ({ default: m.WeatherQuickExitPage })));
const FindPsychiatristPage = lazy(() => import('./pages/FindPsychiatrist').then((m) => ({ default: m.FindPsychiatrist })));
const DoctorProfilePage = lazy(() => import('./pages/DoctorProfile').then((m) => ({ default: m.DoctorProfile })));
const LibraryPage = lazy(() => import('./pages/Library').then((m) => ({ default: m.Library })));
const ArticleDetailPage = lazy(() => import('./pages/ArticleDetail').then((m) => ({ default: m.ArticleDetail })));

// Auth Pages
const LoginPage = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })));
const SignUpPage = lazy(() => import('./pages/SignUp').then((m) => ({ default: m.SignUp })));
const DoctorRegisterPage = lazy(() => import('./pages/DoctorRegister').then((m) => ({ default: m.DoctorRegister })));
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmail').then((m) => ({ default: m.VerifyEmail })));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPassword').then((m) => ({ default: m.ForgotPassword })));
const ResetPasswordPage = lazy(() => import('./pages/ResetPassword').then((m) => ({ default: m.ResetPassword })));

// Patient & Doctor Portal Pages
const DashboardPage = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })));
const DoctorDashboardPage = lazy(() => import('./pages/DoctorDashboard').then((m) => ({ default: m.DoctorDashboard })));
const DailyGoalsPage = lazy(() => import('./pages/DailyGoals').then((m) => ({ default: m.DailyGoals })));
const RecoveryProgramPage = lazy(() => import('./pages/RecoveryProgram').then((m) => ({ default: m.RecoveryProgram })));
const AppointmentsPage = lazy(() => import('./pages/Appointments').then((m) => ({ default: m.Appointments })));
const BookVisitPage = lazy(() => import('./pages/BookVisit').then((m) => ({ default: m.BookVisit })));
const WaitingRoomPage = lazy(() => import('./pages/WaitingRoom').then((m) => ({ default: m.WaitingRoom })));
const VideoCallPage = lazy(() => import('./pages/VideoCall').then((m) => ({ default: m.VideoCall })));
const PostVisitPage = lazy(() => import('./pages/PostVisit').then((m) => ({ default: m.PostVisit })));
const MedicalReportsPage = lazy(() => import('./pages/MedicalReports').then((m) => ({ default: m.MedicalReports })));
const ProgressPage = lazy(() => import('./pages/Progress').then((m) => ({ default: m.Progress })));
const RewardsPage = lazy(() => import('./pages/Rewards').then((m) => ({ default: m.Rewards })));
const ChatPage = lazy(() => import('./pages/Chat').then((m) => ({ default: m.Chat })));
const ProfilePage = lazy(() => import('./pages/Profile').then((m) => ({ default: m.Profile })));
const RelapseSupportPage = lazy(() => import('./pages/RelapseSupport').then((m) => ({ default: m.RelapseSupport })));
const SubscriptionPage = lazy(() => import('./pages/Subscription').then((m) => ({ default: m.SubscriptionPage })));
const PaymentGatewayPage = lazy(() => import('./pages/PaymentGateway').then((m) => ({ default: m.PaymentGatewayPage })));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));
const CommunityPage = lazy(() => import('./pages/Community').then((m) => ({ default: m.CommunityPage })));

// Admin Pages
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin').then((m) => ({ default: m.AdminLogin })));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const AdminAnalytics = lazy(() => import('./pages/admin/AdminAnalytics').then((m) => ({ default: m.AdminAnalytics })));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers').then((m) => ({ default: m.AdminUsers })));
const AdminDoctors = lazy(() => import('./pages/admin/AdminDoctors').then((m) => ({ default: m.AdminDoctors })));
const AdminAppointments = lazy(() => import('./pages/admin/AdminAppointments').then((m) => ({ default: m.AdminAppointments })));
const AdminCms = lazy(() => import('./pages/admin/AdminCms').then((m) => ({ default: m.AdminCms })));
const AdminMedia = lazy(() => import('./pages/admin/AdminMedia').then((m) => ({ default: m.AdminMedia })));
const AdminAdmins = lazy(() => import('./pages/admin/AdminAdmins').then((m) => ({ default: m.AdminAdmins })));
const AdminLogs = lazy(() => import('./pages/admin/AdminLogs').then((m) => ({ default: m.AdminLogs })));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings').then((m) => ({ default: m.AdminSettings })));
const AdminPayments = lazy(() => import('./pages/admin/AdminPayments').then((m) => ({ default: m.AdminPayments })));
const AdminMessages = lazy(() => import('./pages/admin/AdminMessages').then((m) => ({ default: m.AdminMessages })));
const AdminGateways = lazy(() => import('./pages/admin/AdminGateways').then((m) => ({ default: m.AdminGateways })));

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
      <Suspense fallback={<div className="min-h-[50vh] flex items-center justify-center text-xs text-slate-500">Loading...</div>}>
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
          <Route path="messages" element={<AdminMessages />} />
          <Route path="gateways" element={<AdminGateways />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
      </Routes>
      </Suspense>
    );
  }

  const portalPaths = [
    '/dashboard',
    '/my-day',
    '/goals',
    '/program',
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
    <div className="min-h-dvh bg-slate-50 dark:bg-black text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      <OfflineBanner onOpenEmergency={() => setIsEmergencyModalOpen(true)} />
      {!isVideoCallRoute && <Header />}

      <div className="flex-1 flex w-full">
        {isPortalRoute && !isVideoCallRoute && (
          <aside className="hidden lg:block w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 self-stretch">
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
          <Suspense fallback={<div className="min-h-[50vh] flex items-center justify-center text-xs text-slate-500">Loading...</div>}>
          <div key={location.pathname} className="page-enter">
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
                  <VaultGate><PostVisitPage /></VaultGate>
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
                  <VaultGate><DailyGoalsPage /></VaultGate>
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/program"
              element={
                <RoleProtectedRoute allowedRoles={['patient']}>
                  <VaultGate><RecoveryProgramPage /></VaultGate>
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
          {location.pathname !== '/chat' && (
            <FloatingChatWidget
              hasBottomNav={isPortalRoute}
              onOpenEmergency={() => setIsEmergencyModalOpen(true)}
            />
          )}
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
      <ScrollToTop />
      <LanguageProvider>
        <ThemeProvider>
          <AuthProvider>
            <CmsProvider>
              <NotificationProvider>
                <ResponsiveTables />
                <AppContent />
              </NotificationProvider>
            </CmsProvider>
          </AuthProvider>
        </ThemeProvider>
      </LanguageProvider>
    </Router>
  );
}
