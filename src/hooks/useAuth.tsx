import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import type { UserSession } from '../types';

interface AuthContextType {
  currentUser: UserSession | null;
  isLoading: boolean;
  login: (phone: string, pin: string) => Promise<void>;
  register: (name: string, phone: string, pin: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check initial session
    authService.getCurrentSession()
      .then((session) => {
        setCurrentUser(session);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error('Failed to get current session on init:', err);
        setIsLoading(false);
      });

    // Listen to changes
    const unsubscribe = authService.onSessionChange((session) => {
      setCurrentUser(session);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (phone: string, pin: string) => {
    setIsLoading(true);
    try {
      const session = await authService.login(phone, pin);
      setCurrentUser(session);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (name: string, phone: string, pin: string) => {
    setIsLoading(true);
    try {
      const session = await authService.register(name, phone, pin);
      setCurrentUser(session);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await authService.logout();
      setCurrentUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ currentUser, isLoading, login, register, logout }}>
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
