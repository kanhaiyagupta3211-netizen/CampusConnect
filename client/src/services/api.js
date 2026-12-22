import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Attach JWT token automatically if present
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('campusconnect_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Notify app if token becomes invalid/expired
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem('campusconnect_token')) {
      const requestUrl = error.config?.url || '';
      if (!requestUrl.includes('/auth/login') && !requestUrl.includes('/auth/change-password')) {
        window.dispatchEvent(new CustomEvent('campusconnect:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export const extractErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  const serverMessage = error?.response?.data?.message;
  if (serverMessage) return serverMessage;

  if (error?.code === 'ECONNABORTED') {
    return 'Request timed out. Make sure the backend server and MongoDB are running.';
  }

  if (
    error?.message === 'Network Error' ||
    !error?.response ||
    [502, 503, 504].includes(error?.response?.status)
  ) {
    return 'Cannot reach the CampusConnect backend server. Start the backend (`npm --prefix server run dev`) and make sure MongoDB is configured in server/.env.';
  }

  if (error?.response?.status === 500) {
    return 'Server error (500). Make sure the backend server is running on port 5000 and check its terminal logs.';
  }

  return error?.message || fallback;
};

export default api;
