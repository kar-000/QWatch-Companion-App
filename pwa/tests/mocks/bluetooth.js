/**
 * Class-based mock of the Web Bluetooth API GATT hierarchy.
 * Use vi.stubGlobal('navigator', { bluetooth: createBluetoothMock() }) in tests.
 */

export class MockBluetoothRemoteGATTCharacteristic extends EventTarget {
  constructor(uuid) {
    super();
    this.uuid = uuid;
    this.writeCalls = [];
    this._value = null;
    this._notifying = false;
  }

  async readValue() {
    if (this._value === null) throw new Error('No value set on mock characteristic');
    return this._value;
  }

  async writeValue(buffer) {
    this.writeCalls.push(new Uint8Array(buffer instanceof ArrayBuffer ? buffer : buffer.buffer));
  }

  async startNotifications() {
    this._notifying = true;
    return this;
  }

  async stopNotifications() {
    this._notifying = false;
    return this;
  }

  /** Test helper: fire a characteristicvaluechanged event with a DataView. */
  _emit(dataView) {
    this._value = dataView;
    // JSDOM automatically sets event.target to `this` when dispatchEvent is called
    this.dispatchEvent(new Event('characteristicvaluechanged'));
  }

  /** Set the value returned by readValue(). */
  _setValue(dataView) {
    this._value = dataView;
  }
}

export class MockBluetoothRemoteGATTService {
  constructor(uuid) {
    this.uuid = uuid;
    this._chars = new Map();
  }

  async getCharacteristic(uuid) {
    if (!this._chars.has(uuid)) {
      this._chars.set(uuid, new MockBluetoothRemoteGATTCharacteristic(uuid));
    }
    return this._chars.get(uuid);
  }

  /** Test helper: get characteristic mock by UUID for assertions. */
  _getChar(uuid) {
    return this._chars.get(uuid);
  }
}

export class MockBluetoothRemoteGATTServer {
  constructor(device) {
    this.device = device;
    this.connected = false;
    this._services = new Map();
  }

  async connect() {
    this.connected = true;
    return this;
  }

  disconnect() {
    this.connected = false;
  }

  async getPrimaryService(uuid) {
    if (!this._services.has(uuid)) {
      this._services.set(uuid, new MockBluetoothRemoteGATTService(uuid));
    }
    return this._services.get(uuid);
  }

  /** Test helper: get service mock by UUID. */
  _getService(uuid) {
    return this._services.get(uuid);
  }
}

export class MockBluetoothDevice extends EventTarget {
  constructor(name = 'QWatch') {
    super();
    this.id = 'mock-device-id';
    this.name = name;
    this.gatt = new MockBluetoothRemoteGATTServer(this);
  }

  /** Test helper: simulate gattserverdisconnected event. */
  _emitDisconnected() {
    this.dispatchEvent(new Event('gattserverdisconnected'));
  }
}

/**
 * Creates a mock navigator.bluetooth object.
 * @param {string} [deviceName='QWatch']
 * @returns {{ requestDevice: Function, _device: MockBluetoothDevice }}
 */
export function createBluetoothMock(deviceName = 'QWatch') {
  const device = new MockBluetoothDevice(deviceName);
  return {
    _device: device,
    requestDevice: vi.fn().mockResolvedValue(device),
  };
}
