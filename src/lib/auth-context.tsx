import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  clearStoredSession,
  getAccessToken,
  setTokens,
  setUnauthorizedHandler,
  STORAGE_KEYS,
} from "./api-client";
import { authApi, notificationApi, profileApi } from "./api-services";
import type { AuthSession, NotificationItem, User } from "./types";

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  notifications: NotificationItem[];
  unreadCount: number;
  setSession: (session: AuthSession) => void;
  updateUser: (user: User) => void;
  refreshProfile: () => Promise<User | null>;
  refreshNotifications: () => Promise<void>;
  logout: (callApi?: boolean) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

function writeStoredUser(user: User | null): void {
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.USER);
    }
  } catch {
    // ignore storage errors
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const token = getAccessToken();
    return token ? readStoredUser() : null;
  });
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    () => Boolean(getAccessToken())
  );
  const [isBootstrapping, setIsBootstrapping] = useState<boolean>(
    () => Boolean(getAccessToken())
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const clearLocalSession = useCallback(() => {
    clearStoredSession();
    setUser(null);
    setIsAuthenticated(false);
    setNotifications([]);
  }, []);

  const setSession = useCallback((session: AuthSession) => {
    setTokens(session.accessToken, session.refreshToken);
    writeStoredUser(session.user);
    setUser(session.user);
    setIsAuthenticated(true);
  }, []);

  const updateUser = useCallback((nextUser: User) => {
    writeStoredUser(nextUser);
    setUser(nextUser);
  }, []);

  const refreshProfile = useCallback(async (): Promise<User | null> => {
    if (!getAccessToken()) return null;
    try {
      const res = await profileApi.getProfile();
      if (res.data) {
        updateUser(res.data);
        return res.data;
      }
      return null;
    } catch {
      return null;
    }
  }, [updateUser]);

  const refreshNotifications = useCallback(async () => {
    if (!getAccessToken()) return;
    try {
      const res = await notificationApi.list();
      setNotifications(Array.isArray(res.data) ? res.data : []);
    } catch {
      // silent background fetch failure
    }
  }, []);

  const logout = useCallback(
    async (callApi = true) => {
      if (callApi && getAccessToken()) {
        await authApi.logout().catch(() => null);
      }
      clearLocalSession();
    },
    [clearLocalSession]
  );

  // Wire global 401 handler
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearLocalSession();
    });
    return () => setUnauthorizedHandler(null);
  }, [clearLocalSession]);

  // Bootstrap profile & notifications on page reload if token exists
  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      if (!getAccessToken()) {
        if (active) setIsBootstrapping(false);
        return;
      }
      try {
        const res = await profileApi.getProfile();
        if (active && res.data) {
          updateUser(res.data);
          setIsAuthenticated(true);
        }
        await refreshNotifications();
      } catch {
        // 401 handler already clears session if refresh failed
      } finally {
        if (active) setIsBootstrapping(false);
      }
    };
    bootstrap();
    return () => {
      active = false;
    };
  }, [updateUser, refreshNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated,
      isBootstrapping,
      notifications,
      unreadCount,
      setSession,
      updateUser,
      refreshProfile,
      refreshNotifications,
      logout,
    }),
    [
      user,
      isAuthenticated,
      isBootstrapping,
      notifications,
      unreadCount,
      setSession,
      updateUser,
      refreshProfile,
      refreshNotifications,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
