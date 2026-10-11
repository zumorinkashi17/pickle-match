import { publicApi } from "./api";

export const publicService = {
  getStats: () => publicApi.getStats(),
};