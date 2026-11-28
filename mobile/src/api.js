import * as SecureStore from 'expo-secure-store';

export const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.212.85.8:3000';
const API_URL = `${BASE_URL}/api`;
export const TOKEN_KEY = 'picklematch_token';

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

// Full URL for images served from the backend (/uploads/...)
export const imageUrl = (p) =>
  !p ? null : p.startsWith('http') ? p : `${BASE_URL}${p.startsWith('/') ? '' : '/'}${p}`;

const qs = (params = {}) => {
  const q = new URLSearchParams(params).toString();
  return q ? `?${q}` : '';
};

export async function apiRequest(path, options = {}) {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.message || 'Request failed', response.status, data.errors);
  }
  return data;
}

// Uses XMLHttpRequest to avoid React Native Android's "Unsupported FormDataPart implementation" error
export async function apiUpload(path, formData) {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_URL}${path}`);
    xhr.setRequestHeader('Accept', 'application/json');
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    xhr.onload = () => {
      let data = {};
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : {};
      } catch {
        data = {};
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data);
      } else {
        reject(new ApiError(data.message || 'Upload failed', xhr.status, data.errors));
      }
    };

    xhr.onerror = () => {
      reject(new ApiError('Network error during upload', 0));
    };

    xhr.send(formData);
  });
}

export const makeImageForm = (asset, field = 'image') => {
  if (asset instanceof FormData) return asset;

  const uri = asset?.uri;
  if (!uri) {
    throw new Error('Invalid image selected (missing file URI).');
  }

  const rawName = asset.fileName || asset.name || uri.split('/').pop() || 'photo.jpg';
  const ext = rawName.split('.').pop()?.toLowerCase() || 'jpg';
  const type =
    asset.mimeType ||
    asset.type ||
    (ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg');

  const form = new FormData();
  form.append(field, {
    uri,
    name: rawName,
    type,
  });
  return form;
};

const json = (method, body) => ({ method, body: JSON.stringify(body) });

export const authApi = {
  register: (d) => apiRequest('/auth/register', json('POST', d)),
  login: (d) => apiRequest('/auth/login', json('POST', d)),
  verify: (d) => apiRequest('/auth/verify', json('POST', d)),
  resendCode: (d) => apiRequest('/auth/resend-code', json('POST', d)),
  getMe: () => apiRequest('/auth/me'),
  updateProfile: (d) => apiRequest('/auth/me', json('PUT', d)),
  updatePassword: (d) => apiRequest('/auth/me/password', json('PUT', d)),
  uploadAvatar: (asset) => apiUpload('/auth/me/avatar', makeImageForm(asset)),
  getUser: (id) => apiRequest(`/auth/${id}`),
};

export const sessionApi = {
  list: (p) => apiRequest(`/sessions${qs(p)}`),
  getById: (id) => apiRequest(`/sessions/${id}`),
  create: (d) => apiRequest('/sessions', json('POST', d)),
  update: (id, d) => apiRequest(`/sessions/${id}`, json('PUT', d)),
  cancel: (id, reason) =>
    apiRequest(`/sessions/${id}/cancel`, json('PATCH', { cancellation_reason: reason })),
  complete: (id) => apiRequest(`/sessions/${id}/complete`, { method: 'PATCH' }),
  getMySessions: (role) =>
    apiRequest(`/sessions/my-sessions${role ? `?role=${role}` : ''}`),
  uploadPaymentQr: (asset) => apiUpload('/sessions/payment-qr', makeImageForm(asset)),
};

export const venueApi = {
  list: (p) => apiRequest(`/venues${qs(p)}`),
  getById: (id) => apiRequest(`/venues/${id}`),
  getStats: () => apiRequest('/venues/stats'),
};

export const joinRequestApi = {
  create: (sessionId) => apiRequest(`/sessions/${sessionId}/join-requests`, { method: 'POST' }),
  list: (sessionId) => apiRequest(`/sessions/${sessionId}/join-requests`),
  approve: (id) => apiRequest(`/join-requests/${id}/approve`, { method: 'PATCH' }),
  reject: (id) => apiRequest(`/join-requests/${id}/reject`, { method: 'PATCH' }),
  uploadProof: (id, asset) => apiUpload(`/join-requests/${id}/proof`, makeImageForm(asset)),
  cancel: (id) => apiRequest(`/join-requests/${id}/cancel`, { method: 'PATCH' }),
  getMyRequests: () => apiRequest('/my-requests'),
  getUpcoming: () => apiRequest('/my-sessions/upcoming'),
  getPast: () => apiRequest('/my-sessions/past'),
};

export const notificationApi = {
  list: (p) => apiRequest(`/notifications${qs(p)}`),
  getUnreadCount: () => apiRequest('/notifications/unread-count'),
  markAsRead: (id) => apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllAsRead: () => apiRequest('/notifications/read-all', { method: 'PATCH' }),
};

export const reviewApi = {
  create: (sessionId, d) => apiRequest(`/sessions/${sessionId}/reviews`, json('POST', d)),
  getBySession: (sessionId, p) => apiRequest(`/sessions/${sessionId}/reviews${qs(p)}`),
  getByUser: (userId, p) => apiRequest(`/users/${userId}/reviews${qs(p)}`),
  getStats: (userId) => apiRequest(`/users/${userId}/review-stats`),
};

export const reportApi = {
  create: (d) => apiRequest('/reports', json('POST', d)),
  getMyReports: (p) => apiRequest(`/reports/my-reports${qs(p)}`),
};

export const userApi = {
  getProfile: (id) => apiRequest(`/users/${id}`),
  getActivity: (id) => apiRequest(`/users/${id}/activity`),
};

export const courtApi = {
  list: (p) => apiRequest(`/courts${qs(p)}`), 
};

export const publicApi = {
  getStats: () => apiRequest('/stats'),
};
