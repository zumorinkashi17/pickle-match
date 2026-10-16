import { sessionApi } from "./api";

export const sessionService = {
  list: (params = {}) => sessionApi.list(params),
  getById: (id) => sessionApi.getById(id),
  create: (data) => sessionApi.create(data),
  update: (id, data) => sessionApi.update(id, data),
  cancel: (id, reason) => sessionApi.cancel(id, reason),
  complete: (id) => sessionApi.complete(id),
  getMySessions: (role) => sessionApi.getMySessions(role),
  uploadPaymentQr: (file) => sessionApi.uploadPaymentQr(file),
};