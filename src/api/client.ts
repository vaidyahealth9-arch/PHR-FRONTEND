import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { getStorageItem, setStorageItem, removeStorageItem } from '../utils/storage';

const INTERNAL_HOSTNAMES = new Set(['phr-backend', 'phr-frontend', 'host.docker.internal']);

const resolveApiBaseUrl = () => {
  const configured = (import.meta.env.VITE_API_URL || '').trim();

  if (!configured) {
    return '';
  }

  try {
    const parsed = new URL(configured, window.location.origin);
    if (INTERNAL_HOSTNAMES.has(parsed.hostname)) {
      return '';
    }
  } catch {
    // Fall through and use the configured value as-is.
  }

  return configured.replace(/\/$/, '');
};

const API_BASE_URL = resolveApiBaseUrl();
const REFRESH_ENDPOINT = '/api/v1/auth/refresh';

let lastAuthFailureRedirectAt = 0;

const redirectToLoginWithoutReload = () => {
  const path = window.location.pathname;
  if (path === '/login' || path === '/signup' || path.startsWith('/checkin')) {
    return;
  }

  const now = Date.now();
  if (now - lastAuthFailureRedirectAt < 1500) {
    return;
  }

  lastAuthFailureRedirectAt = now;
  window.history.pushState({}, '', '/login');
  window.dispatchEvent(new PopStateEvent('popstate'));
};

let onAuthFailureRedirect: () => void = () => {
  redirectToLoginWithoutReload();
};

export const __setAuthFailureRedirectForTests = (handler: () => void) => {
  onAuthFailureRedirect = handler;
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getStorageItem('access_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

let isRefreshing = false;
let refreshSubscribers: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

const notifyRefreshSubscribers = (token: string | null, err?: unknown) => {
  refreshSubscribers.forEach(({ resolve, reject }) => {
    if (token) {
      resolve(token);
    } else {
      reject(err);
    }
  });
  refreshSubscribers = [];
};

// Response interceptor for token refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const isRefreshRequest = originalRequest?.url?.includes(REFRESH_ENDPOINT);

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isRefreshRequest) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshSubscribers.push({
            resolve: (newToken: string) => {
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
              }
              resolve(apiClient(originalRequest));
            },
            reject,
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = getStorageItem('refresh_token');
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        const response = await axios.post(
          `${API_BASE_URL}/api/v1/auth/refresh`,
          { refresh_token: refreshToken },
          { timeout: 15000 }
        );

        const { access_token, refresh_token: newRefreshToken } = response.data;

        setStorageItem('access_token', access_token);
        if (newRefreshToken) {
          setStorageItem('refresh_token', newRefreshToken);
        }

        notifyRefreshSubscribers(access_token);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${access_token}`;
        }

        return apiClient(originalRequest);
      } catch (refreshError) {
        notifyRefreshSubscribers(null, refreshError);
        removeStorageItem('access_token');
        removeStorageItem('refresh_token');
        removeStorageItem('active_profile_id');
        onAuthFailureRedirect();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// API functions
export const authApi = {
  signup: (data: {
    first_name: string;
    middle_name?: string;
    last_name: string;
    contact_phone: string;
    contact_email?: string;
    password?: string;
    gender?: string;
    date_of_birth?: string;
    address_line1?: string;
    address_line2?: string;
    city?: string;
    state?: string;
    postal_code?: string;
    country?: string;
  }) =>
    apiClient.post('/api/v1/auth/signup', {
      ...data,
    }),
  // Password Authentication Flow
  passwordLogin: (identifier: string, password: string) =>
    apiClient.post('/api/v1/auth/login-password', { identifier, password }),

  setPassword: (password: string, firebaseIdToken?: string) =>
    apiClient.post('/api/v1/auth/set-password', {
      password,
      ...(firebaseIdToken ? { firebase_id_token: firebaseIdToken } : {}),
    }),


  // OTP Authentication Flow
  sendOtp: (phoneNumber: string) =>
    apiClient.post('/api/v1/auth/send-otp', { phone_number: phoneNumber }),
  
  verifyFirebaseToken: (idToken: string) =>
    apiClient.post('/api/v1/auth/verify-firebase-token', { id_token: idToken }),


  verifyOtp: (phoneNumber: string, otp: string) =>
    apiClient.post('/api/v1/auth/verify-otp', { phone_number: phoneNumber, otp }),

  refresh: (refreshToken: string) =>
    apiClient.post('/api/v1/auth/refresh', { refresh_token: refreshToken }),

  logout: (refreshToken?: string) =>
    apiClient.post('/api/v1/auth/logout', { refresh_token: refreshToken }),
  
  // Get current user profile
  me: () => apiClient.get('/api/v1/auth/me'),

  // Update current user profile
  updateMe: (data: {
    first_name?: string | null;
    last_name?: string | null;
    middle_name?: string | null;
    gender?: string | null;
    date_of_birth?: string | null;
    contact_email?: string | null;
    address_line1?: string | null;
    address_line2?: string | null;
    city?: string | null;
    state?: string | null;
    postal_code?: string | null;
    country?: string | null;
    blood_group?: string | null;
  }) => apiClient.put('/api/v1/auth/me', data),

  generateAccessCode: () => apiClient.post('/api/v1/auth/users/access-code/generate'),
};

export const profilesApi = {
  list: () => apiClient.get('/api/v1/profiles'),
  
  get: (id: string) => apiClient.get(`/api/v1/profiles/${id}`),
  
  create: (data: any) => apiClient.post('/api/v1/profiles', data),
  
  update: (id: string, data: any) => apiClient.put(`/api/v1/profiles/${id}`, data),
  
  delete: (id: string) => apiClient.delete(`/api/v1/profiles/${id}`),
};

export const recordsApi = {
  
  // Shared query params for records listing
  
  // List medical records with optional filters
  list: (params?: {
    search?: string;
    status?: string;
    record_type?: string;
    source?: string;
    from_date?: string;
    to_date?: string;
    page?: number;
    page_size?: number;
    sort_by?: 'date' | 'display_id' | 'status' | 'source' | 'type';
    sort_order?: 'asc' | 'desc';
  }) =>
    apiClient.get('/api/v1/records', { params }),

  // List medical records with optional filters
  upload: (formData: FormData) =>
    apiClient.post('/api/v1/records/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  
  listByProfile: (
    profileId: string,
    params?: {
      search?: string;
      status?: string;
      record_type?: string;
      source?: string;
      from_date?: string;
      to_date?: string;
      page?: number;
      page_size?: number;
      sort_by?: 'date' | 'display_id' | 'status' | 'source' | 'type';
      sort_order?: 'asc' | 'desc';
    }
  ) =>
    apiClient.get(`/api/v1/records/profile/${profileId}`, {
      params,
    }),
  
  get: (id: string) => apiClient.get(`/api/v1/records/${id}`),
  
  getDetails: (id: number) => apiClient.get(`/api/v1/records/${id}`),
  
  download: (id: number) => apiClient.get(`/api/v1/records/${id}/download`, { responseType: 'blob' }),
  
  update: (id: string, data: any) => apiClient.put(`/api/v1/records/${id}`, data),
  
  delete: (id: string) => apiClient.delete(`/api/v1/records/${id}`),
};

export interface ExtractedAnalytePayload {
  analyte_name: string;
  value: string;
  numeric_value?: number | null;
  unit?: string | null;
  reference_range?: string | null;
  status?: string;
}

export const ocrApi = {
  extract: (recordId: string, asyncMode = false) =>
    apiClient.post(`/api/v1/ocr/extract/${recordId}`, undefined, {
      params: asyncMode ? { async_mode: true } : undefined,
    }),
  
  get: (recordId: string) => apiClient.get(`/api/v1/ocr/${recordId}`),

  confirm: (
    recordId: string,
    payload: {
      title?: string;
      record_type?: string;
      issued_date?: string;
      source_facility?: string;
      source_doctor?: string;
      confirmed_tags: string[];
      analytes?: ExtractedAnalytePayload[];
    }
  ) => apiClient.post(`/api/v1/ocr/${recordId}/confirm`, payload),
};
 
 export const limsApi = {
  getLinkedReports: (profileId?: string) =>
    apiClient.get('/api/v1/linked/lims/reports', { params: profileId ? { profile_id: profileId } : undefined }),
  downloadLinkedReportPdf: (reportId: number, reportType: string = 'regular', withHeader: boolean = true, profileId?: string) =>
    apiClient.get(`/api/v1/linked/lims/reports/${reportId}/pdf`, {
      params: { report_type: reportType, with_header: withHeader, ...(profileId ? { profile_id: profileId } : {}) },
      responseType: 'blob',
    }),
  getLinkedBills: (profileId?: string) => apiClient.get('/api/v1/linked/lims/bills', { params: profileId ? { profile_id: profileId } : undefined }),
  getAnalyteHistory: (profileId?: string) => apiClient.get('/api/v1/linked/lims/analyte-history', { params: profileId ? { profile_id: profileId } : undefined }),
};

export const abhaApi = {
  getProfile: (profileId: string | number) =>
    apiClient.get(`/api/v1/abha/profile/${profileId}`),
  link: (payload: { profile_id: number; abha_address: string; abha_number?: string }) =>
    apiClient.post('/api/v1/abha/link', payload),
  unlink: (profileId: string | number) =>
    apiClient.delete(`/api/v1/abha/link/${profileId}`),
  listConsents: (profileId: string | number) =>
    apiClient.get(`/api/v1/abha/consents/${profileId}`),
  createConsent: (payload: {
    profile_id: number;
    hiu_name: string;
    purpose?: string;
    hi_types?: string[];
    date_from: string;
    date_to: string;
    duration_hours?: number;
  }) => apiClient.post('/api/v1/abha/consents', payload),
  revokeConsent: (consentId: number) =>
    apiClient.post(`/api/v1/abha/consents/${consentId}/revoke`),
};

export const checkinApi = {
  getLabInfo: (orgId: number) =>
    apiClient.get('/api/v1/checkin/lab-info', { params: { org_id: orgId } }),
  checkPhoneStatus: (phoneNumber: string) =>
    apiClient.get('/api/v1/checkin/phone-status', { params: { phone_number: phoneNumber } }),
  submit: (payload: {
    organization_id: number;
    profile_id?: number;
    first_name?: string;
    last_name?: string;
    gender?: string;
    age_years?: number;
    date_of_birth?: string;
    relationship?: string;
  }) => apiClient.post('/api/v1/checkin/submit', payload),
};

export default apiClient;
