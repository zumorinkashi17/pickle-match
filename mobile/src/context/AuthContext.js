import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { authApi, TOKEN_KEY } from '../api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const token = await SecureStore.getItemAsync(TOKEN_KEY);
        if (token) {
          const res = await authApi.getMe();
          setUser(res.data);
        }
      } catch {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const saveSession = async ({ token, user }) => {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    setUser(user);
  };

  const login = async (email, password) => {
    const res = await authApi.login({ email, password });
    await saveSession(res.data);
    return res.data;
  };

  // Parehas sa web: dili automatic mo-login human sa register
  const register = async (payload) => {
    const res = await authApi.register(payload);
    return { requiresVerification: !!res.data?.requires_verification };
  };

  // Parehas sa web: human sa verify, mo-login pa gihapon ang user
  const verify = async (email, code) => {
    await authApi.verify({ email, code });
  };

  const resendCode = (email) => authApi.resendCode({ email });

  const refreshUser = async () => {
    const res = await authApi.getMe();
    setUser(res.data);
    return res.data;
  };

  const updateProfile = async (data) => {
    const res = await authApi.updateProfile(data);
    setUser(res.data);
    return res.data;
  };

  const updatePassword = (currentPassword, newPassword) =>
    authApi.updatePassword({ current_password: currentPassword, new_password: newPassword });

  const updateAvatar = async (asset) => {
    await authApi.uploadAvatar(asset);
    return refreshUser();
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user, setUser, loading,
        login, register, verify, resendCode,
        refreshUser, updateProfile, updatePassword, updateAvatar,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}