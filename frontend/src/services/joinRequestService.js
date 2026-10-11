import { joinRequestApi } from "./api";

export const joinRequestService = {
  create: (sessionId) => joinRequestApi.create(sessionId),
  list: (sessionId) => joinRequestApi.list(sessionId),
  approve: (id) => joinRequestApi.approve(id),
  reject: (id) => joinRequestApi.reject(id),
  cancel: (id) => joinRequestApi.cancel(id),
  getMyRequests: () => joinRequestApi.getMyRequests(),
  getUpcoming: () => joinRequestApi.getUpcoming(),
  getPast: () => joinRequestApi.getPast(),
};