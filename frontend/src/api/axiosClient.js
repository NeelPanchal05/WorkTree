import axios from 'axios';

const rawApiUrl = import.meta.env.VITE_API_URL;
const isLocalhostUrl =
  typeof rawApiUrl === 'string' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(rawApiUrl);

const baseURL =
  !import.meta.env.DEV && isLocalhostUrl
    ? '/api'
    : rawApiUrl || (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');

const axiosClient = axios.create({
  baseURL,
  withCredentials: true, // Sends HTTP-only cookies automatically
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const normalizedError = {
      status: error.response?.status || 500,
      message:
        error.response?.data?.message ||
        error.message ||
        'An unexpected network error occurred.',
      errors: error.response?.data?.errors || null,
    };
    return Promise.reject(normalizedError);
  }
);

export default axiosClient;