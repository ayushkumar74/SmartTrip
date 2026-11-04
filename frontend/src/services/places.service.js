/**
 * SmartTrip Places Service
 * Proxies all places/routes requests through SmartTrip backend.
 * Never calls Google APIs directly from the browser.
 */
import api from './api';
import { matchAirports } from '../data/airportsIndex';

// Bounded in-memory client cache for place/airport searches
const clientSearchCache = new Map();
const MAX_CLIENT_CACHE_ENTRIES = 120;
const CLIENT_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function getClientCachedResult(key) {
  const entry = clientSearchCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    clientSearchCache.delete(key);
    return null;
  }
  return entry.data;
}

function setClientCachedResult(key, data) {
  if (clientSearchCache.size >= MAX_CLIENT_CACHE_ENTRIES) {
    const oldest = clientSearchCache.keys().next().value;
    if (oldest) clientSearchCache.delete(oldest);
  }
  clientSearchCache.set(key, {
    data,
    expiresAt: Date.now() + CLIENT_CACHE_TTL,
  });
}

export const placesService = {
  /**
   * Synchronously match query against local curated airport index (0ms response).
   */
  matchLocalAirports(query, limit = 15) {
    return matchAirports(query, limit);
  },

  /**
   * Synchronously check client cache for instantaneous autocomplete display.
   */
  getCachedPlaces(query, type = 'all') {
    const clean = String(query || '').trim().toUpperCase();
    if (!clean || clean.length < 1) return null;
    return getClientCachedResult(`${type}:${clean}`);
  },

  /**
   * Search places by text query.
   * @param {string} query - Search text (e.g., "Paris", "DEL")
   * @param {'all'|'city'|'airport'} type - Filter type
   * @param {object} options - { recordHistory, signal }
   * @returns {Promise<{results: Array, source: string}>}
   */
  async searchPlaces(query, type = 'all', options = {}) {
    const clean = String(query || '').trim().toUpperCase();
    const cacheKey = `${type}:${clean}`;

    // Return cached results if available
    const cached = getClientCachedResult(cacheKey);
    if (cached) {
      return cached;
    }

    const params = new URLSearchParams({ q: query });
    if (type !== 'all') params.append('type', type);
    if (options.recordHistory) params.append('recordHistory', 'true');

    const res = await api.get(`/places/search?${params}`, {
      signal: options.signal,
    });
    const data = res.data.data; // { results, source }

    if (data && Array.isArray(data.results)) {
      setClientCachedResult(cacheKey, data);
    }

    return data;
  },

  /**
   * Get details for a specific place.
   * @param {string} placeId - SmartTrip or Google place ID
   */
  async getPlaceDetails(placeId) {
    const res = await api.get(`/places/${encodeURIComponent(placeId)}`);
    return res.data.data.place;
  },

  /**
   * Compute a route between two locations.
   * @param {string} origin
   * @param {string} destination
   * @param {'DRIVE'|'WALK'|'TRANSIT'|'BICYCLE'} mode
   */
  async getRoute(origin, destination, mode = 'DRIVE') {
    const params = new URLSearchParams({ origin, destination, mode });
    const res = await api.get(`/places/route?${params}`);
    return res.data.data.route;
  },

  /**
   * Get provider status (whether Google API is configured).
   */
  async getStatus() {
    const res = await api.get('/places/status');
    return res.data.data;
  }
};
