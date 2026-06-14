import { describe, it, expect, beforeEach, vi } from 'vitest';
import StorageService from '../../../src/services/StorageService.js';

// In-memory localStorage stub
function makeLocalStorage() {
  const store = new Map();
  return {
    getItem: (k) => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

let fakeStorage;

beforeEach(() => {
  fakeStorage = makeLocalStorage();
  vi.stubGlobal('localStorage', fakeStorage);
});

describe('StorageService.getSettings', () => {
  it('returns defaults when nothing is stored', () => {
    const s = StorageService.getSettings();
    expect(s.clockMode).toBe('digital');
    expect(s.watchFace).toBe('Neon Digital');
    expect(s.stepCounter).toBe(true);
    expect(s.lastSsid).toBe('');
  });

  it('merges stored values with defaults', () => {
    fakeStorage.setItem('qwatch.settings', JSON.stringify({ clockMode: 'analogue', watchFace: 'Stone' }));
    const s = StorageService.getSettings();
    expect(s.clockMode).toBe('analogue');
    expect(s.watchFace).toBe('Stone');
    expect(s.stepCounter).toBe(true); // default applied for missing key
  });
});

describe('StorageService.saveSettings', () => {
  it('persists settings and they are readable again', () => {
    StorageService.saveSettings({ clockMode: 'analogue', watchFace: 'Orbit', stepCounter: false, lastSsid: 'Home' });
    const s = StorageService.getSettings();
    expect(s.clockMode).toBe('analogue');
    expect(s.lastSsid).toBe('Home');
  });
});

describe('StorageService weather cache', () => {
  it('returns null when no cache exists', () => {
    expect(StorageService.getWeatherCache()).toBeNull();
  });

  it('saves and retrieves weather cache with timestamp', () => {
    const now = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(now);
    StorageService.saveWeatherCache({ tempC: 15, wmoCode: 3, utcOffsetSeconds: 3600 });
    const cache = StorageService.getWeatherCache();
    expect(cache.data.tempC).toBe(15);
    expect(cache.fetchedAt).toBe(now);
    vi.restoreAllMocks();
  });
});

describe('StorageService steps', () => {
  it('returns empty array when no steps stored', () => {
    expect(StorageService.getSteps()).toEqual([]);
  });

  it('saves and retrieves step entries', () => {
    const entries = [{ date: '2024-01-01', steps: 5000 }];
    StorageService.saveSteps(entries);
    expect(StorageService.getSteps()).toEqual(entries);
  });
});

describe('StorageService resilience', () => {
  it('returns defaults when localStorage contains invalid JSON', () => {
    fakeStorage.setItem('qwatch.settings', 'NOT_JSON');
    const s = StorageService.getSettings();
    expect(s.clockMode).toBe('digital');
  });
});
