'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from '@/lib/router';
import { User } from '../types';
import {
  fetchCurrentUser,
  isPublicComputerSession,
  setPublicComputerSession,
  loginUser,
  loginAdminUser,
  registerPatientAccount,
} from '../services/auth';
import { endSession, getAuthToken, ACCOUNT_SUSPENDED_EVENT, TOKEN_KEY } from '../services/api';
import { lockVault, unlockVault } from '../services/patientVault';

interface AuthContextType {
  currentUser: User | null;
  user: User | null;
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  isPublicComputer: boolean;
  login: (
    identifier: string,
    password: string,
    isPublic?: boolean
  ) => Promise<{ success: boolean; error?: string; code?: string; user?: User }>;
  loginAdmin: (
    email: string,
    password: string
  ) => Promise<{ success: boolean; error?: string; code?: string; user?: User }>;
  logout: (redirectPath?: string) => void;
  register: (params: Parameters<typeof registerPatientAccount>[0]) => Promise<{
    success: boolean;
    error?: string;
    message?: string;
    requiresEmailVerification?: boolean;
  }>;
  setAuthenticatedUser: (user: User | null) => void;
  refreshUser: () => Promise<void>;
  updateCurrentUser: (updates: Partial<User>) => void;
  updateUser: (updates: Partial<User>) => void;
  sessionTimeoutWarning: boolean;
  extendSession: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUserState] = useState<User | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(() => Boolean(getAuthToken()));
  const [isPublic, setIsPublic] = useState<boolean>(isPublicComputerSession());
  const [sessionTimeoutWarning, setSessionTimeoutWarning] = useState<boolean>(false);
  const timeoutTimerRef = useRef<any>(null);
  const warningTimerRef = useRef<any>(null);

  const refreshUser = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setCurrentUserState(null);
      setIsLoadingAuth(false);
      return;
    }
    try {
      const user = await fetchCurrentUser();
      setCurrentUserState(user);
    } finally {
      setIsLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const updateCurrentUser = useCallback((updates: Partial<User>) => {
    setCurrentUserState((prev) => (prev ? { ...prev, ...updates } : prev));
  }, []);

  const logout = useCallback(
    (redirectPath: string = '/home') => {
      endSession();
      lockVault();
      setPublicComputerSession(false);
      setIsPublic(false);
      setCurrentUserState(null);
      setSessionTimeoutWarning(false);
      if (timeoutTimerRef.current) clearTimeout(timeoutTimerRef.current);
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
      navigate(redirectPath, { replace: true });
    },
    [navigate]
  );

  useEffect(() => {
    const onSuspended = () => logout('/login?suspended=1');
    window.addEventListener(ACCOUNT_SUSPENDED_EVENT, onSuspended);
    return () => window.removeEventListener(ACCOUNT_SUSPENDED_EVENT, onSuspended);
  }, [logout]);

  // Open the patient's private data while they are signed in, and close it when they are not.
  const vaultUserId = currentUser?.role === 'patient' ? currentUser.id : null;
  useEffect(() => {
    if (vaultUserId) unlockVault(vaultUserId);
    else lockVault();
  }, [vaultUserId]);

  // Signing out (or Quick Exit) in one tab signs out every open tab.
  useEffect(() => {
    if (!currentUser) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== null && e.key !== TOKEN_KEY) return;
      if (!getAuthToken()) logout();
      else refreshUser();
    };
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted && !getAuthToken()) logout();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [currentUser, logout, refreshUser]);

  const resetActivityTimers = useCallback(() => {
    if (timeoutTimerRef.current) clearTimeout(timeoutTimerRef.current);
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    if (!currentUser) return;

    const warningMs = isPublic ? 90 * 1000 : 28 * 60 * 1000;
    const logoutMs = isPublic ? 120 * 1000 : 30 * 60 * 1000;

    warningTimerRef.current = setTimeout(() => {
      setSessionTimeoutWarning(true);
    }, warningMs);

    timeoutTimerRef.current = setTimeout(() => {
      logout();
    }, logoutMs);
  }, [currentUser, isPublic, logout]);

  const extendSession = () => {
    setSessionTimeoutWarning(false);
    resetActivityTimers();
  };

  useEffect(() => {
    const onActivity = () => {
      if (!sessionTimeoutWarning) {
        resetActivityTimers();
      }
    };

    window.addEventListener('mousemove', onActivity);
    window.addEventListener('keydown', onActivity);
    window.addEventListener('click', onActivity);
    resetActivityTimers();

    return () => {
      window.removeEventListener('mousemove', onActivity);
      window.removeEventListener('keydown', onActivity);
      window.removeEventListener('click', onActivity);
      if (timeoutTimerRef.current) clearTimeout(timeoutTimerRef.current);
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    };
  }, [resetActivityTimers, sessionTimeoutWarning]);

  const login = async (identifier: string, password: string, isPublicComp: boolean = false) => {
    const res = await loginUser(identifier, password);
    if (res.success && res.user) {
      setCurrentUserState(res.user);
      setIsPublic(isPublicComp);
      setPublicComputerSession(isPublicComp);
      return { success: true, user: res.user };
    }
    return { success: false, error: res.error, code: res.code };
  };

  const loginAdmin = async (email: string, password: string) => {
    const res = await loginAdminUser(email, password);
    if (res.success && res.user) {
      setCurrentUserState(res.user);
      return { success: true, user: res.user };
    }
    return { success: false, error: res.error, code: res.code };
  };

  const register = async (params: Parameters<typeof registerPatientAccount>[0]) => {
    const res = await registerPatientAccount(params);
    if (res.success) {
      return {
        success: true,
        message: res.data?.message,
        requiresEmailVerification: Boolean(res.data?.requiresEmailVerification),
      };
    }
    return { success: false, error: res.error };
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        user: currentUser,
        isAuthenticated: !!currentUser,
        isLoadingAuth,
        isPublicComputer: isPublic,
        login,
        loginAdmin,
        logout,
        register,
        setAuthenticatedUser: setCurrentUserState,
        refreshUser,
        updateCurrentUser,
        updateUser: updateCurrentUser,
        sessionTimeoutWarning,
        extendSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
