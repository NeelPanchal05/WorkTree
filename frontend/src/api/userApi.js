import axiosClient from './axiosClient';

export const userApi = {
  list: (params = {}) => axiosClient.get('/users', { params }),
  getById: (id) => axiosClient.get(`/users/${id}`),
  changeRole: (id, role) => axiosClient.patch(`/users/${id}/role`, { role }),
  changeStatus: (id, isActive) => axiosClient.patch(`/users/${id}/status`, { isActive }),
};