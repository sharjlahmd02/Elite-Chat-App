import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as api from '../api';
import { disablePushNotifications } from '../utils/push';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null); // { message, status } from blocked/pending/rejected login

  const loadMe = useCallback(async () => {
    const token = localStorage.getItem('elite_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.getMe();
      setUser(data.user);
    } catch (err) {
      localStorage.removeItem('elite_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  const doLogin = async (username, password) => {
    setAuthError(null);
    try {
      const { data } = await api.login({ username, password });
      localStorage.setItem('elite_token', data.token);
      setUser(data.user);
      return { success: true };
    } catch (err) {
      const resp = err.response?.data;
      setAuthError(resp || { message: 'Login failed' });
      return { success: false, error: resp };
    }
  };

  const doSignup = async (fullName, username, password) => {
    setAuthError(null);
    try {
      await api.signup({ fullName, username, password });
      return { success: true };
    } catch (err) {
      const resp = err.response?.data;
      setAuthError(resp || { message: 'Signup failed' });
      return { success: false, error: resp };
    }
  };

  const doLogout = () => {
    disablePushNotifications();
    localStorage.removeItem('elite_token');
    setUser(null);
    api.logout().catch(() => {});
  };

  return (
    <AuthContext.Provider
      value={{ user, setUser, loading, authError, doLogin, doSignup, doLogout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
