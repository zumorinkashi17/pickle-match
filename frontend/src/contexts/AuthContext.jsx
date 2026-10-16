import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { authService } from "../services/authService";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      if (authService.isAuthenticated()) {
        try {
          const userData = await authService.getProfile();
          setUser(userData);
        } catch {
          authService.logout();
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await authService.login(email, password);
    setUser(data.user);
    return data;
  }, []);

  const register = useCallback(async (userData) => {
    const data = await authService.register(userData);
    if (!data.requires_verification) {
      setUser(data.user);
    }
    return data;
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (data) => {
    const updatedUser = await authService.updateProfile(data);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const updatePassword = useCallback(async (currentPassword, newPassword) => {
    return authService.updatePassword(currentPassword, newPassword);
  }, []);

  const updateAvatar = useCallback(async (file) => {
    const data = await authService.uploadAvatar(file);
    setUser((prev) => (prev ? { ...prev, profile_image: data.profile_image } : prev));
    return data;
  }, []);

  const isProfileComplete = user?.display_name && user?.skill_level && user?.general_location;

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    isProfileComplete,
    login,
    register,
    logout,
    updateProfile,
    updatePassword,
    updateAvatar,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}