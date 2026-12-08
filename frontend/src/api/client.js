import axios from 'axios';

/**
 * Central axios instance — every page talks to the backend through this file.
 * - baseURL comes from .env (VITE_API_URL), never hardcoded.
 * - Request interceptor attaches the JWT automatically.
 * - Response interceptor handles 401 (expired/invalid token) globally.
 * - A response interceptor also records request latency for the Task 2
 *   performance measurements (console.table on the My Parcels page).
 */

export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const client = axios.create({
  baseURL: API_BASE,
  timeout: 8000,
  headers: { 'Content-Type': 'application/json' },
});

// --- latency measurement (Task 2: measured performance) ---------------
const timings = [];

export function recordTiming(label, method, url, ms, status) {
  timings.push({ label, method, url, ms, status, at: new Date().toISOString() });
  // eslint-disable-next-line no-console
  console.debug(`[perf] ${label} ${method} ${url} -> ${status} in ${ms.toFixed(1)} ms`);
}

export function getTimings(label) {
  return label ? timings.filter((t) => t.label === label) : [...timings];
}

export function clearTimings() {
  timings.length = 0;
}

// attach a start timestamp to every request
client.interceptors.request.use((config) => {
  config.metadata = { start: performance.now() };
  const token = localStorage.getItem('swiftparcel_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (res) => {
    const ms = performance.now() - res.config.metadata.start;
    recordTiming('request', res.config.method, res.config.url, ms, res.status);
    return res;
  },
  (err) => {
    if (err.config?.metadata) {
      const ms = performance.now() - err.config.metadata.start;
      recordTiming('request-failed', err.config.method, err.config.url, ms, err.response?.status ?? 0);
    }

    // Global 401: token expired or invalid — clear session and bounce to login.
    if (err.response?.status === 401) {
      localStorage.removeItem('swiftparcel_token');
      localStorage.removeItem('swiftparcel_user');
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }

    // Normalise the error so pages always show a readable message.
    let message = 'Network error. Please try again.';
    if (err.code === 'ECONNABORTED') message = 'Request timed out. Please try again.';
    else if (err.response?.data?.message) message = err.response.data.message;
    else if (err.response?.status === 409) message = err.response.data.message || 'Conflict.';
    return Promise.reject(new Error(message));
  }
);

export default client;
