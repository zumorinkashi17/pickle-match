import { venueApi } from "./api";

export const venueService = {
  list: (params = {}) => venueApi.list(params),
  getById: (id) => venueApi.getById(id),
  getStats: () => venueApi.getStats(),
};