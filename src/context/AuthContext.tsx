import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  apiFetch,
  clearTabSessionStorage,
  getLastActivityAt,
  getTabToken,
  setLastActivityAt,
  setTabToken,
  UNAUTHORIZED_EVENT,
  UnauthorizedEventDetail,
} from '../lib/api.js';

interface User {
  email: string;
  role: string;
}

type LogoutReason = 'manual' | 'inactivity';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: (reason?: LogoutReason) => Promise<void>;
  isAuthenticated: boolean;
  authNotice: string | null;
  clearAuthNotice: () => void;
  idleWarningSeconds: number | null;
  staySignedIn: () => void;
}

const DEFAULT_IDLE_TIMEOUT_MS = 15 * 60 * 1000;
const INACTIVITY_MESSAGE =
  'You were automatically logged out due to inactivity. Please sign in again.';

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => ({ success: false }),
  logout: async () => {},
  isAuthenticated: false,
  authNotice: null,
  clearAuthNotice: () => {},
  idleWarningSeconds: null,
  staySignedIn: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [idleTimeoutMs, setIdleTimeoutMs] = useState<number>(DEFAULT_IDLE_TIMEOUT_MS);
  const [idleWarningSeconds, setIdleWarningSeconds] = useState<number | null>(null);

  const lastActivityRef = useRef<number>(Date.now());
  const lastHeartbeatRef = useRef<number>(Date.now());
  const idleTimeoutMsRef = useRef<number>(DEFAULT_IDLE_TIMEOUT_MS);
  const warningSecondsRef = useRef<number | null>(null);
  const isLoggingOutRef = useRef<boolean>(false);

  const clearAuthNotice = useCallback(() => {
    setAuthNotice(null);
  }, []);

  const logout = useCallback(async (reason: LogoutReason = 'manual') => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    try {
      if (getTabToken()) {
        await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
      }
    } finally {
      clearTabSessionStorage();
      warningSecondsRef.current = null;
      setIdleWarningSeconds(null);
      setUser(null);
      if (reason === 'inactivity') {
        setAuthNotice(INACTIVITY_MESSAGE);
      } else {
        setAuthNotice(null);
      }
      isLoggingOutRef.current = false;
    }
  }, []);

  const checkSession = useCallback(async () => {
    const tabToken = getTabToken();
    if (!tabToken) {
      clearTabSessionStorage();
      setUser(null);
      setLoading(false);
      return;
    }

    const storedActivity = getLastActivityAt();
    if (storedActivity !== null && Date.now() - storedActivity >= idleTimeoutMsRef.current) {
      await logout('inactivity');
      setLoading(false);
      return;
    }

    try {
      const res = await apiFetch('/api/auth/session');
      if (res.ok) {
        const data = await res.json();
        if (typeof data.idleTimeoutMs === 'number' && data.idleTimeoutMs > 0) {
          idleTimeoutMsRef.current = data.idleTimeoutMs;
          setIdleTimeoutMs(data.idleTimeoutMs);
        }
        const effectiveActivity = storedActivity ?? data.lastActivityAt ?? Date.now();
        lastActivityRef.current = effectiveActivity;
        setLastActivityAt(effectiveActivity);
        setUser(data.user || null);
      } else {
        clearTabSessionStorage();
        setUser(null);
      }
    } catch {
      clearTabSessionStorage();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    // Remove any legacy localStorage token from earlier versions
    localStorage.removeItem('delta_token');
    void checkSession();

    const handleUnauthorized = (evt: Event) => {
      const detail = (evt as CustomEvent<UnauthorizedEventDetail | undefined>).detail;
      clearTabSessionStorage();
      warningSecondsRef.current = null;
      setIdleWarningSeconds(null);
      setUser(null);
      if (detail?.code === 'SESSION_IDLE_TIMEOUT') {
        setAuthNotice(detail.message || INACTIVITY_MESSAGE);
      }
    };

    const handlePageShow = (evt: PageTransitionEvent) => {
      if (evt.persisted) {
        void checkSession();
      }
    };

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [checkSession]);

  const staySignedIn = useCallback(() => {
    if (!user) return;
    const now = Date.now();
    lastActivityRef.current = now;
    lastHeartbeatRef.current = now;
    setLastActivityAt(now);
    warningSecondsRef.current = null;
    setIdleWarningSeconds(null);
    void apiFetch('/api/auth/heartbeat', { method: 'POST' }).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user) {
      warningSecondsRef.current = null;
      setIdleWarningSeconds(null);
      return;
    }

    const warningWindowMs = Math.min(30_000, Math.floor(idleTimeoutMs * 0.25));
    const heartbeatIntervalMs = Math.min(30_000, Math.max(5_000, Math.floor(idleTimeoutMs / 3)));

    const checkIdleTimeout = (): boolean => {
      const elapsed = Date.now() - lastActivityRef.current;
      const remaining = idleTimeoutMsRef.current - elapsed;
      if (remaining <= 0) {
        void logout('inactivity');
        return true;
      }
      if (remaining <= warningWindowMs) {
        const secs = Math.max(1, Math.ceil(remaining / 1000));
        if (warningSecondsRef.current !== secs) {
          warningSecondsRef.current = secs;
          setIdleWarningSeconds(secs);
        }
      } else if (warningSecondsRef.current !== null) {
        warningSecondsRef.current = null;
        setIdleWarningSeconds(null);
      }
      return false;
    };

    const recordActivity = () => {
      const now = Date.now();
      // Do not revive a session that has already exceeded the idle window (e.g., on sleep wake)
      if (now - lastActivityRef.current >= idleTimeoutMsRef.current) {
        void logout('inactivity');
        return;
      }

      if (now - lastActivityRef.current >= 1000 || warningSecondsRef.current !== null) {
        lastActivityRef.current = now;
        setLastActivityAt(now);
        if (warningSecondsRef.current !== null) {
          warningSecondsRef.current = null;
          setIdleWarningSeconds(null);
        }
      }

      if (now - lastHeartbeatRef.current >= heartbeatIntervalMs) {
        lastHeartbeatRef.current = now;
        void apiFetch('/api/auth/heartbeat', { method: 'POST' }).catch(() => {});
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        if (!checkIdleTimeout()) {
          recordActivity();
        }
      }
    };

    const activityEvents: (keyof WindowEventMap)[] = [
      'mousemove',
      'mousedown',
      'pointerdown',
      'keydown',
      'touchstart',
      'wheel',
    ];

    for (const evtName of activityEvents) {
      window.addEventListener(evtName, recordActivity, { passive: true });
    }
    document.addEventListener('scroll', recordActivity, { passive: true, capture: true });
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    const idleCheckTimer = window.setInterval(checkIdleTimeout, 1000);

    return () => {
      for (const evtName of activityEvents) {
        window.removeEventListener(evtName, recordActivity);
      }
      document.removeEventListener('scroll', recordActivity, true);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.clearInterval(idleCheckTimer);
    };
  }, [user, idleTimeoutMs, logout]);

  const login = async (email: string, password: string) => {
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.message || data.error || 'Login failed' };
      }

      if (!data.tabToken) {
        return { success: false, error: 'Missing session token from server' };
      }

      setTabToken(data.tabToken);
      const now = Date.now();
      lastActivityRef.current = now;
      lastHeartbeatRef.current = now;
      setLastActivityAt(now);

      if (typeof data.idleTimeoutMs === 'number' && data.idleTimeoutMs > 0) {
        idleTimeoutMsRef.current = data.idleTimeoutMs;
        setIdleTimeoutMs(data.idleTimeoutMs);
      }

      warningSecondsRef.current = null;
      setIdleWarningSeconds(null);
      setAuthNotice(null);
      setUser(data.user);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error during login' };
    }
  };

  const isAuthenticated = Boolean(user && getTabToken());

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        isAuthenticated,
        authNotice,
        clearAuthNotice,
        idleWarningSeconds,
        staySignedIn,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
