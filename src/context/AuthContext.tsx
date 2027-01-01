import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { authApi } from '@/src/services/api';
import type { AuthConfig, User } from '@/src/types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  authConfig: AuthConfig | null;
  refreshUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: { name: string; email: string; photoURL?: string; password: string }) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authConfig, setAuthConfig] = useState<AuthConfig | null>(null);

  const refreshUser = useCallback(async () => {
    try {
      const { user: activeUser } = await authApi.me();
      setUser(activeUser);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        const [configResult, meResult] = await Promise.allSettled([
          authApi.getConfig(),
          authApi.me(),
        ]);
        if (!active) return;
        if (configResult.status === 'fulfilled') {
          setAuthConfig(configResult.value);
        }
        if (meResult.status === 'fulfilled') {
          setUser(meResult.value.user);
        } else {
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { user: loggedIn } = await authApi.login({ email, password });
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const register = useCallback(
    async (payload: { name: string; email: string; photoURL?: string; password: string }) => {
      await authApi.register(payload);
    },
    [],
  );

  const loginWithGoogle = useCallback(async (credential: string) => {
    const { user: loggedIn } = await authApi.google(credential);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authConfig,
        refreshUser,
        login,
        register,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
