import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchMe, getBootData, loginRequest, logoutRequest, setCsrfToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const boot = getBootData();
  const [user, setUser] = useState(() => boot.user || null);
  const [bladeUrls] = useState(() => boot.blade || {});
  const [initializing, setInitializing] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await fetchMe();
      setUser(data?.user || null);
      if (data?.csrf) {
        setCsrfToken(data.csrf);
      }
      return data?.user || null;
    } catch {
      return null;
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async ({ email, password, remember = false }) => {
    const data = await loginRequest({ email, password, remember });

    if (data?.csrf) {
      setCsrfToken(data.csrf);
    }

    // Non-SPA roles (Admin/Karyawan) or unverified accounts redirect to Blade.
    if (data?.redirect) {
      window.location.assign(data.redirect);
      return { redirected: true, data };
    }

    setUser(data?.user || null);
    return { redirected: false, user: data?.user || null, data };
  }, []);

  const logout = useCallback(async () => {
    try {
      const data = await logoutRequest();
      if (data?.csrf) {
        setCsrfToken(data.csrf);
      }
    } catch {
      // Clear client state even if session already expired (401/419).
    } finally {
      setUser(null);
    }
  }, []);

  const value = {
    user,
    role: user?.role || null,
    isAuthenticated: Boolean(user && user.verified && user.role),
    initializing,
    bladeUrls,
    login,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
