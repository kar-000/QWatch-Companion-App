/**
 * Fetches current weather from Open-Meteo using the device's GPS location.
 * Results are cached in StorageService for 30 minutes.
 */

import StorageService from './StorageService.js';

const CACHE_TTL_MS = 30 * 60 * 1000;
const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';

/**
 * Returns current location as { latitude, longitude }.
 * @returns {Promise<{ latitude: number, longitude: number }>}
 */
function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      (err) => reject(new Error(`Geolocation denied: ${err.message}`)),
      { timeout: 10000 }
    );
  });
}

const WeatherService = {
  /**
   * Fetches weather data, using cache if fresh (< 30 min old).
   * @returns {Promise<{ tempC: number, wmoCode: number, utcOffsetSeconds: number }>}
   */
  async fetchWeather() {
    const cached = StorageService.getWeatherCache();
    if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
      return cached.data;
    }

    const { latitude, longitude } = await getCurrentPosition();
    const url = `${OPEN_METEO_URL}?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&timezone=auto`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Weather API error: ${response.status}`);
    const json = await response.json();

    const data = {
      tempC: Math.round(json.current.temperature_2m),
      wmoCode: json.current.weather_code,
      utcOffsetSeconds: json.utc_offset_seconds,
    };
    StorageService.saveWeatherCache(data);
    return data;
  },
};

export default WeatherService;
