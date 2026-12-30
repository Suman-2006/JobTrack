import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = useCallback(async () => {
    try {
      const response = await authService.getMe();
      setUser(response.data?.user || null);
      setCompany(response.data?.company || null);
    } catch {
      setUser(null);
      setCompany(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setCompany(null);
    };

    window.addEventListener('jobtrack:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('jobtrack:unauthorized', handleUnauthorized);
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const response = await authService.login(credentials);
    setUser(response.data?.user || null);
    setCompany(response.data?.company || null);
    return response;
  }, []);

  const register = useCallback(async (payload) => {
    const response = await authService.register(payload);
    setUser(response.data?.user || null);
    setCompany(null);
    return response;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setCompany(null);
    }
  }, []);

  const updateUser = useCallback((updatedUser) => {
    setUser(updatedUser);
  }, []);

  const updateCompany = useCallback((updatedCompany) => {
    setCompany(updatedCompany);
  }, []);

  const value = useMemo(
    () => ({
      user,
      company,
      role: user?.role || null,
      loading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      updateUser,
      updateCompany,
      refreshUser: fetchCurrentUser,
    }),
    [user, company, loading, login, register, logout, updateUser, updateCompany, fetchCurrentUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
