import axiosClient from './axiosClient';

export const authApi = {
  register: (payload) => axiosClient.post('/auth/register', payload),
  login: (payload) => axiosClient.post('/auth/login', payload),
  googleLogin: (idToken) => axiosClient.post('/auth/google', { idToken }),
  facebookLogin: (accessToken) => axiosClient.post('/auth/facebook', { accessToken }),
  getMe: () => axiosClient.get('/auth/me'),
  updateProfile: (payload) => axiosClient.put('/auth/profile', payload),
  deleteAccount: (currentPassword) =>
    axiosClient.delete('/auth/account', { data: { currentPassword } }),
  logout: () => axiosClient.post('/auth/logout'),
};