import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SettingsView } from '../../src/views/SettingsView.js';
import AppState from '../../src/state/AppState.js';
import { WATCH_FACES } from '../../src/ble/constants.js';

function makeLocalStorage() {
  const store = new Map();
  return {
    getItem: (k) => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

function makeBle(settingsOverride) {
  const defaultSettings = { clockMode: 'digital', watchFace: 'Neon Digital', stepCounter: true };
  const merged = { ...defaultSettings, ...(settingsOverride ?? {}) };
  const encoded = new TextEncoder().encode(JSON.stringify(merged));
  return {
    readCharacteristic: vi.fn().mockResolvedValue(new DataView(encoded.buffer)),
    writeCharacteristic: vi.fn().mockResolvedValue(undefined),
  };
}

beforeEach(() => {
  vi.stubGlobal('localStorage', makeLocalStorage());
  AppState._reset();
  document.body.innerHTML = '<div id="app"></div>';
});

afterEach(() => {
  SettingsView.unmount();
  vi.unstubAllGlobals();
});

function container() { return document.getElementById('app'); }

describe('SettingsView', () => {
  it('renders clock mode select and watch face select', async () => {
    SettingsView.bleManager = makeBle();
    await SettingsView.mount(container());
    expect(document.getElementById('clock-mode')).not.toBeNull();
    expect(document.getElementById('watch-face')).not.toBeNull();
    expect(document.getElementById('step-counter')).not.toBeNull();
  });

  it('reads live settings from BLE when connected', async () => {
    AppState.set({ bleStatus: 'connected', device: { name: 'Q', id: 'x' } });
    SettingsView.bleManager = makeBle({ clockMode: 'analogue', watchFace: 'Stone', stepCounter: false });
    await SettingsView.mount(container());
    expect(document.getElementById('clock-mode').value).toBe('analogue');
    expect(document.getElementById('watch-face').value).toBe('Stone');
    expect(document.getElementById('step-counter').checked).toBe(false);
  });

  it('uses AppState settings when not connected', async () => {
    AppState.set({ settings: { clockMode: 'digital', watchFace: 'Puppy', stepCounter: true } });
    SettingsView.bleManager = { readCharacteristic: vi.fn(), writeCharacteristic: vi.fn() };
    await SettingsView.mount(container());
    expect(document.getElementById('clock-mode').value).toBe('digital');
  });

  it('repopulates face picker when clock mode changes', async () => {
    SettingsView.bleManager = makeBle();
    await SettingsView.mount(container());

    const modeSelect = document.getElementById('clock-mode');
    modeSelect.value = 'analogue';
    modeSelect.dispatchEvent(new Event('change'));

    await vi.waitFor(() => {
      const options = [...document.getElementById('watch-face').options].map(o => o.value);
      return WATCH_FACES.analogue.every(f => options.includes(f));
    });
  });

  it('writes settings to BLE when watch face changes', async () => {
    AppState.set({ bleStatus: 'connected', device: { name: 'Q', id: 'x' } });
    const ble = makeBle();
    SettingsView.bleManager = ble;
    await SettingsView.mount(container());

    const faceSelect = document.getElementById('watch-face');
    faceSelect.value = 'Brix Digital';
    faceSelect.dispatchEvent(new Event('change'));

    await vi.waitFor(() => expect(ble.writeCharacteristic).toHaveBeenCalledWith(
      'settings',
      expect.anything()
    ));
    const payload = ble.writeCharacteristic.mock.calls.at(-1)[1];
    const json = JSON.parse(new TextDecoder().decode(payload));
    expect(json.watchFace).toBe('Brix Digital');
  });

  it('does not write BLE when not connected', async () => {
    const ble = makeBle();
    SettingsView.bleManager = ble;
    await SettingsView.mount(container());

    document.getElementById('step-counter').click();
    await new Promise(r => setTimeout(r, 50));
    // No BLE write should happen (not connected)
    expect(ble.writeCharacteristic).not.toHaveBeenCalled();
  });

  it('digital mode shows correct face list', async () => {
    SettingsView.bleManager = makeBle({ clockMode: 'digital' });
    await SettingsView.mount(container());
    const options = [...document.getElementById('watch-face').options].map(o => o.value);
    expect(options).toEqual(WATCH_FACES.digital);
  });
});
