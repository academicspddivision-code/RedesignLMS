import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { SESSION_ENDED, fetchMe, getBootData, loginRequest, logoutRequest, setCsrfToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const boot = getBootData();
  const [user, setUser] = useState(() => boot.user || null);
  const [bladeUrls] = useState(() => boot.blade || {});
  const [initializing, setInitializing] = useState(true);
  const [sessionEnded, setSessionEnded] = useState(false);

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

  // Ask the server before signing out here: one stray 401 must not end a working session.
  const signedIn = Boolean(user);
  useEffect(() => {
    if (!signedIn) return undefined;
    let checking = false;
    const onEnded = async () => {
      if (checking) return;
      checking = true;
      try {
        const data = await fetchMe();
        if (data && !data.user) {
          setSessionEnded(true);
          setUser(null);
        }
      } catch {
        // Server not reachable: keep the page as it is.
      } finally {
        checking = false;
      }
    };
    window.addEventListener(SESSION_ENDED, onEnded);
    return () => window.removeEventListener(SESSION_ENDED, onEnded);
  }, [signedIn]);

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

    setSessionEnded(false);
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
      setSessionEnded(false);
      setUser(null);
    }
  }, []);

  const value = {
    user,
    role: user?.role || null,
    isAuthenticated: Boolean(user && user.verified && user.role),
    initializing,
    sessionEnded,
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
