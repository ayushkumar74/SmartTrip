import axios from 'axios';

/**
 * Resolves the API base URL.
 * - Defaults to '/api/v1' in both development (via Vite /api proxy) and production
 *   same-origin reverse-proxy deployments unless an explicit non-localhost URL is set.
 */
export function getApiBaseUrl() {
  const envUrl = import.meta.env.VITE_API_URL;
  if (typeof envUrl === 'string' && envUrl.trim().length > 0) {
    const trimmed = envUrl.trim();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(trimmed)) {
      return '/api/v1';
    }
    return trimmed;
  }
  return '/api/v1';
}

const api = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true, // Crucial for sending/receiving HTTP-only cookies
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;
