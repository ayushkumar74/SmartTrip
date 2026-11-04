import { weatherService } from './weather.service.js';
import { sendSuccess, sendError } from '../../utils/apiResponse.js';

export const weatherController = {
  /**
   * GET /api/v1/weather?lat=12.34&lng=56.78
   */
  async getWeather(req, res) {
    try {
      const { lat, lng } = req.query;
      
      if (!lat || !lng) {
        return sendError(res, 400, 'Latitude (lat) and longitude (lng) are required');
      }

      const weather = await weatherService.getWeather(lat, lng);
      return sendSuccess(res, 200, 'Weather retrieved successfully', { weather });
    } catch (err) {
      console.error('[Weather Controller Error]:', err.message);
      return sendError(res, 500, 'Failed to fetch weather data');
    }
  }
};
