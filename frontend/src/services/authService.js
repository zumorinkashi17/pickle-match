import { authApi, TOKEN_KEY } from "./api";

const USER_KEY = "picklematch_user";

export const authService = {
  setToken: (token) => {
    localStorage.setItem(TOKEN_KEY, token);
  },

  getToken: () => {
    return localStorage.getItem(TOKEN_KEY);
  },

  removeToken: () => {
    localStorage.removeItem(TOKEN_KEY);
  },

  setUser: (user) => {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  getUser: () => {
    const user = localStorage.getItem(USER_KEY);
    return user ? JSON.parse(user) : null;
  },

  removeUser: () => {
    localStorage.removeItem(USER_KEY);
  },

  isAuthenticated: () => {
    return !!authService.getToken();
  },

  login: async (email, password) => {
    const response = await authApi.login({ email, password });
    authService.setToken(response.data.token);
    authService.setUser(response.data.user);
    return response.data;
  },

  register: async (data) => {
    const response = await authApi.register(data);
    // Don't set token/user immediately if verification is required
    if (response.data.requires_verification) {
      return response.data;
    }
    authService.setToken(response.data.token);
    authService.setUser(response.data.user);
    return response.data;
  },

  verify: async (email, code) => {
    const response = await authApi.verify({ email, code });
    authService.setToken(response.data.token);
    authService.setUser(response.data.user);
    return response.data;
  },

  resendCode: async (email) => {
    const response = await authApi.resendCode({ email });
    return response.data;
  },

  logout: () => {
    authService.removeToken();
    authService.removeUser();
  },

  updateProfile: async (data) => {
    const response = await authApi.updateProfile(data);
    authService.setUser(response.data);
    return response.data;
  },

  uploadAvatar: async (file) => {
    const response = await authApi.uploadAvatar(file);
    return response.data;
  },

  updatePassword: async (currentPassword, newPassword) => {
    return authApi.updatePassword({ current_password: currentPassword, new_password: newPassword });
  },

  getProfile: async () => {
    const response = await authApi.getMe();
    authService.setUser(response.data);
    return response.data;
  },

  getPublicProfile: async (userId) => {
    const response = await authApi.getUser(userId);
    return response.data;
  },
};