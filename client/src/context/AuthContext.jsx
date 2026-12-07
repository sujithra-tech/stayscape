import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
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
    } catch {
      localStorage.removeItem('stayscape_token');
      setToken(null);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email, password) => {
    const { data } = await authApi.login({ email, password });
    localStorage.setItem('stayscape_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await authApi.register(payload);
    localStorage.setItem('stayscape_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('stayscape_token');
    setToken(null);
    setUser(null);
  };

  const updateProfile = async (payload) => {
    const { data } = await authApi.updateProfile(payload);
    setUser(data.user);
    return data.user;
  };

  const becomeHost = async () => {
    const { data } = await authApi.becomeHost();
    setUser(data.user);
    return data.user;
  };

  const toggleWishlist = async (propertyId) => {
    const { data } = await authApi.toggleWishlist(propertyId);
    setUser((prev) => (prev ? { ...prev, wishlist: data.wishlist } : prev));
    return data.saved;
  };

  const wishlistIds = useMemo(() => {
    if (!user?.wishlist) return new Set();
    return new Set(
      user.wishlist.map((item) => (typeof item === 'string' ? item : item._id))
    );
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user),
        isHost: user?.role === 'host' || user?.role === 'admin',
        wishlistIds,
        login,
        register,
        logout,
        refreshUser,
        updateProfile,
        becomeHost,
        toggleWishlist,
      }}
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
