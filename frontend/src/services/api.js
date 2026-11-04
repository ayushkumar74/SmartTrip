import axios from 'axios';

/**
 * Resolves the API base URL.
 * - In development: defaults to 'http://localhost:5000/api/v1' if not overridden.
 * - In production: defaults to '/api/v1' for same-origin reverse-proxy deployment
 *   or uses the configured HTTPS URL. Never defaults to localhost in production.
 */
export function getApiBaseUrl() {
  const envUrl = import.meta.env.VITE_API_URL;
  if (typeof envUrl === 'string' && envUrl.trim().length > 0) {
    const trimmed = envUrl.trim();
    if (import.meta.env.PROD && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(trimmed)) {
      return '/api/v1';
    }
    return trimmed;
  }
  return import.meta.env.DEV ? 'http://localhost:5000/api/v1' : '/api/v1';
}

const api = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true, // Crucial for sending/receiving HTTP-only cookies
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
