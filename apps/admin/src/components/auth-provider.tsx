'use client';

import * as React from 'react';
import type {
  AuthMeResponseDto,
  LoginInput,
  PinSwitchInput,
  UserRole,
} from '@cesme/shared';
import {
  adminApi,
  clearStoredTokens,
  getStoredTokens,
  setStoredTokens,
} from '@/lib/api-client';

export const ROLE_LABELS_TR: Record<UserRole, string> = {
  ADMIN: 'Yönetici',
  WAITER: 'Garson',
  KITCHEN: 'Mutfak',
};

interface AuthContextValue {
  loading: boolean;
  accessToken: string | null;
  session: AuthMeResponseDto | null;
  isOffline: boolean;
  login: (input: LoginInput) => Promise<void>;
  logout: () => Promise<void>;
  pinSwitch: (input: PinSwitchInput) => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = React.useState(true);
  const [accessToken, setAccessToken] = React.useState<string | null>(null);
  const [session, setSession] = React.useState<AuthMeResponseDto | null>(null);
  const [isOffline, setIsOffline] = React.useState(false);

  React.useEffect(() => {
    const syncNetwork = () => {
      setIsOffline(typeof navigator !== 'undefined' && !navigator.onLine);
    };
    syncNetwork();
    window.addEventListener('online', syncNetwork);
    window.addEventListener('offline', syncNetwork);
    return () => {
      window.removeEventListener('online', syncNetwork);
      window.removeEventListener('offline', syncNetwork);
    };
  }, []);

  const hydrate = React.useCallback(async () => {
    const tokens = getStoredTokens();
    if (!tokens.accessToken && !tokens.refreshToken) {
      setAccessToken(null);
      setSession(null);
      setLoading(false);
      return;
    }

    try {
      if (tokens.accessToken) {
        const me = await adminApi.me(tokens.accessToken);
        setAccessToken(tokens.accessToken);
        setSession(me);
        setLoading(false);
        return;
      }
    } catch {
      // Fall through to refresh token flow
    }

    if (tokens.refreshToken) {
      try {
        const refreshed = await adminApi.refresh(tokens.refreshToken);
        setStoredTokens(refreshed.accessToken, refreshed.refreshToken);
        const me = await adminApi.me(refreshed.accessToken);
        setAccessToken(refreshed.accessToken);
        setSession(me);
        setLoading(false);
        return;
      } catch {
        clearStoredTokens();
      }
    }

    setAccessToken(null);
    setSession(null);
    setLoading(false);
  }, []);

  React.useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const login = React.useCallback(async (input: LoginInput) => {
    const res = await adminApi.login(input);
    setStoredTokens(res.accessToken, res.refreshToken);
    const me = await adminApi.me(res.accessToken);
    setAccessToken(res.accessToken);
    setSession(me);
  }, []);

  const logout = React.useCallback(async () => {
    const current = getStoredTokens().accessToken;
    if (current) {
      await adminApi.logout(current).catch(() => undefined);
    }
    clearStoredTokens();
    setAccessToken(null);
    setSession(null);
  }, []);

  const pinSwitch = React.useCallback(
    async (input: PinSwitchInput) => {
      const token = accessToken ?? getStoredTokens().accessToken;
      if (!token) {
        throw new Error('Aktif oturum bulunamadı');
      }
      const switched = await adminApi.pinSwitch(token, input);
      setStoredTokens(switched.accessToken, switched.refreshToken);
      const me = await adminApi.me(switched.accessToken);
      setAccessToken(switched.accessToken);
      setSession(me);
    },
    [accessToken],
  );

  const value = React.useMemo<AuthContextValue>(
    () => ({
      loading,
      accessToken,
      session,
      isOffline,
      login,
      logout,
      pinSwitch,
      refreshSession: hydrate,
    }),
    [loading, accessToken, session, isOffline, login, logout, pinSwitch, hydrate],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
