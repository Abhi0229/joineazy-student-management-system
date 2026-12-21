import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('joineazy_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('joineazy_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('joineazy_token')));

  const clearSession = useCallback(() => {
    localStorage.removeItem('joineazy_token');
    localStorage.removeItem('joineazy_user');
    setToken(null);
    setUser(null);
  }, []);

  const saveSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem('joineazy_token', nextToken);
    localStorage.setItem('joineazy_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  // Re-verify token with backend on initial app load
  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data.user);
        localStorage.setItem('joineazy_user', JSON.stringify(res.data.user));
      })
      .catch(() => {
        clearSession();
      })
      .finally(() => setLoading(false));
  }, [token, clearSession]);

  const login = useCallback(
    async (credentials) => {
      const res = await api.post('/auth/login', credentials);
      saveSession(res.data.token, res.data.user);
      return res.data.user;
    },
    [saveSession]
  );

  const register = useCallback(
    async (payload) => {
      const res = await api.post('/auth/register', payload);
      saveSession(res.data.token, res.data.user);
      return res.data.user;
    },
    [saveSession]
  );

  const registerProfessor = useCallback(
    async (payload) => {
      const res = await api.post('/auth/register-professor', payload);
      saveSession(res.data.token, res.data.user);
      return res.data.user;
    },
    [saveSession]
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{ user, token, loading, login, register, registerProfessor, logout }}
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
