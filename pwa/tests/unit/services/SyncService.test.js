import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import SyncService from '../../../src/services/SyncService.js';
import WeatherService from '../../../src/services/WeatherService.js';

function makeMockBle(connected = true) {
  return {
    isConnected: () => connected,
    writeCharacteristic: vi.fn().mockResolvedValue(undefined),
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(WeatherService, 'fetchWeather').mockResolvedValue({
    tempC: 20,
    wmoCode: 1,
    utcOffsetSeconds: 0,
  });
});

afterEach(() => {
  SyncService.stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('SyncService.syncTime', () => {
  it('writes 8 bytes to the time characteristic', async () => {
    const ble = makeMockBle();
    SyncService._bleManager = ble;
    await SyncService.syncTime();
    expect(ble.writeCharacteristic).toHaveBeenCalledWith('time', expect.anything());
    const payload = ble.writeCharacteristic.mock.calls[0][1];
    expect(payload.byteLength ?? payload.length).toBe(8);
  });

  it('skips when not connected', async () => {
    const ble = makeMockBle(false);
    SyncService._bleManager = ble;
    await SyncService.syncTime();
    expect(ble.writeCharacteristic).not.toHaveBeenCalled();
  });

  it('skips when bleManager is null', async () => {
    SyncService._bleManager = null;
    await expect(SyncService.syncTime()).resolves.toBeUndefined();
  });
});

describe('SyncService.syncWeather', () => {
  it('fetches weather and writes it to the weather characteristic', async () => {
    const ble = makeMockBle();
    SyncService._bleManager = ble;
    await SyncService.syncWeather();
    expect(WeatherService.fetchWeather).toHaveBeenCalled();
    expect(ble.writeCharacteristic).toHaveBeenCalledWith('weather', expect.anything());
    const payload = ble.writeCharacteristic.mock.calls[0][1];
    // Verify it's a valid weather JSON payload
    const json = JSON.parse(new TextDecoder().decode(payload));
    expect(json).toHaveProperty('t');
    expect(json).toHaveProperty('c');
  });

  it('skips when not connected', async () => {
    const ble = makeMockBle(false);
    SyncService._bleManager = ble;
    await SyncService.syncWeather();
    expect(ble.writeCharacteristic).not.toHaveBeenCalled();
  });

  it('does not throw when weather fetch fails', async () => {
    const ble = makeMockBle();
    SyncService._bleManager = ble;
    vi.spyOn(WeatherService, 'fetchWeather').mockRejectedValue(new Error('Network error'));
    await expect(SyncService.syncWeather()).resolves.toBeUndefined();
  });
});

describe('SyncService.start / stop', () => {
  it('syncs time immediately on start', async () => {
    const ble = makeMockBle();
    SyncService.start(ble);
    await Promise.resolve(); await Promise.resolve();
    expect(ble.writeCharacteristic).toHaveBeenCalledWith('time', expect.anything());
  });

  it('syncs time again after 5 minutes', async () => {
    const ble = makeMockBle();
    SyncService.start(ble);
    await Promise.resolve(); await Promise.resolve();
    const callsBefore = ble.writeCharacteristic.mock.calls.filter(c => c[0] === 'time').length;
    await vi.advanceTimersByTimeAsync(5 * 60 * 1000 + 100);
    const callsAfter = ble.writeCharacteristic.mock.calls.filter(c => c[0] === 'time').length;
    expect(callsAfter).toBeGreaterThan(callsBefore);
  });

  it('syncs weather again after 30 minutes', async () => {
    const ble = makeMockBle();
    SyncService.start(ble);
    await Promise.resolve(); await Promise.resolve();
    const callsBefore = WeatherService.fetchWeather.mock.calls.length;
    await vi.advanceTimersByTimeAsync(30 * 60 * 1000 + 100);
    await Promise.resolve(); await Promise.resolve();
    expect(WeatherService.fetchWeather.mock.calls.length).toBeGreaterThan(callsBefore);
  });

  it('stop() prevents further syncs', async () => {
    const ble = makeMockBle();
    SyncService.start(ble);
    await Promise.resolve(); await Promise.resolve();
    SyncService.stop();
    const callsAfterStop = ble.writeCharacteristic.mock.calls.length;
    await vi.advanceTimersByTimeAsync(10 * 60 * 1000);
    expect(ble.writeCharacteristic.mock.calls.length).toBe(callsAfterStop);
  });
});
