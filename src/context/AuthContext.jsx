import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { checkDbHealth, fetchMeApi, loginApi, logoutApi } from '../services/apiService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [currentFe, setCurrentFe] = useState(null);
  const [initialBootstrap, setInitialBootstrap] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [dbStatus, setDbStatus] = useState({
    checked: false,
    configured: false,
    dbConnected: false,
    message: '',
  });

  const recheckConnection = useCallback(async () => {
    setAuthLoading(true);
    const health = await checkDbHealth();
    setDbStatus({
      checked: true,
      configured: Boolean(health.configured),
      dbConnected: Boolean(health.dbConnected),
      message: health.message || health.error || '',
    });

    if (health.dbConnected) {
      const me = await fetchMeApi();
      if (me.ok && me.user) {
        setCurrentUser(me.user);
        setCurrentFe(me.fe || null);
      } else {
        setCurrentUser(null);
        setCurrentFe(null);
      }
    } else {
      setCurrentUser(null);
      setCurrentFe(null);
    }
    setAuthLoading(false);
    return health;
  }, []);

  useEffect(() => {
    recheckConnection();
  }, [recheckConnection]);

  const login = useCallback(async (username, password, expectedRole) => {
    const res = await loginApi({ username, password, expectedRole });
    if (!res.ok) {
      return { ok: false, error: res.error || 'Login failed.' };
    }
    // Pass pre-fetched bootstrap payload straight into AppDataContext (zero extra roundtrip!)
    if (res.bootstrap) {
      setInitialBootstrap(res.bootstrap);
    }
    setCurrentUser(res.user);
    setCurrentFe(res.fe || null);
    return { ok: true, user: res.user, fe: res.fe };
  }, []);

  const consumeInitialBootstrap = useCallback(() => {
    setInitialBootstrap(null);
  }, []);

  const logout = useCallback(async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    // Fire cookie clear request cleanly while ensuring crisp transition (max ~600ms wait)
    try {
      await Promise.race([
        logoutApi(),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    } finally {
      setInitialBootstrap(null);
      setCurrentUser(null);
      setCurrentFe(null);
      setLoggingOut(false);
    }
  }, [loggingOut]);

  const syncCurrentUser = useCallback((updatedUser) => {
    if (updatedUser) setCurrentUser(updatedUser);
  }, []);

  const value = useMemo(
    () => ({
      currentUser,
      currentFe,
      initialBootstrap,
      consumeInitialBootstrap,
      authLoading,
      loggingOut,
      dbStatus,
      isAuthenticated: Boolean(currentUser),
      isAdmin: currentUser?.role === 'admin',
      isFe: currentUser?.role === 'fe',
      login,
      logout,
      syncCurrentUser,
      recheckConnection,
    }),
    [
      currentUser,
      currentFe,
      initialBootstrap,
      consumeInitialBootstrap,
      authLoading,
      loggingOut,
      dbStatus,
      login,
      logout,
      syncCurrentUser,
      recheckConnection,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
