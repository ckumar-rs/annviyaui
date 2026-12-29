'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService, AuthUser } from '@/services/authService';
import { tokenStorage } from '@/services/tokenStorage';
import { clearAuthSurface } from '@/lib/authSurface';
import { clearImpersonation } from '@/lib/tenantAdminSession';

type User = AuthUser;

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  register: (
    email: string,
    password: string,
    name: string,
    captchaToken?: string | null,
    referralCode?: string | null
  ) => Promise<void>;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authService
      .getCurrentUser()
      .then((userData) => setUser(userData))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const response = await authService.login(email, password);
    if (response.token) {
      tokenStorage.set(response.token);
    }
    setUser(response.user);
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      tokenStorage.clear();
      clearAuthSurface();
      clearImpersonation();
      setUser(null);
    }
  };

  const register = async (
    email: string,
    password: string,
    name: string,
    captchaToken?: string | null,
    referralCode?: string | null
  ) => {
    const response = await authService.register(email, password, name, captchaToken, referralCode);
    tokenStorage.set(response.token);
    setUser(response.user);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        register,
        isAuthenticated: !!user,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

