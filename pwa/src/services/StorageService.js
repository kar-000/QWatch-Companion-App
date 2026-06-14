/**
 * Thin localStorage facade for persisting QWatch app data.
 * All keys are prefixed with "qwatch." to avoid collisions.
 */

const KEYS = {
  settings: 'qwatch.settings',
  weatherCache: 'qwatch.weatherCache',
  steps: 'qwatch.steps',
};

const DEFAULT_SETTINGS = {
  clockMode: 'digital',
  watchFace: 'Neon Digital',
  stepCounter: true,
  lastSsid: '',
};

function load(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota exceeded — silently skip
  }
}

const StorageService = {
  /**
   * Loads settings, merging with defaults for any missing keys.
   * @returns {{ clockMode: string, watchFace: string, stepCounter: boolean, lastSsid: string }}
   */
  getSettings() {
    return { ...DEFAULT_SETTINGS, ...(load(KEYS.settings) ?? {}) };
  },

  /**
   * Persists settings.
   * @param {object} settings
   */
  saveSettings(settings) {
    save(KEYS.settings, settings);
  },

  /**
   * Returns cached weather data and when it was fetched, or null.
   * @returns {{ data: object, fetchedAt: number }|null}
   */
  getWeatherCache() {
    return load(KEYS.weatherCache);
  },

  /**
   * Saves weather data alongside a timestamp.
   * @param {{ tempC: number, wmoCode: number, utcOffsetSeconds: number }} data
   */
  saveWeatherCache(data) {
    save(KEYS.weatherCache, { data, fetchedAt: Date.now() });
  },

  /**
   * Returns the persisted decoded step history.
   * @returns {Array<{ date: string, steps: number }>}
   */
  getSteps() {
    return load(KEYS.steps) ?? [];
  },

  /**
   * Persists decoded step history.
   * @param {Array<{ date: string, steps: number }>} entries
   */
  saveSteps(entries) {
    save(KEYS.steps, entries);
  },
};

export default StorageService;
