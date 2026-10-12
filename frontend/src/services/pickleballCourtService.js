import { apiRequest } from "./api";

export const pickleballCourtService = {
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/courts${query ? `?${query}` : ""}`);
  },

  getById: (id) => apiRequest(`/courts/${id}`),

  create: (data) => apiRequest("/courts", { method: "POST", body: JSON.stringify(data) }),

  update: (id, data) => apiRequest(`/courts/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  delete: (id) => apiRequest(`/courts/${id}`, { method: "DELETE" }),

  stats: () => apiRequest("/courts/stats"),

  searchNearby: (lat, lng, radiusMiles = 10, params = {}) => {
    const queryParams = { center_lat: lat, center_lng: lng, radius_miles: radiusMiles, status: "active", ...params };
    const query = new URLSearchParams(queryParams).toString();
    return apiRequest(`/courts${query ? `?${query}` : ""}`);
  },
};