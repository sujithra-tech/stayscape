import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../services/api';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { showToast } = useToast();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('stayscape_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('stayscape_token')));

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem('stayscape_token');
    if (!activeToken) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const { data } = await authApi.getMe();
      setUser(data.user);
      return data.user;
    } catch (err) {
      // Clear token on unauthorized/invalid session; keep user informed on network failures
      if (err.statusCode === 401 || err.statusCode === 403) {
        localStorage.removeItem('stayscape_token');
        setToken(null);
        setUser(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Handle mid-session token expiration globally
  useEffect(() => {
    const handleUnauthorized = () => {
      localStorage.removeItem('stayscape_token');
      setToken(null);
      setUser(null);
      showToast('Your session expired. Please log in again.', 'info');
    };
    window.addEventListener('stayscape:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('stayscape:unauthorized', handleUnauthorized);
  }, [showToast]);

  const login = useCallback(async (email, password) => {
    const { data } = await authApi.login({ email: email.trim(), password });
    localStorage.setItem('stayscape_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await authApi.register({
      ...payload,
      name: payload.name?.trim(),
      email: payload.email?.trim(),
    });
    localStorage.setItem('stayscape_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('stayscape_token');
    setToken(null);
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const { data } = await authApi.updateProfile(payload);
    setUser((prev) => ({
      ...data.user,
      wishlist: prev?.wishlist || data.user.wishlist,
    }));
    return data.user;
  }, []);

  const becomeHost = useCallback(async () => {
    const { data } = await authApi.becomeHost();
    setUser((prev) => ({
      ...data.user,
      wishlist: prev?.wishlist || data.user.wishlist,
    }));
    return data.user;
  }, []);

  const toggleWishlist = useCallback(async (propertyId) => {
    const { data } = await authApi.toggleWishlist(propertyId);
    setUser((prev) => (prev ? { ...prev, wishlist: data.wishlist } : prev));
    return data.saved;
  }, []);

  const wishlistIds = useMemo(() => {
    if (!user?.wishlist) return new Set();
    return new Set(
      user.wishlist.map((item) => (typeof item === 'string' ? item : item._id))
    );
  }, [user]);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user),
      isHost: user?.role === 'host' || user?.role === 'admin',
      isAdmin: user?.role === 'admin',
      wishlistIds,
      login,
      register,
      logout,
      refreshUser,
      updateProfile,
      becomeHost,
      toggleWishlist,
    }),
    [
      user,
      token,
      loading,
      wishlistIds,
      login,
      register,
      logout,
      refreshUser,
      updateProfile,
      becomeHost,
      toggleWishlist,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
