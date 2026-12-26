import axios from 'axios';

export const TOKEN_KEY = 'nexus_access_token';
export const UNAUTHORIZED_EVENT = 'nexus:unauthorized';

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/+$/, '') || 'http://localhost:8000';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isAuthCredentialEndpoint =
      requestUrl.includes('/user/login') || requestUrl.includes('/user/register');

    if (status === 401 && !isAuthCredentialEndpoint) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
    }

    return Promise.reject(error);
  }
);

/**
 * Extracts a human-readable message from FastAPI / Axios errors.
 */
export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const detail = error?.response?.data?.detail;

  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0];
    if (typeof first === 'string') return first;
    if (first?.msg) {
      const cleanedMsg = String(first.msg).replace(/^Value error,\s*/i, '');
      const field = Array.isArray(first.loc) ? first.loc[first.loc.length - 1] : null;
      if (
        field &&
        field !== 'body' &&
        !cleanedMsg.toLowerCase().startsWith(String(field).toLowerCase())
      ) {
        return `${field}: ${cleanedMsg}`;
      }
      return cleanedMsg;
    }
  }

  if (error?.code === 'ECONNABORTED') {
    return 'Request timed out. Please try again.';
  }

  if (!error?.response) {
    return 'Unable to reach the server. Check that the backend is running.';
  }

  return fallback;
}

export default apiClient;
