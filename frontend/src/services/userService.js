import { userApi } from "./api";

export const userService = {
  getProfile: (id) => userApi.getProfile(id),
  getActivity: (id) => userApi.getActivity(id),
};