/**
 * Manages background time and weather synchronisation to the QWatch.
 * Intervals live in the page context — BLE sync only works while page is active.
 * (Service workers cannot access the Web Bluetooth API.)
 */

import { encodeTime, encodeWeather } from '../ble/protocol.js';
import WeatherService from './WeatherService.js';

const TIME_INTERVAL_MS = 5 * 60 * 1000;
const WEATHER_INTERVAL_MS = 30 * 60 * 1000;

const SyncService = {
  _bleManager: null,
  _timeTimer: null,
  _weatherTimer: null,

  /**
   * Starts periodic sync. Performs an immediate sync on start.
   * @param {import('../ble/BleManager.js').default} bleManager
   */
  start(bleManager) {
    this._bleManager = bleManager;
    this.syncTime();
    this.syncWeather();
    this._timeTimer = setInterval(() => this.syncTime(), TIME_INTERVAL_MS);
    this._weatherTimer = setInterval(() => this.syncWeather(), WEATHER_INTERVAL_MS);
  },

  /** Clears all sync intervals. */
  stop() {
    clearInterval(this._timeTimer);
    clearInterval(this._weatherTimer);
    this._timeTimer = null;
    this._weatherTimer = null;
    this._bleManager = null;
  },

  /**
   * Sends current time + UTC offset to the watch.
   * Silently skips if BLE is not connected.
   */
  async syncTime() {
    if (!this._bleManager?.isConnected()) return;
    const unixTimestamp = Math.floor(Date.now() / 1000);
    // JS getTimezoneOffset() returns minutes West (negative of seconds East)
    const utcOffsetSeconds = new Date().getTimezoneOffset() * -60;
    const payload = encodeTime(unixTimestamp, utcOffsetSeconds);
    await this._bleManager.writeCharacteristic('time', payload);
  },

  /**
   * Fetches weather and sends it to the watch.
   * Silently skips if BLE is not connected or weather fetch fails.
   */
  async syncWeather() {
    if (!this._bleManager?.isConnected()) return;
    try {
      const { tempC, wmoCode, utcOffsetSeconds } = await WeatherService.fetchWeather();
      const payload = encodeWeather(tempC, wmoCode, utcOffsetSeconds);
      await this._bleManager.writeCharacteristic('weather', payload);
    } catch {
      // Weather failures are non-fatal
    }
  },
};

export default SyncService;
