import axios from 'axios';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json',
  },
});

client.interceptors.request.use(
  (config) => {
    try {
      const raw = localStorage.getItem('user_session');
      if (raw) {
        const session = JSON.parse(raw);
        if (session?.token) {
          config.headers.Authorization = `Bearer ${session.token}`;
        }
      }
    } catch {
      // Malformed session data — ignore and proceed without auth header
    }
    return config;
  },
  (error) => Promise.reject(error),
);

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url ?? '';
      const isAuthEndpoint = requestUrl.includes('/api/v1/auth/');

      if (!isAuthEndpoint) {
        localStorage.removeItem('user_session');
        window.location.href = '/login';
      }
      // Auth endpoint 401 (e.g. bad credentials) — let the caller handle it
      return Promise.reject(error);
    }

    // Normalize error response for other status codes
    const normalized = {
      status: error.response?.status ?? 0,
      message:
        error.response?.data?.error ??
        error.response?.data?.message ??
        error.message ??
        'An unexpected error occurred',
      fields: error.response?.data?.fields ?? null,
      data: error.response?.data ?? null,
    };

    return Promise.reject(normalized);
  },
);

export default client;
