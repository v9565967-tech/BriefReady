import axios from 'axios';

const rawApiUrl = (
  import.meta.env.VITE_API_URL || 'https://briefready-2-5mx3.onrender.com/api'
).replace(/\/+$/, '');
const API_URL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;

const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('briefready_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const path = window.location.pathname;
      if (!path.startsWith('/login') && !path.startsWith('/register') && !path.startsWith('/preview/')) {
        localStorage.removeItem('briefready_token');
        localStorage.removeItem('briefready_user');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
