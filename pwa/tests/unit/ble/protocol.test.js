import { describe, it, expect } from 'vitest';
import {
  encodeTime,
  encodeWeather,
  encodeSettings,
  encodeWifi,
  decodeSteps,
  decodeBattery,
  decodeStatus,
  decodeSettings,
} from '../../../src/ble/protocol.js';

// Helper to build a DataView from a Uint8Array
function dv(arr) {
  return new DataView(new Uint8Array(arr).buffer);
}

// Helper to build a 15-byte step entry
function makeStepEntry(dateStr, steps) {
  const buf = new Uint8Array(15);
  for (let i = 0; i < dateStr.length && i < 11; i++) {
    buf[i] = dateStr.charCodeAt(i);
  }
  const view = new DataView(buf.buffer);
  view.setUint32(11, steps, true);
  return buf;
}

describe('encodeTime', () => {
  it('produces 8 bytes with correct uint32 LE timestamp and int32 LE offset', () => {
    const result = encodeTime(1700000000, -18000);
    expect(result).toHaveLength(8);
    const view = new DataView(result.buffer);
    expect(view.getUint32(0, true)).toBe(1700000000);
    expect(view.getInt32(4, true)).toBe(-18000);
  });

  it('handles zero values', () => {
    const result = encodeTime(0, 0);
    const view = new DataView(result.buffer);
    expect(view.getUint32(0, true)).toBe(0);
    expect(view.getInt32(4, true)).toBe(0);
  });

  it('handles positive UTC offset', () => {
    const result = encodeTime(1700000000, 3600);
    const view = new DataView(result.buffer);
    expect(view.getInt32(4, true)).toBe(3600);
  });

  it('floors fractional timestamps', () => {
    const result = encodeTime(1700000000.9, 0);
    const view = new DataView(result.buffer);
    expect(view.getUint32(0, true)).toBe(1700000000);
  });
});

describe('encodeWeather', () => {
  it('produces UTF-8 JSON with keys t, c, o', () => {
    const result = encodeWeather(22, 3, -18000);
    const json = JSON.parse(new TextDecoder().decode(result));
    expect(json).toEqual({ t: 22, c: 3, o: -18000 });
  });

  it('uses exact key names t, c, o (firmware-required)', () => {
    const result = encodeWeather(0, 0, 0);
    const text = new TextDecoder().decode(result);
    expect(text).toContain('"t"');
    expect(text).toContain('"c"');
    expect(text).toContain('"o"');
    expect(text).not.toContain('"temp"');
    expect(text).not.toContain('"code"');
    expect(text).not.toContain('"offset"');
  });

  it('handles negative temperature', () => {
    const result = encodeWeather(-10, 71, 0);
    const json = JSON.parse(new TextDecoder().decode(result));
    expect(json.t).toBe(-10);
  });
});

describe('encodeSettings', () => {
  it('round-trips settings correctly', () => {
    const settings = { clockMode: 'digital', watchFace: 'Neon Digital', stepCounter: true };
    const result = encodeSettings(settings);
    const parsed = JSON.parse(new TextDecoder().decode(result));
    expect(parsed).toEqual(settings);
  });

  it('preserves exact watch face name casing', () => {
    const result = encodeSettings({ clockMode: 'analogue', watchFace: 'Neon Analogue', stepCounter: false });
    const text = new TextDecoder().decode(result);
    expect(text).toContain('"Neon Analogue"');
  });
});

describe('encodeWifi', () => {
  it('encodes SSID, password, and apply byte', () => {
    const { ssid, password, apply } = encodeWifi('MyNetwork', 'secret123');
    expect(new TextDecoder().decode(ssid)).toBe('MyNetwork');
    expect(new TextDecoder().decode(password)).toBe('secret123');
    expect(apply).toEqual(new Uint8Array([0x01]));
  });

  it('handles empty strings', () => {
    const { ssid, password } = encodeWifi('', '');
    expect(ssid).toHaveLength(0);
    expect(password).toHaveLength(0);
  });

  it('apply is always 0x01', () => {
    const { apply } = encodeWifi('x', 'y');
    expect(apply[0]).toBe(0x01);
  });
});

describe('decodeSteps', () => {
  it('decodes a single 15-byte entry', () => {
    const entry = makeStepEntry('2024-01-15', 1234);
    const result = decodeSteps(new DataView(entry.buffer));
    expect(result).toHaveLength(1);
    expect(result[0].date).toBe('2024-01-15');
    expect(result[0].steps).toBe(1234);
  });

  it('decodes 7 entries (105 bytes)', () => {
    const parts = [];
    for (let i = 1; i <= 7; i++) {
      parts.push(makeStepEntry(`2024-01-0${i}`, i * 100));
    }
    const buf = new Uint8Array(105);
    let offset = 0;
    for (const part of parts) {
      buf.set(part, offset);
      offset += 15;
    }
    const result = decodeSteps(new DataView(buf.buffer));
    expect(result).toHaveLength(7);
    expect(result[0].steps).toBe(100);
    expect(result[6].steps).toBe(700);
  });

  it('handles empty payload', () => {
    const result = decodeSteps(new DataView(new ArrayBuffer(0)));
    expect(result).toEqual([]);
  });

  it('handles partial trailing bytes (ignores incomplete entry)', () => {
    const buf = new Uint8Array(17); // 15 valid + 2 extra
    const entry = makeStepEntry('2024-01-01', 500);
    buf.set(entry, 0);
    const result = decodeSteps(new DataView(buf.buffer));
    expect(result).toHaveLength(1);
  });

  it('truncates date at null byte', () => {
    const entry = makeStepEntry('2024-01-1', 10); // 9 chars, rest is \0
    const result = decodeSteps(new DataView(entry.buffer));
    expect(result[0].date).toBe('2024-01-1');
  });

  it('handles max uint32 step count', () => {
    const entry = makeStepEntry('2024-01-01', 0xFFFFFFFF);
    const result = decodeSteps(new DataView(entry.buffer));
    expect(result[0].steps).toBe(4294967295);
  });

  it('handles zero steps', () => {
    const entry = makeStepEntry('2024-01-01', 0);
    const result = decodeSteps(new DataView(entry.buffer));
    expect(result[0].steps).toBe(0);
  });
});

describe('decodeBattery', () => {
  it('returns 0 for byte 0', () => expect(decodeBattery(dv([0]))).toBe(0));
  it('returns 50 for byte 50', () => expect(decodeBattery(dv([50]))).toBe(50));
  it('returns 100 for byte 100', () => expect(decodeBattery(dv([100]))).toBe(100));
  it('returns raw byte value 255', () => expect(decodeBattery(dv([255]))).toBe(255));
});

describe('decodeStatus', () => {
  it('both false when [0,0]', () => {
    expect(decodeStatus(dv([0, 0]))).toEqual({ wifiConnected: false, ntpSynced: false });
  });
  it('wifiConnected true when [1,0]', () => {
    expect(decodeStatus(dv([1, 0]))).toEqual({ wifiConnected: true, ntpSynced: false });
  });
  it('ntpSynced true when [0,1]', () => {
    expect(decodeStatus(dv([0, 1]))).toEqual({ wifiConnected: false, ntpSynced: true });
  });
  it('both true when [1,1]', () => {
    expect(decodeStatus(dv([1, 1]))).toEqual({ wifiConnected: true, ntpSynced: true });
  });
});

describe('decodeSettings', () => {
  it('round-trips a settings object', () => {
    const original = { clockMode: 'analogue', watchFace: 'Stone', stepCounter: false };
    const encoded = new TextEncoder().encode(JSON.stringify(original));
    const result = decodeSettings(new DataView(encoded.buffer));
    expect(result).toEqual(original);
  });

  it('handles digital clock mode', () => {
    const encoded = new TextEncoder().encode(JSON.stringify({ clockMode: 'digital', watchFace: 'Puppy', stepCounter: true }));
    const result = decodeSettings(new DataView(encoded.buffer));
    expect(result.clockMode).toBe('digital');
    expect(result.watchFace).toBe('Puppy');
    expect(result.stepCounter).toBe(true);
  });
});
