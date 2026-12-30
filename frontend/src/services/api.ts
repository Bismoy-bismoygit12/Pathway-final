// Central API client with JWT token handling, FormData support, and timeout handling

const DEFAULT_PROD_API_URL = 'https://pathwaybackend.wearm3s.com/api';

function resolveApiBaseUrl(): string {
  // Runtime override from /config.js (lets a static host like cPanel change the API URL without a rebuild).
  const runtime = typeof window !== 'undefined'
    ? (window as unknown as { __PATHWAY_CONFIG__?: { API_BASE_URL?: string } }).__PATHWAY_CONFIG__?.API_BASE_URL
    : undefined;
  if (runtime && runtime.trim()) return runtime.trim().replace(/\/+$/, '');
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (configured) return configured.replace(/\/+$/, '');
  if (typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)) {
    return 'http://localhost:5000/api';
  }
  return process.env.NODE_ENV === 'production' ? DEFAULT_PROD_API_URL : 'http://localhost:5000/api';
}

const API_BASE_URL = resolveApiBaseUrl();
export const TOKEN_KEY = 'pathway_jwt_token';
export const ACCOUNT_SUSPENDED_EVENT = 'pathway:account-suspended';

export function getApiBaseUrl(): string {
  return API_BASE_URL;
}

export function getBackendOrigin(): string {
  return API_BASE_URL.replace(/\/api$/, '');
}

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  if (url.startsWith('/uploads/')) {
    return `${getBackendOrigin()}${url}`;
  }
  return url;
}

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

/** Signs out: forgets the token here and tells the server to stop accepting it. */
export function endSession() {
  const token = getAuthToken();
  setAuthToken(null);
  // sendBeacon still delivers while the page is closing, so Quick Exit does not have to wait for it.
  if (token) navigator.sendBeacon(`${API_BASE_URL}/auth/logout`, token);
}

interface RequestOptions extends RequestInit {
  timeoutMs?: number;
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<{
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
  status?: number;
  /** Per-field messages from backend Zod validation (400 responses). */
  fieldErrors?: Record<string, string>;
  /** The JSON body of a failed response, for the few callers that need more than the message. */
  errorData?: any;
}> {
  const { timeoutMs = 15000, headers = {}, body, ...customConfig } = options;

  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);

  const token = getAuthToken();
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const requestHeaders: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(headers as Record<string, string>),
  };

  if (token) {
    requestHeaders['Authorization'] = `Bearer ${token}`;
  }

  const url = endpoint.startsWith('http')
    ? endpoint
    : `${API_BASE_URL}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

  try {
    const response = await fetch(url, {
      ...customConfig,
      body,
      headers: requestHeaders,
      signal: controller.signal,
    });

    clearTimeout(id);

    const isJson = response.headers.get('content-type')?.includes('application/json');
    const data = isJson ? await response.json() : null;

    if (!response.ok) {
      const isLoginCall = endpoint.includes('/auth/login') || endpoint.includes('/auth/admin/login');
      if (response.status === 401 && !isLoginCall) {
        setAuthToken(null);
      }
      if (data?.code === 'ACCOUNT_SUSPENDED' && !isLoginCall) {
        // An admin suspended this account while it was signed in: end the session.
        setAuthToken(null);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent(ACCOUNT_SUSPENDED_EVENT));
        }
      }
      return {
        success: false,
        error: data?.message || `Request failed with status ${response.status}`,
        code: data?.code,
        status: response.status,
        fieldErrors: data?.errors && typeof data.errors === 'object' ? data.errors : undefined,
        errorData: data ?? undefined,
      };
    }

    return {
      success: true,
      data,
      status: response.status,
    };
  } catch (err: any) {
    clearTimeout(id);
    const rawMsg = err?.message || '';
    const friendlyError =
      err?.name === 'AbortError'
        ? 'Request timed out while waiting for the Pathway server.'
        : rawMsg === 'Failed to fetch' || rawMsg.toLowerCase().includes('network')
        ? `Cannot connect to Pathway API (${API_BASE_URL}). Please make sure the backend server is running and CORS allows this origin.`
        : rawMsg || 'Network error';
    return {
      success: false,
      error: friendlyError,
      status: 0,
    };
  }
}

export const api = {
  get: <T = any>(endpoint: string, options?: RequestOptions) =>
    apiRequest<T>(endpoint, { method: 'GET', ...options }),
  post: <T = any>(endpoint: string, body?: any, options?: RequestOptions) =>
    apiRequest<T>(endpoint, {
      method: 'POST',
      body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
      ...options,
    }),
  put: <T = any>(endpoint: string, body?: any, options?: RequestOptions) =>
    apiRequest<T>(endpoint, {
      method: 'PUT',
      body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
      ...options,
    }),
  patch: <T = any>(endpoint: string, body?: any, options?: RequestOptions) =>
    apiRequest<T>(endpoint, {
      method: 'PATCH',
      body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
      ...options,
    }),
  delete: <T = any>(endpoint: string, options?: RequestOptions) =>
    apiRequest<T>(endpoint, { method: 'DELETE', ...options }),
};
