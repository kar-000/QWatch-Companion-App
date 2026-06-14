/**
 * Manages the BLE connection lifecycle with the QWatch.
 * This is the only module that touches navigator.bluetooth.
 *
 * Connection state machine:
 *   disconnected → scanning → connecting → connected → disconnected
 *
 * Auto-reconnect on unexpected disconnect: exponential backoff, max 3 attempts.
 * Characteristics are re-fetched after every reconnect (GATT handles are invalidated).
 */

import { SERVICE_UUID, CHARS } from './constants.js';

const RECONNECT_BASE_DELAY_MS = 2000;
const MAX_RECONNECT_ATTEMPTS = 3;

class BleManager {
  constructor() {
    this._device = null;
    this._server = null;
    this._service = null;
    this._chars = {};
    this._listeners = {};
    this._manualDisconnect = false;
    this._reconnectAttempts = 0;
    this._reconnectTimer = null;
    this._notifyCallbacks = {};
  }

  /**
   * Returns whether the BLE connection is currently active.
   * @returns {boolean}
   */
  isConnected() {
    return this._server?.connected ?? false;
  }

  /**
   * Registers an event listener.
   * @param {'connected'|'disconnected'|'error'} event
   * @param {Function} callback
   */
  on(event, callback) {
    if (!this._listeners[event]) this._listeners[event] = [];
    this._listeners[event].push(callback);
  }

  _emit(event, data) {
    for (const fn of (this._listeners[event] ?? [])) fn(data);
  }

  /**
   * Opens the browser device picker and initiates a connection.
   * @throws If Web Bluetooth is unavailable or user cancels.
   */
  async scan() {
    this._manualDisconnect = false;
    this._device = await navigator.bluetooth.requestDevice({
      filters: [{ services: [SERVICE_UUID] }],
    });
    this._device.addEventListener('gattserverdisconnected', () => this._onUnexpectedDisconnect());
    await this._connect();
  }

  async _connect() {
    this._server = await this._device.gatt.connect();
    this._service = await this._server.getPrimaryService(SERVICE_UUID);
    // Cache all characteristic handles
    this._chars = {};
    for (const [name, uuid] of Object.entries(CHARS)) {
      this._chars[name] = await this._service.getCharacteristic(uuid);
    }
    // Subscribe to notify characteristics
    await this._subscribeNotifications();
    // Read current settings from watch to populate state
    this._reconnectAttempts = 0;
    this._emit('connected', { name: this._device.name, id: this._device.id });
  }

  async _subscribeNotifications() {
    await this._subscribeChar('battery');
    await this._subscribeChar('status');
  }

  async _subscribeChar(name) {
    const char = this._chars[name];
    if (!char) return;
    await char.startNotifications();
    // Remove old listener to avoid duplicates on reconnect
    if (this._notifyCallbacks[name]) {
      char.removeEventListener('characteristicvaluechanged', this._notifyCallbacks[name]);
    }
    const handler = (event) => {
      // In real browsers event.target.value is a DataView; in tests we use _value
      const dv = event.target._value ?? event.target.value;
      this._emit(`notify:${name}`, dv);
    };
    this._notifyCallbacks[name] = handler;
    char.addEventListener('characteristicvaluechanged', handler);
  }

  _onUnexpectedDisconnect() {
    if (this._manualDisconnect) return;
    this._server = null;
    this._service = null;
    this._chars = {};
    this._emit('disconnected', null);
    this._scheduleReconnect();
  }

  _scheduleReconnect() {
    if (this._reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      this._emit('error', new Error('Max reconnection attempts reached'));
      return;
    }
    const delay = RECONNECT_BASE_DELAY_MS * Math.pow(2, this._reconnectAttempts);
    this._reconnectAttempts++;
    this._reconnectTimer = setTimeout(async () => {
      try {
        await this._connect();
      } catch {
        this._scheduleReconnect();
      }
    }, delay);
  }

  /** Disconnects intentionally; suppresses auto-reconnect. */
  disconnect() {
    this._manualDisconnect = true;
    clearTimeout(this._reconnectTimer);
    if (this._server?.connected) {
      this._server.disconnect();
    }
    this._server = null;
    this._service = null;
    this._chars = {};
    this._emit('disconnected', null);
  }

  /**
   * Reads a characteristic value.
   * @param {string} name - Logical characteristic name from CHARS.
   * @returns {Promise<DataView>}
   */
  async readCharacteristic(name) {
    this._assertConnected(name);
    return this._chars[name].readValue();
  }

  /**
   * Writes data to a characteristic (write without response).
   * @param {string} name - Logical characteristic name.
   * @param {Uint8Array|ArrayBuffer} data
   */
  async writeCharacteristic(name, data) {
    this._assertConnected(name);
    const buf = data instanceof Uint8Array ? data.buffer : data;
    await this._chars[name].writeValue(buf);
  }

  /**
   * Registers a callback for characteristic notifications.
   * @param {'battery'|'status'} name
   * @param {(dataView: DataView) => void} callback
   */
  onNotify(name, callback) {
    this.on(`notify:${name}`, callback);
  }

  _assertConnected(name) {
    if (!this._chars[name]) throw new Error(`Not connected or characteristic "${name}" unavailable`);
  }
}

export default BleManager;
