import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/auth.service';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalConfig, setAuthModalConfig] = useState({});

  useEffect(() => {
    // Check if user is logged in on mount
    const loadUser = async () => {
      try {
        const response = await authService.getCurrentUser();
        setUser(response.data.user);
      } catch (error) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  const openAuthModal = useCallback((config = {}) => {
    setAuthModalConfig(config);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const login = async (credentials) => {
    const response = await authService.login(credentials);
    if (response?.data?.user) {
      setUser(response.data.user);
    }
    return response;
  };

  const loginWithGoogle = async (token) => {
    const response = await authService.googleLogin(token);
    if (response?.data?.user) {
      setUser(response.data.user);
    }
    return response;
  };

  const loginWithOtp = async (identifier, otp, purpose = 'LOGIN') => {
    const response = await authService.verifyOtp(identifier, otp, purpose);
    if (response?.data?.user) {
      setUser(response.data.user);
    }
    return response;
  };

  const completeProfile = async (profileData) => {
    const response = await authService.completeProfile(profileData);
    if (response?.data?.user) {
      setUser(response.data.user);
    }
    return response;
  };

  const refreshUser = useCallback(async () => {
    try {
      const response = await authService.getCurrentUser();
      setUser(response.data.user);
    } catch {
      // silent
    }
  }, []);

  const logout = async () => {
    await authService.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        login,
        loginWithGoogle,
        loginWithOtp,
        logout,
        refreshUser,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        authModalConfig,
        completeProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
