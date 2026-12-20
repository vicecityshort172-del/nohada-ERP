'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadSession = useCallback(async () => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('nohada_jwt_token') : '';
      const cached = typeof window !== 'undefined' ? localStorage.getItem('nohada_staff_user') : '';
      if (cached) {
        try { setUser(JSON.parse(cached)); } catch {}
      }
      if (token) {
        const res = await api.get('/api/auth/me');
        if (res?.user) {
          setUser(res.user);
          localStorage.setItem('nohada_staff_user', JSON.stringify(res.user));
        }
      }
    } catch {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('nohada_jwt_token');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const refreshUnread = useCallback(async () => {
    if (!user?.username) return;
    try {
      const res = await api.get(`/api/chat/unread?user=${encodeURIComponent(user.username)}&role=${encodeURIComponent(user.role || '')}`);
      setUnreadCount(Number(res?.unreadCount || 0));
    } catch {}
  }, [user]);

  useEffect(() => {
    if (!user?.username) return;
    refreshUnread();
    const timer = setInterval(refreshUnread, 10000);
    return () => clearInterval(timer);
  }, [user, refreshUnread]);

  const login = async (username, password) => {
    const res = await api.post('/api/auth/login', { username, password });
    if (res?.token && res?.user) {
      localStorage.setItem('nohada_jwt_token', res.token);
      localStorage.setItem('nohada_staff_user', JSON.stringify(res.user));
      setUser(res.user);
      return res.user;
    }
    throw new Error('Invalid login response');
  };

  const logout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('nohada_jwt_token');
      localStorage.removeItem('nohada_staff_user');
    }
    setUser(null);
    setUnreadCount(0);
  };

  const changePassword = async (currentPassword, newPassword) => {
    if (!user?.username) throw new Error('Not signed in');
    return api.post('/api/auth/change-password', {
      username: user.username,
      currentPassword,
      newPassword
    });
  };

  return (
    <AuthContext.Provider value={{ user, loading, unreadCount, refreshUnread, login, logout, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
