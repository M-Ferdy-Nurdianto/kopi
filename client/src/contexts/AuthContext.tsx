import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../lib/api';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PROTO_STORAGE_KEY = 'aik_proto_user';

const protoUsers: Record<string, User> = {
  admin: {
    id: 'admin-1',
    name: 'Admin All In Kopi',
    username: 'admin',
    role: 'admin',
    isActive: true,
    createdAt: '2026-01-01T00:00:00Z',
  },
  rizky: {
    id: 'barista-1',
    name: 'Rizky Pratama',
    username: 'rizky',
    role: 'barista',
    isActive: true,
    createdAt: '2026-01-10T00:00:00Z',
  },
  dinda: {
    id: 'barista-2',
    name: 'Dinda Ayu',
    username: 'dinda',
    role: 'barista',
    isActive: true,
    createdAt: '2026-02-15T00:00:00Z',
  },
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem(PROTO_STORAGE_KEY);
    if (saved) {
      try {
        setUser(JSON.parse(saved) as User);
        setLoading(false);
        return;
      } catch {
        localStorage.removeItem(PROTO_STORAGE_KEY);
      }
    }

    let cancelled = false;
    api
      .get<{ user: User | null }>('/auth/me')
      .then((response) => {
        if (!cancelled) setUser(response.user);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    try {
      const response = await api.post<{ user: User }>('/auth/login', { username, password });
      setUser(response.user);
      return response.user;
    } catch {
      const key = username.trim().toLowerCase();
      const proto = protoUsers[key];
      if (!proto) {
        throw new Error('Username tidak ditemukan. Gunakan admin, rizky, atau dinda.');
      }
      localStorage.setItem(PROTO_STORAGE_KEY, JSON.stringify(proto));
      setUser(proto);
      return proto;
    }
  }, []);

  const logout = useCallback(async () => {
    localStorage.removeItem(PROTO_STORAGE_KEY);
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore in prototype mode
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth harus dipakai di dalam AuthProvider.');
  return context;
}
