import axiosClient from './axiosClient';

export const projectApi = {
  list: (params = {}) => axiosClient.get('/projects', { params }),
  getById: (id) => axiosClient.get(`/projects/${id}`),
  create: (payload) => axiosClient.post('/projects', payload),
  update: (id, payload) => axiosClient.put(`/projects/${id}`, payload),
  remove: (id) => axiosClient.delete(`/projects/${id}`),
  addMembers: (id, payload) => axiosClient.post(`/projects/${id}/members`, payload),
  removeMember: (id, userId) => axiosClient.delete(`/projects/${id}/members/${userId}`),
};