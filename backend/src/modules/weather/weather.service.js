import fetch from 'node-fetch';

const SEASONAL_CLIMATE_PROFILES = [
  { name: 'New Delhi', lat: 28.6139, lng: 77.209, tempC: 21, minC: 11, maxC: 24, wind: 9, condition: 'Mainly clear' },
  { name: 'Mumbai', lat: 19.076, lng: 72.8777, tempC: 29, minC: 22, maxC: 32, wind: 14, condition: 'Clear sky' },
  { name: 'Bengaluru', lat: 12.9716, lng: 77.5946, tempC: 24, minC: 17, maxC: 27, wind: 11, condition: 'Partly cloudy' },
  { name: 'Hyderabad', lat: 17.385, lng: 78.4867, tempC: 26, minC: 17, maxC: 29, wind: 10, condition: 'Mainly clear' },
  { name: 'Chennai', lat: 13.0827, lng: 80.2707, tempC: 28, minC: 23, maxC: 31, wind: 15, condition: 'Partly cloudy' },
  { name: 'Kolkata', lat: 22.5726, lng: 88.3639, tempC: 25, minC: 16, maxC: 28, wind: 8, condition: 'Mainly clear' },
  { name: 'Goa', lat: 15.2993, lng: 74.124, tempC: 29, minC: 22, maxC: 32, wind: 13, condition: 'Clear sky' },
  { name: 'Jaipur', lat: 26.9124, lng: 75.7873, tempC: 22, minC: 11, maxC: 26, wind: 9, condition: 'Clear sky' },
  { name: 'Srinagar', lat: 34.0837, lng: 74.7973, tempC: 6, minC: -1, maxC: 10, wind: 7, condition: 'Partly cloudy' },
  { name: 'Kochi', lat: 9.9312, lng: 76.2673, tempC: 29, minC: 24, maxC: 32, wind: 11, condition: 'Partly cloudy' },
  { name: 'Dubai', lat: 25.2048, lng: 55.2708, tempC: 25, minC: 18, maxC: 28, wind: 14, condition: 'Clear sky' },
  { name: 'Singapore', lat: 1.3521, lng: 103.8198, tempC: 29, minC: 25, maxC: 31, wind: 12, condition: 'Partly cloudy' },
  { name: 'Bangkok', lat: 13.7563, lng: 100.5018, tempC: 30, minC: 24, maxC: 33, wind: 10, condition: 'Mainly clear' },
  { name: 'London', lat: 51.5074, lng: -0.1278, tempC: 8, minC: 4, maxC: 10, wind: 18, condition: 'Overcast' },
  { name: 'Paris', lat: 48.8566, lng: 2.3522, tempC: 7, minC: 3, maxC: 9, wind: 15, condition: 'Partly cloudy' },
];

export const weatherService = {
  /**
   * Get weather forecast for coordinates.
   * Uses Open-Meteo when reachable; falls back to an explicitly labelled
   * seasonal baseline estimate when external APIs are unavailable.
   */
  async getWeather(lat, lng) {
    const numLat = Number(lat);
    const numLng = Number(lng);
    if (!Number.isFinite(numLat) || !Number.isFinite(numLng)) {
      throw new Error('Latitude and longitude are required for weather');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${numLat}&longitude=${numLng}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode&timezone=auto`;
      const res = await fetch(url, { signal: controller.signal });

      if (!res.ok) {
        throw new Error(`Open-Meteo API error: ${res.statusText}`);
      }

      const data = await res.json();
      return this._normalize(data);
    } catch (error) {
      console.warn('[Weather Service Fallback]:', error.message);
      return this._demoFallback(numLat, numLng);
    } finally {
      clearTimeout(timeoutId);
    }
  },

  _demoFallback(lat, lng) {
    let nearest = SEASONAL_CLIMATE_PROFILES[0];
    let bestDist = Infinity;
    for (const profile of SEASONAL_CLIMATE_PROFILES) {
      const dist = ((profile.lat - lat) ** 2) + ((profile.lng - lng) ** 2);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = profile;
      }
    }

    const today = new Date();
    const forecast = Array.from({ length: 5 }, (_, idx) => {
      const d = new Date(today);
      d.setUTCDate(d.getUTCDate() + idx);
      const delta = idx % 2 === 0 ? 0 : 1;
      return {
        date: d.toISOString().slice(0, 10),
        maxTemp: nearest.maxC + delta,
        minTemp: nearest.minC + delta,
        precipitation: nearest.condition === 'Overcast' ? 1.2 : 0,
        condition: nearest.condition,
      };
    });

    return {
      coordinates: { lat, lng },
      current: {
        temperature: nearest.tempC,
        windSpeed: nearest.wind,
        condition: nearest.condition,
        time: new Date().toISOString(),
      },
      forecast,
      source: 'demo-seasonal-estimate',
      isLive: false,
      isDemo: true,
      disclaimer: 'Estimated seasonal baseline (live weather API unavailable)',
    };
  },

  _normalize(data) {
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
      source: 'open-meteo',
      isLive: true,
      isDemo: false,
    };
  }
};
