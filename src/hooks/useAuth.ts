import { useState, useEffect } from 'react';
import { authApi } from '../api/client';
import { getStorageItem, setStorageItem, removeStorageItem } from '../utils/storage';

const TOKEN_KEY = 'access_token';
const REFRESH_KEY = 'refresh_token';
const EXPIRY_KEY = 'phr_token_expiry';

/** Read a token from localStorage or sessionStorage (localStorage takes priority). */
function readToken(key: string): string | null {
  return localStorage.getItem(key) ?? sessionStorage.getItem(key);
}

/** Clear all auth tokens from both storages. */
function clearTokens() {
  [localStorage, sessionStorage].forEach((store) => {
    store.removeItem(TOKEN_KEY);
    store.removeItem(REFRESH_KEY);
    store.removeItem(EXPIRY_KEY);
  });
}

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

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = () => {
    const token = getStorageItem('access_token');
    setIsAuthenticated(!!token);
    setLoading(false);
  };

  const login = (accessToken: string, refreshToken: string, rememberDays?: number) => {
    console.log('useAuth.login called with tokens');
    console.log('Access token:', accessToken?.substring(0, 20) + '...');
    
    // Save to localStorage FIRST
    setStorageItem('access_token', accessToken);
    if (refreshToken) {
      setStorageItem('refresh_token', refreshToken);
    } else {
      removeStorageItem('refresh_token');
    }

    if (rememberDays) {
      const expiryMs = Date.now() + rememberDays * 24 * 60 * 60 * 1000;
      localStorage.setItem(EXPIRY_KEY, String(expiryMs));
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
    setIsAuthenticated(false);
    setUser(null);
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
