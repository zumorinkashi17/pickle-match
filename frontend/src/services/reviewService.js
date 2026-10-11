import { reviewApi } from "./api";

export const reviewService = {
  create: (sessionId, data) => reviewApi.create(sessionId, data),
  getBySession: (sessionId, params = {}) => reviewApi.getBySession(sessionId, params),
  getByUser: (userId, params = {}) => reviewApi.getByUser(userId, params),
  getStats: (userId) => reviewApi.getStats(userId),
};