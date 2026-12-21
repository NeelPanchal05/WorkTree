import axiosClient from './axiosClient';

export const taskApi = {
  list: (params = {}) => axiosClient.get('/tasks', { params }),
  getById: (id) => axiosClient.get(`/tasks/${id}`),
  create: (payload) => axiosClient.post('/tasks', payload),
  update: (id, payload) => axiosClient.put(`/tasks/${id}`, payload),
  updateStatus: (id, status) => axiosClient.patch(`/tasks/${id}/status`, { status }),
  remove: (id) => axiosClient.delete(`/tasks/${id}`),
  getComments: (id, params = {}) => axiosClient.get(`/tasks/${id}/comments`, { params }),
  addComment: (id, content) => axiosClient.post(`/tasks/${id}/comments`, { content }),
  getActivity: (id, params = {}) => axiosClient.get(`/tasks/${id}/activity`, { params }),
};