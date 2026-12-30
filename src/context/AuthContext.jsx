import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  readStorage,
  removeStorage,
  STORAGE_KEYS,
  writeStorage,
} from '../services/localStorageService';
import { generateUid, normalizeText } from '../utils/formatters';
import { useAppData } from './AppDataContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { users, fes, logAudit } = useAppData();

  const [session, setSession] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.sessions, null);
    if (!saved || !saved.userId) return null;
    return saved;
  });

  // Always resolve fresh user record from sgms_users so profile edits & deactivation take effect immediately
  const currentUser = useMemo(() => {
    if (!session?.userId) return null;
    const found = users.find((u) => u.id === session.userId);
    if (!found || found.status !== 'Active') return null;
    return found;
  }, [session, users]);

  const currentFe = useMemo(() => {
    if (!currentUser || currentUser.role !== 'fe' || !currentUser.feId) return null;
    return fes.find((f) => f.id === currentUser.feId) || null;
  }, [currentUser, fes]);

  const login = useCallback(
    (username, password, expectedRole) => {
      const normUser = normalizeText(username);
      const user = users.find((u) => normalizeText(u.username) === normUser);
      if (!user) {
        return { ok: false, error: 'Invalid username or password.' };
      }
      if (expectedRole && user.role !== expectedRole) {
        return {
          ok: false,
          error:
            expectedRole === 'admin'
              ? 'This account does not have Administrator access. Please use FE Login.'
              : 'This is an Administrator account. Please switch to the Admin Login tab.',
        };
      }
      if (user.password !== password) {
        return { ok: false, error: 'Invalid username or password.' };
      }
      if (user.status !== 'Active') {
        return {
          ok: false,
          error: 'Your account has been deactivated. Please contact your Administrator.',
        };
      }

      const nextSession = {
        token: generateUid('SES'),
        userId: user.id,
        username: user.username,
        role: user.role,
        fullName: user.fullName,
        feId: user.feId || null,
        loginAt: new Date().toISOString(),
      };
      setSession(nextSession);
      writeStorage(STORAGE_KEYS.sessions, nextSession);

      logAudit({
        actor: user,
        action: 'USER_LOGIN',
        targetType: 'AUTH',
        targetId: user.id,
        targetLabel: user.username,
        details: `${user.role.toUpperCase()} logged in as ${user.fullName}`,
      });

      return { ok: true, user, session: nextSession };
    },
    [users, logAudit]
  );

  const logout = useCallback(() => {
    if (currentUser) {
      logAudit({
        actor: currentUser,
        action: 'USER_LOGOUT',
        targetType: 'AUTH',
        targetId: currentUser.id,
        targetLabel: currentUser.username,
        details: `${currentUser.fullName} logged out`,
      });
    }
    setSession(null);
    removeStorage(STORAGE_KEYS.sessions);
  }, [currentUser, logAudit]);

  const value = useMemo(
    () => ({
      session,
      currentUser,
      currentFe,
      isAuthenticated: Boolean(currentUser),
      isAdmin: currentUser?.role === 'admin',
      isFe: currentUser?.role === 'fe',
      login,
      logout,
    }),
    [session, currentUser, currentFe, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
