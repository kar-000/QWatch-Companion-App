import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import BleManager from '../../src/ble/BleManager.js';
import { SERVICE_UUID, CHARS } from '../../src/ble/constants.js';
import { createBluetoothMock } from '../mocks/bluetooth.js';

let ble;
let btMock;

beforeEach(() => {
  vi.useFakeTimers();
  btMock = createBluetoothMock('QWatch-Test');
  vi.stubGlobal('navigator', { bluetooth: btMock });
  ble = new BleManager();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('scan and connect', () => {
  it('calls requestDevice with correct service UUID filter', async () => {
    await ble.scan();
    expect(btMock.requestDevice).toHaveBeenCalledWith({
      filters: [{ services: [SERVICE_UUID] }],
    });
  });

  it('emits "connected" with device name and id after connect', async () => {
    const events = [];
    ble.on('connected', (data) => events.push(data));
    await ble.scan();
    expect(events).toHaveLength(1);
    expect(events[0].name).toBe('QWatch-Test');
    expect(events[0].id).toBe('mock-device-id');
  });

  it('isConnected() returns true after connect', async () => {
    await ble.scan();
    expect(ble.isConnected()).toBe(true);
  });

  it('fetches all characteristics during connect', async () => {
    await ble.scan();
    const service = btMock._device.gatt._getService(SERVICE_UUID);
    // Every UUID in CHARS should have been fetched
    for (const uuid of Object.values(CHARS)) {
      expect(service._getChar(uuid)).toBeDefined();
    }
  });
});

describe('writeCharacteristic', () => {
  beforeEach(() => ble.scan());

  it('records write call on the correct characteristic', async () => {
    await ble.writeCharacteristic('wifiApply', new Uint8Array([0x01]));
    const service = btMock._device.gatt._getService(SERVICE_UUID);
    const char = service._getChar(CHARS.wifiApply);
    expect(char.writeCalls).toHaveLength(1);
    expect(char.writeCalls[0][0]).toBe(0x01);
  });

  it('throws when not connected', async () => {
    ble.disconnect();
    await expect(ble.writeCharacteristic('time', new Uint8Array(8))).rejects.toThrow();
  });
});

describe('readCharacteristic', () => {
  beforeEach(() => ble.scan());

  it('returns the DataView set on the mock', async () => {
    const service = btMock._device.gatt._getService(SERVICE_UUID);
    const char = service._getChar(CHARS.battery);
    const dv = new DataView(new Uint8Array([75]).buffer);
    char._setValue(dv);
    const result = await ble.readCharacteristic('battery');
    expect(result.getUint8(0)).toBe(75);
  });
});

describe('notifications', () => {
  beforeEach(() => ble.scan());

  it('delivers battery notification to onNotify callback', async () => {
    const received = [];
    ble.onNotify('battery', (dv) => received.push(dv.getUint8(0)));

    const service = btMock._device.gatt._getService(SERVICE_UUID);
    const char = service._getChar(CHARS.battery);
    char._emit(new DataView(new Uint8Array([88]).buffer));

    expect(received).toEqual([88]);
  });

  it('delivers status notification to onNotify callback', async () => {
    const received = [];
    ble.onNotify('status', (dv) => received.push({ wifi: dv.getUint8(0), ntp: dv.getUint8(1) }));

    const service = btMock._device.gatt._getService(SERVICE_UUID);
    const char = service._getChar(CHARS.status);
    char._emit(new DataView(new Uint8Array([1, 1]).buffer));

    expect(received[0]).toEqual({ wifi: 1, ntp: 1 });
  });
});

describe('manual disconnect', () => {
  beforeEach(() => ble.scan());

  it('emits "disconnected" on manual disconnect', async () => {
    const events = [];
    ble.on('disconnected', () => events.push(true));
    ble.disconnect();
    expect(events).toHaveLength(1);
  });

  it('isConnected() returns false after disconnect', async () => {
    ble.disconnect();
    expect(ble.isConnected()).toBe(false);
  });

  it('does NOT auto-reconnect after manual disconnect', async () => {
    const connectEvents = [];
    ble.on('connected', () => connectEvents.push(true));
    ble.disconnect();
    btMock._device._emitDisconnected();
    vi.advanceTimersByTime(10000);
    expect(connectEvents).toHaveLength(0);
  });
});

describe('auto-reconnect', () => {
  it('attempts reconnect after unexpected gattserverdisconnected', async () => {
    await ble.scan();
    const connectEvents = [];
    ble.on('connected', () => connectEvents.push(true));

    btMock._device._emitDisconnected();
    // First reconnect after 2 seconds
    await vi.advanceTimersByTimeAsync(2500);

    expect(connectEvents).toHaveLength(1);
  });

  it('emits "disconnected" immediately on unexpected drop', async () => {
    await ble.scan();
    const discEvents = [];
    ble.on('disconnected', () => discEvents.push(true));
    btMock._device._emitDisconnected();
    expect(discEvents).toHaveLength(1);
  });

  it('emits "error" after max reconnect attempts', async () => {
    await ble.scan();
    const errors = [];
    ble.on('error', (e) => errors.push(e));

    // Make reconnects always fail
    btMock._device.gatt.connect = vi.fn().mockRejectedValue(new Error('fail'));

    btMock._device._emitDisconnected();
    // Advance through all 3 attempts: 2s, 4s, 8s
    await vi.advanceTimersByTimeAsync(2500);
    await vi.advanceTimersByTimeAsync(4500);
    await vi.advanceTimersByTimeAsync(8500);
    await vi.advanceTimersByTimeAsync(1000);

    expect(errors.length).toBeGreaterThan(0);
  });
});
