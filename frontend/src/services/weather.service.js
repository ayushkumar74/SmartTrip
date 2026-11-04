import api from './api';

export const weatherService = {
  /**
   * Get weather for specific coordinates
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   * @returns {Promise<Object>} Weather details
   */
  async getWeather(lat, lng) {
    if (!lat || !lng) return null;
    const res = await api.get(`/weather?lat=${lat}&lng=${lng}`);
    return res.data.data.weather;
  }
};
