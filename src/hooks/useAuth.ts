import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '../api/client';
import { getStorageItem, setStorageItem, removeStorageItem } from '../utils/storage';

const EXPIRY_KEY = 'phr_token_expiry';

export interface AuthUser {
  id: string;
  email?: string;
  phone?: string;
  is_active: boolean;
}

export function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = () => {
    const token = getStorageItem('access_token');
    const expiryRaw = localStorage.getItem(EXPIRY_KEY);
    if (token && expiryRaw) {
      const expiryMs = Number(expiryRaw);
      if (Number.isFinite(expiryMs) && Date.now() > expiryMs) {
        removeStorageItem('access_token');
        removeStorageItem('refresh_token');
        removeStorageItem('active_profile_id');
        localStorage.removeItem(EXPIRY_KEY);
        setIsAuthenticated(false);
        setLoading(false);
        return;
      }
    }
    setIsAuthenticated(!!token);
    setLoading(false);
  };

  const login = (accessToken: string, refreshToken: string, rememberDays?: number) => {
    // Save to storage FIRST
    setStorageItem('access_token', accessToken);
    if (refreshToken) {
      setStorageItem('refresh_token', refreshToken);
    } else {
      removeStorageItem('refresh_token');
    }

    if (rememberDays) {
      const expiryMs = Date.now() + rememberDays * 24 * 60 * 60 * 1000;
      localStorage.setItem(EXPIRY_KEY, String(expiryMs));
    } else {
      localStorage.removeItem(EXPIRY_KEY);
    }

    setIsAuthenticated(true);
    checkAuth();
  };

  const signup = async (payload: Parameters<typeof authApi.signup>[0]) => {
    await authApi.signup(payload);
  };

  const logout = async () => {
    const refreshToken = getStorageItem('refresh_token') || undefined;
    try {
      await authApi.logout(refreshToken);
    } catch {
      // best-effort logout
    }

    removeStorageItem('access_token');
    removeStorageItem('refresh_token');
    removeStorageItem('active_profile_id');
    localStorage.removeItem(EXPIRY_KEY);
    setIsAuthenticated(false);
    setUser(null);
    queryClient.clear();
  };

  return {
    isAuthenticated,
    user,
    loading,
    login,
    logout,
    checkAuth,
    signup,
  };
}
