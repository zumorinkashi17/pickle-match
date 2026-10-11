import { notificationApi } from "./api";

export const notificationService = {
  list: (params = {}) => notificationApi.list(params),
  getUnreadCount: () => notificationApi.getUnreadCount(),
  markAsRead: (id) => notificationApi.markAsRead(id),
  markAllAsRead: () => notificationApi.markAllAsRead(),
};