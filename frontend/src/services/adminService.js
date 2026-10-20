import { adminApi, reportApi } from "./api";

export const adminService = {
  getDashboard: () => adminApi.getDashboard(),
  listUsers: (params = {}) => adminApi.listUsers(params),
  getUser: (id) => adminApi.getUser(id),
  updateUserRole: (id, role) => adminApi.updateUserRole(id, role),
  updateUserStatus: (id, isActive) => adminApi.updateUserStatus(id, isActive),
  listSessions: (params = {}) => adminApi.listSessions(params),
  getSession: (id) => adminApi.getSession(id),
  listReports: (params = {}) => adminApi.listReports(params),
  getParticipationReport: (params = {}) => adminApi.getParticipationReport(params),
  updateReport: (id, data) => reportApi.updateReport(id, data),
};