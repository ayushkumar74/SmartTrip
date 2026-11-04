import fetch from 'node-fetch';

export const weatherService = {
  /**
   * Get weather forecast for coordinates
   */
  async getWeather(lat, lng) {
    if (!lat || !lng) throw new Error('Latitude and longitude are required for weather');

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode&timezone=auto`;
      const res = await fetch(url);

      if (!res.ok) {
        throw new Error(`Open-Meteo API error: ${res.statusText}`);
      }

      const data = await res.json();
      return this._normalize(data);
    } catch (error) {
      console.error('[Weather Service Error]:', error);
      throw error;
    }
  },

  _normalize(data) {
    // WMO Weather interpretation codes (WW)
    // https://open-meteo.com/en/docs
    const decodeWeather = (code) => {
      const codes = {
        0: 'Clear sky',
        1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
        45: 'Fog', 48: 'Depositing rime fog',
        51: 'Drizzle: Light', 53: 'Drizzle: Moderate', 55: 'Drizzle: Dense',
        61: 'Rain: Slight', 63: 'Rain: Moderate', 65: 'Rain: Heavy',
        71: 'Snow fall: Slight', 73: 'Snow fall: Moderate', 75: 'Snow fall: Heavy',
        77: 'Snow grains',
        80: 'Rain showers: Slight', 81: 'Rain showers: Moderate', 82: 'Rain showers: Violent',
        85: 'Snow showers slight', 86: 'Snow showers heavy',
        95: 'Thunderstorm: Slight or moderate',
        96: 'Thunderstorm with slight hail', 99: 'Thunderstorm with heavy hail',
      };
      return codes[code] || 'Unknown';
    };

    const current = data.current_weather || {};
    const daily = data.daily || {};

    const forecast = (daily.time || []).map((date, index) => ({
      date,
      maxTemp: daily.temperature_2m_max?.[index],
      minTemp: daily.temperature_2m_min?.[index],
      precipitation: daily.precipitation_sum?.[index],
      condition: decodeWeather(daily.weathercode?.[index])
    }));

    return {
      coordinates: { lat: data.latitude, lng: data.longitude },
      current: {
        temperature: current.temperature,
        windSpeed: current.windspeed,
        condition: decodeWeather(current.weathercode),
        time: current.time,
      },
      forecast,
      source: 'open-meteo'
    };
  }
};
