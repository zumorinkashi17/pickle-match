import { reportApi } from "./api";

export const reportService = {
  create: (data) => reportApi.create(data),
  getMyReports: (params = {}) => reportApi.getMyReports(params),
};