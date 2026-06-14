/**
 * Pure encode/decode functions for all QWatch BLE characteristics.
 * No side effects, no DOM, no BLE API calls.
 */

const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder();

/**
 * Encodes a Unix timestamp and UTC offset for the time characteristic.
 * @param {number} unixTimestamp - Seconds since epoch.
 * @param {number} utcOffsetSeconds - UTC offset in seconds (e.g. -18000 for UTC-5).
 * @returns {Uint8Array} 8 bytes: uint32 LE timestamp + int32 LE offset.
 */
export function encodeTime(unixTimestamp, utcOffsetSeconds) {
  const buf = new ArrayBuffer(8);
  const view = new DataView(buf);
  view.setUint32(0, Math.floor(unixTimestamp), true);
  view.setInt32(4, utcOffsetSeconds, true);
  return new Uint8Array(buf);
}

/**
 * Encodes weather data for the weather characteristic.
 * @param {number} tempC - Temperature in Celsius.
 * @param {number} wmoCode - WMO weather interpretation code.
 * @param {number} utcOffsetSeconds - UTC offset in seconds.
 * @returns {Uint8Array} UTF-8 encoded JSON with keys "t", "c", "o".
 */
export function encodeWeather(tempC, wmoCode, utcOffsetSeconds) {
  const json = JSON.stringify({ t: tempC, c: wmoCode, o: utcOffsetSeconds });
  return TEXT_ENCODER.encode(json);
}

/**
 * Encodes watch settings for the settings characteristic.
 * @param {{ clockMode: string, watchFace: string, stepCounter: boolean }} settings
 * @returns {Uint8Array} UTF-8 encoded JSON.
 */
export function encodeSettings(settings) {
  return TEXT_ENCODER.encode(JSON.stringify(settings));
}

/**
 * Encodes WiFi credentials into the three write payloads.
 * @param {string} ssid
 * @param {string} password
 * @returns {{ ssid: Uint8Array, password: Uint8Array, apply: Uint8Array }}
 */
export function encodeWifi(ssid, password) {
  return {
    ssid: TEXT_ENCODER.encode(ssid),
    password: TEXT_ENCODER.encode(password),
    apply: new Uint8Array([0x01]),
  };
}

/**
 * Decodes the 7-day step history binary payload.
 * Format: N × 15 bytes per entry — 11-byte null-padded ASCII date + uint32 LE step count.
 * @param {DataView} dataView
 * @returns {Array<{ date: string, steps: number }>}
 */
export function decodeSteps(dataView) {
  const entries = [];
  const byteLen = dataView.byteLength;
  for (let offset = 0; offset + 15 <= byteLen; offset += 15) {
    let date = '';
    for (let i = 0; i < 11; i++) {
      const ch = dataView.getUint8(offset + i);
      if (ch === 0) break;
      date += String.fromCharCode(ch);
    }
    const steps = dataView.getUint32(offset + 11, true);
    entries.push({ date, steps });
  }
  return entries;
}

/**
 * Decodes a battery level notification.
 * @param {DataView} dataView
 * @returns {number} Battery percentage 0–100.
 */
export function decodeBattery(dataView) {
  return dataView.getUint8(0);
}

/**
 * Decodes a status notification.
 * @param {DataView} dataView
 * @returns {{ wifiConnected: boolean, ntpSynced: boolean }}
 */
export function decodeStatus(dataView) {
  return {
    wifiConnected: dataView.getUint8(0) === 1,
    ntpSynced: dataView.getUint8(1) === 1,
  };
}

/**
 * Decodes the settings characteristic value.
 * @param {DataView} dataView
 * @returns {{ clockMode: string, watchFace: string, stepCounter: boolean }}
 */
export function decodeSettings(dataView) {
  const json = TEXT_DECODER.decode(dataView.buffer.slice(dataView.byteOffset, dataView.byteOffset + dataView.byteLength));
  return JSON.parse(json);
}
