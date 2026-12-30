import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'JobTrack',
  },
  timeout: 15000,
});

// Broadcast auth expiration so AuthContext can cleanly clear session state
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthProbe =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/me');

    if (status === 401 && !isAuthProbe) {
      window.dispatchEvent(new CustomEvent('jobtrack:unauthorized'));
    }

    return Promise.reject(error);
  }
);

export default api;
