const API_URL = import.meta.env.VITE_API_URL || "/api";
export const API_ORIGIN = "";
export const TOKEN_KEY = "picklematch_token";

class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function apiRequest(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(data.message || "Request failed", response.status, data.errors);
  }

  return data;
}

export async function apiUpload(path, formData) {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers,
    body: formData,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(data.message || "Upload failed", response.status, data.errors);
  }

  return data;
}

export const authApi = {
  register: (data) => apiRequest("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  login: (data) => apiRequest("/auth/login", { method: "POST", body: JSON.stringify(data) }),
  verify: (data) => apiRequest("/auth/verify", { method: "POST", body: JSON.stringify(data) }),
  resendCode: (data) => apiRequest("/auth/resend-code", { method: "POST", body: JSON.stringify(data) }),
  getMe: () => apiRequest("/auth/me"),
  updateProfile: (data) => apiRequest("/auth/me", { method: "PUT", body: JSON.stringify(data) }),
  updatePassword: (data) => apiRequest("/auth/me/password", { method: "PUT", body: JSON.stringify(data) }),
  uploadAvatar: (file) => {
    const formData = new FormData();
    formData.append("image", file);
    return apiUpload("/auth/me/avatar", formData);
  },
  getUser: (id) => apiRequest(`/auth/${id}`),
};

export const sessionApi = {
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/sessions${query ? `?${query}` : ""}`);
  },
  getById: (id) => apiRequest(`/sessions/${id}`),
  create: (data) => apiRequest("/sessions", { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) => apiRequest(`/sessions/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  cancel: (id, reason) => apiRequest(`/sessions/${id}/cancel`, { method: "PATCH", body: JSON.stringify({ cancellation_reason: reason }) }),
  complete: (id) => apiRequest(`/sessions/${id}/complete`, { method: "PATCH" }),
  getMySessions: (role) => apiRequest(`/sessions/my-sessions${role ? `?role=${role}` : ""}`),
  uploadPaymentQr: (file) => {
    const formData = new FormData();
    formData.append("image", file);
    return apiUpload("/sessions/payment-qr", formData);
  },
};

export const venueApi = {
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/venues${query ? `?${query}` : ""}`);
  },
  getById: (id) => apiRequest(`/venues/${id}`),
  getStats: () => apiRequest("/venues/stats"),
};

export const joinRequestApi = {
  create: (sessionId) => apiRequest(`/sessions/${sessionId}/join-requests`, { method: "POST" }),
  list: (sessionId) => apiRequest(`/sessions/${sessionId}/join-requests`),
  approve: (id) => apiRequest(`/join-requests/${id}/approve`, { method: "PATCH" }),
  reject: (id) => apiRequest(`/join-requests/${id}/reject`, { method: "PATCH" }),
  uploadProof: (id, file) => {
    const formData = new FormData();
    formData.append("image", file);
    return apiUpload(`/join-requests/${id}/proof`, formData);
  },
  cancel: (id) => apiRequest(`/join-requests/${id}/cancel`, { method: "PATCH" }),
  getMyRequests: () => apiRequest("/my-requests"),
  getUpcoming: () => apiRequest("/my-sessions/upcoming"),
  getPast: () => apiRequest("/my-sessions/past"),
};

export const notificationApi = {
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/notifications${query ? `?${query}` : ""}`);
  },
  getUnreadCount: () => apiRequest("/notifications/unread-count"),
  markAsRead: (id) => apiRequest(`/notifications/${id}/read`, { method: "PATCH" }),
  markAllAsRead: () => apiRequest("/notifications/read-all", { method: "PATCH" }),
};

export const reviewApi = {
  create: (sessionId, data) => apiRequest(`/sessions/${sessionId}/reviews`, { method: "POST", body: JSON.stringify(data) }),
  getBySession: (sessionId, params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/sessions/${sessionId}/reviews${query ? `?${query}` : ""}`);
  },
  getByUser: (userId, params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/users/${userId}/reviews${query ? `?${query}` : ""}`);
  },
  getStats: (userId) => apiRequest(`/users/${userId}/review-stats`),
};

export const reportApi = {
  create: (data) => apiRequest("/reports", { method: "POST", body: JSON.stringify(data) }),
  updateReport: (id, data) =>
    apiRequest(`/reports/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  getMyReports: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/reports/my-reports${query ? `?${query}` : ""}`);
  },
};

export const userApi = {
  getProfile: (id) => apiRequest(`/users/${id}`),
  getActivity: (id) => apiRequest(`/users/${id}/activity`),
};

export const publicApi = {
  getStats: () => apiRequest("/stats"),
};

export const adminApi = {
  getDashboard: () => apiRequest("/admin/dashboard"),
  listUsers: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/admin/users${query ? `?${query}` : ""}`);
  },
  getUser: (id) => apiRequest(`/admin/users/${id}`),
  updateUserRole: (id, role) => apiRequest(`/admin/users/${id}/role`, { method: "PATCH", body: JSON.stringify({ role }) }),
  updateUserStatus: (id, isActive) => apiRequest(`/admin/users/${id}/status`, { method: "PATCH", body: JSON.stringify({ is_active: isActive }) }),
  listSessions: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/admin/sessions${query ? `?${query}` : ""}`);
  },
  getSession: (id) => apiRequest(`/admin/sessions/${id}`),
  listReports: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/admin/reports${query ? `?${query}` : ""}`);
  },
  getParticipationReport: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/admin/reports/participation${query ? `?${query}` : ""}`);
  },
};

export { apiRequest, ApiError };