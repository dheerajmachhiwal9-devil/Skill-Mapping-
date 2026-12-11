import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setAuthToken } from '../services/api';

export type UserRole = 'student' | 'college_admin' | 'recruiter';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  collegeName?: string;
  department?: string;
  graduationYear?: number;
  companyName?: string;
  isDemo?: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  profile: any | null;
  loading: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<AuthUser>;
  register: (payload: Record<string, any>) => Promise<AuthUser>;
  claimAdmin: (payload: Record<string, any>) => Promise<AuthUser>;
  startDemoSession: (role: 'student' | 'recruiter') => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.data.user);
      setProfile(res.data.data.profile);
    } catch {
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = async (email: string, password: string, rememberMe = false): Promise<AuthUser> => {
    const res = await api.post('/auth/login', { email, password, rememberMe });
    const { token, user: loggedInUser } = res.data.data;
    setAuthToken(token);
    setUser(loggedInUser);
    await refreshSession();
    return loggedInUser;
  };

  const register = async (payload: Record<string, any>): Promise<AuthUser> => {
    const res = await api.post('/auth/register', payload);
    const { token, user: newUser } = res.data.data;
    setAuthToken(token);
    setUser(newUser);
    await refreshSession();
    return newUser;
  };

  const claimAdmin = async (payload: Record<string, any>): Promise<AuthUser> => {
    const res = await api.post('/auth/claim-admin', payload);
    const { token, user: adminUser } = res.data.data;
    setAuthToken(token);
    setUser(adminUser);
    await refreshSession();
    return adminUser;
  };

  const startDemoSession = async (role: 'student' | 'recruiter'): Promise<AuthUser> => {
    const res = await api.post('/auth/demo-session', { role });
    const { token, user: demoUser } = res.data.data;
    setAuthToken(token);
    setUser(demoUser);
    await refreshSession();
    return demoUser;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setAuthToken(null);
      setUser(null);
      setProfile(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        login,
        register,
        claimAdmin,
        startDemoSession,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
