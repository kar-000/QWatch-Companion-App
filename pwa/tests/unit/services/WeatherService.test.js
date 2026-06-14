import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import WeatherService from '../../../src/services/WeatherService.js';
import StorageService from '../../../src/services/StorageService.js';
import { createGeolocationMock } from '../../mocks/geolocation.js';
import { createFetchMock } from '../../mocks/fetch.js';

const GOOD_RESPONSE = {
  current: { temperature_2m: 22.4, weather_code: 3 },
  utc_offset_seconds: -18000,
};

function makeLocalStorage() {
  const store = new Map();
  return {
    getItem: (k) => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

beforeEach(() => {
  vi.stubGlobal('localStorage', makeLocalStorage());
  vi.stubGlobal('navigator', {
    geolocation: createGeolocationMock({ latitude: 40.7, longitude: -74.0 }),
  });
  vi.stubGlobal('fetch', createFetchMock(GOOD_RESPONSE));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('WeatherService.fetchWeather', () => {
  it('returns tempC, wmoCode, utcOffsetSeconds on success', async () => {
    const result = await WeatherService.fetchWeather();
    expect(result.tempC).toBe(22); // rounded
    expect(result.wmoCode).toBe(3);
    expect(result.utcOffsetSeconds).toBe(-18000);
  });

  it('calls Open-Meteo with latitude and longitude', async () => {
    await WeatherService.fetchWeather();
    const url = fetch.mock.calls[0][0];
    expect(url).toContain('latitude=40.7');
    expect(url).toContain('longitude=-74');
    expect(url).toContain('current=temperature_2m,weather_code');
    expect(url).toContain('timezone=auto');
  });

  it('returns cached data within 30 minutes without calling fetch', async () => {
    await WeatherService.fetchWeather(); // populate cache
    const fetchCallCount = fetch.mock.calls.length;
    await WeatherService.fetchWeather(); // should use cache
    expect(fetch.mock.calls.length).toBe(fetchCallCount); // no new call
  });

  it('re-fetches after cache expires', async () => {
    vi.spyOn(Date, 'now')
      .mockReturnValueOnce(0)         // fetchedAt when saving
      .mockReturnValue(31 * 60 * 1000); // now > 30 min later
    StorageService.saveWeatherCache({ tempC: 10, wmoCode: 0, utcOffsetSeconds: 0 });
    await WeatherService.fetchWeather();
    expect(fetch).toHaveBeenCalled();
  });

  it('throws when geolocation is denied', async () => {
    vi.stubGlobal('navigator', {
      geolocation: createGeolocationMock(new Error('User denied')),
    });
    await expect(WeatherService.fetchWeather()).rejects.toThrow('Geolocation denied');
  });

  it('throws on API error response', async () => {
    vi.stubGlobal('fetch', createFetchMock({}, 500));
    await expect(WeatherService.fetchWeather()).rejects.toThrow('Weather API error: 500');
  });

  it('throws on network failure', async () => {
    vi.stubGlobal('fetch', createFetchMock(new Error('Network error')));
    await expect(WeatherService.fetchWeather()).rejects.toThrow();
  });
});
