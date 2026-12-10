import { User } from '../types';
import { api, setAuthToken, getAuthToken } from './api';

const PUBLIC_COMPUTER_KEY = 'pathway_is_public_computer';

export function isPublicComputerSession(): boolean {
  return localStorage.getItem(PUBLIC_COMPUTER_KEY) === 'true';
}

export function setPublicComputerSession(isPublic: boolean) {
  if (isPublic) {
    localStorage.setItem(PUBLIC_COMPUTER_KEY, 'true');
  } else {
    localStorage.removeItem(PUBLIC_COMPUTER_KEY);
  }
}

export function mapBackendUserToFrontend(backendUser: any): User {
  return {
    id: `user-${backendUser.id}`,
    numericId: Number(backendUser.id),
    nickname: backendUser.full_name?.split(' ')[0] || 'Member',
    name: backendUser.full_name,
    fullName: backendUser.full_name,
    email: backendUser.email,
    phone: backendUser.phone || undefined,
    city: backendUser.city || undefined,
    role: backendUser.role || 'patient',
    adminSubrole: backendUser.admin_subrole || null,
    approvalStatus: backendUser.approval_status || null,
    doctorProfileId: backendUser.doctor_profile_id || null,
    emailVerified: Boolean(backendUser.email_verified),
    phoneVerified: Boolean(backendUser.phone),
    language: 'en',
    timezone: 'Asia/Dhaka (GMT+6)',
    avatar: 'avatar-sprout',
    customAvatarUrl: backendUser.profile_image || undefined,
    status: backendUser.account_status === 'paused' ? 'paused' : backendUser.account_status === 'locked' ? 'locked' : 'active',
    plan: backendUser.plan === 'premium' ? 'premium' : 'free',
    planRenewalDate: backendUser.plan_expires_at || undefined,
    consents: {
      terms: true,
      aiHelp: true,
      chatbotMemory: true,
      shareWithDoctors: true,
    },
    preferences: {
      helpWith: [],
      goals: [],
      triggers: [],
      favouriteActivities: [],
      preferredTimeOfDay: 'evening',
    },
    healthBasics: {
      allergies: '',
      currentMedicines: '',
      pastCareNotes: '',
    },
    trustedContacts: [],
    doctorAccessList: [],
    accessLogs: [],
    sessions: [],
    streakDays: 0,
    points: 0,
    createdAt: backendUser.created_at
      ? new Date(backendUser.created_at).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0],
  };
}

export async function fetchCurrentUser(): Promise<User | null> {
  if (!getAuthToken()) return null;
  const res = await api.get('/auth/me');
  if (res.success && res.data?.user) {
    return mapBackendUserToFrontend(res.data.user);
  }
  return null;
}

export async function registerPatientAccount(params: {
  full_name: string;
  email: string;
  phone?: string;
  city?: string;
  password: string;
  password_confirm: string;
}) {
  return api.post('/auth/register/patient', params);
}

export async function registerDoctorAccount(formData: FormData) {
  return api.post('/auth/register/doctor', formData, { timeoutMs: 30000 });
}

export async function fetchEmailVerificationConfig(): Promise<boolean> {
  const res = await api.get<{ emailVerificationRequired?: boolean }>('/auth/verification-config');
  if (res.success && typeof res.data?.emailVerificationRequired === 'boolean') {
    return res.data.emailVerificationRequired;
  }
  return true;
}

export async function verifyEmailToken(token: string) {
  const res = await api.post('/auth/verify-email', { token });
  if (res.success && res.data?.token && res.data?.user) {
    setAuthToken(res.data.token);
    return {
      success: true,
      message: res.data.message,
      user: mapBackendUserToFrontend(res.data.user),
    };
  }
  return {
    success: false,
    error: res.error || 'Email verification failed.',
    code: res.code,
  };
}

export async function verifyEmailCode(email: string, code: string) {
  const res = await api.post('/auth/verify-email-code', { email: email.trim().toLowerCase(), code });
  if (res.success && res.data?.token && res.data?.user) {
    setAuthToken(res.data.token);
    return {
      success: true,
      message: res.data.message as string | undefined,
      user: mapBackendUserToFrontend(res.data.user),
    };
  }
  return {
    success: false,
    error: res.error || 'Verification failed.',
    code: res.code,
  };
}

export async function resendVerificationEmail(email: string) {
  return api.post('/auth/resend-verification', { email });
}

export async function verifyAdminCode(email: string, password: string, code: string): Promise<{
  success: boolean;
  error?: string;
  code?: string;
  user?: User;
}> {
  const res = await api.post('/auth/admin/verify-code', {
    email: email.trim().toLowerCase(),
    password,
    code,
  });
  if (res.success && res.data?.token && res.data?.user) {
    setAuthToken(res.data.token);
    return { success: true, user: mapBackendUserToFrontend(res.data.user) };
  }
  return { success: false, error: res.error || 'Verification failed.', code: res.code };
}

export async function loginUser(email: string, password: string): Promise<{
  success: boolean;
  error?: string;
  code?: string;
  user?: User;
}> {
  const res = await api.post('/auth/login', {
    email: email.trim().toLowerCase(),
    password,
  });

  if (res.success && res.data?.token && res.data?.user) {
    setAuthToken(res.data.token);
    return {
      success: true,
      user: mapBackendUserToFrontend(res.data.user),
    };
  }

  return {
    success: false,
    error: res.error || 'Invalid email or password.',
    code: res.code,
  };
}

export async function loginAdminUser(email: string, password: string): Promise<{
  success: boolean;
  error?: string;
  code?: string;
  user?: User;
}> {
  const res = await api.post('/auth/admin/login', {
    email: email.trim().toLowerCase(),
    password,
  });

  if (res.success && res.data?.token && res.data?.user) {
    setAuthToken(res.data.token);
    return {
      success: true,
      user: mapBackendUserToFrontend(res.data.user),
    };
  }

  return {
    success: false,
    error: res.error || 'Invalid administrator credentials.',
    code: res.code,
  };
}

export async function requestPasswordReset(email: string) {
  return api.post('/auth/forgot-password', { email });
}

export async function resetPasswordWithToken(params: {
  token: string;
  password: string;
  password_confirm: string;
}) {
  return api.post('/auth/reset-password', params);
}
