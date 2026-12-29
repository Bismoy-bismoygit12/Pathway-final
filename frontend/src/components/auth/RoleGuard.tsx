'use client';

import React from 'react';
import { Navigate, useLocation } from '@/lib/router';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/types';
import { PageLoader } from '@/components/common/PageLoader';

export function homeForRole(role?: UserRole | null): string {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'doctor') return '/dashboard/doctor';
  return '/dashboard/patient';
}

/** Shows its children only to signed-in users with one of the allowed roles. */
export function RoleGuard({
  children,
  roles,
  redirectTo = '/login',
}: {
  children: React.ReactNode;
  roles: UserRole[];
  redirectTo?: string;
}) {
  const { currentUser, isAuthenticated, isLoadingAuth } = useAuth();
  const location = useLocation();

  if (isLoadingAuth) return <PageLoader label="Verifying session..." />;
  if (!isAuthenticated || !currentUser) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }
  if (!roles.includes(currentUser.role)) {
    return <Navigate to={homeForRole(currentUser.role)} replace />;
  }
  return <>{children}</>;
}

/** /dashboard sends each role to its own home. */
export function RoleDashboardRedirect() {
  const { currentUser, isAuthenticated, isLoadingAuth } = useAuth();
  if (isLoadingAuth) return <PageLoader label="Loading dashboard..." />;
  if (!isAuthenticated || !currentUser) return <Navigate to="/login" replace />;
  return <Navigate to={homeForRole(currentUser.role)} replace />;
}
