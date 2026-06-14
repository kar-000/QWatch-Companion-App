import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { WiFiView } from '../../src/views/WiFiView.js';
import AppState from '../../src/state/AppState.js';

function makeLocalStorage() {
  const store = new Map();
  return {
    getItem: (k) => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

function makeBle() {
  return { writeCharacteristic: vi.fn().mockResolvedValue(undefined) };
}

beforeEach(() => {
  vi.stubGlobal('localStorage', makeLocalStorage());
  AppState._reset();
  document.body.innerHTML = '<div id="app"></div>';
});

afterEach(() => {
  vi.unstubAllGlobals();
  WiFiView.unmount();
});

function container() { return document.getElementById('app'); }

describe('WiFiView', () => {
  it('renders SSID and password inputs', () => {
    WiFiView.bleManager = makeBle();
    WiFiView.mount(container());
    expect(document.getElementById('ssid-input')).not.toBeNull();
    expect(document.getElementById('password-input')).not.toBeNull();
  });

  it('shows error when SSID is empty and Send is clicked', async () => {
    WiFiView.bleManager = makeBle();
    AppState.set({ bleStatus: 'connected' });
    WiFiView.mount(container());
    document.getElementById('send-wifi-btn').click();
    await vi.waitFor(() =>
      expect(document.querySelector('.feedback').textContent).toContain('SSID is required')
    );
  });

  it('shows error when not connected', async () => {
    WiFiView.bleManager = makeBle();
    WiFiView.mount(container());
    document.getElementById('ssid-input').value = 'MyNet';
    document.getElementById('send-wifi-btn').click();
    await vi.waitFor(() =>
      expect(document.querySelector('.feedback').textContent).toContain('Not connected')
    );
  });

  it('sends SSID, password, and apply byte in order', async () => {
    const ble = makeBle();
    WiFiView.bleManager = ble;
    AppState.set({ bleStatus: 'connected' });
    WiFiView.mount(container());

    document.getElementById('ssid-input').value = 'TestNet';
    document.getElementById('password-input').value = 'pass123';
    document.getElementById('send-wifi-btn').click();

    await vi.waitFor(() => expect(ble.writeCharacteristic).toHaveBeenCalledTimes(3));

    const calls = ble.writeCharacteristic.mock.calls;
    expect(calls[0][0]).toBe('wifiSsid');
    expect(new TextDecoder().decode(calls[0][1])).toBe('TestNet');
    expect(calls[1][0]).toBe('wifiPassword');
    expect(new TextDecoder().decode(calls[1][1])).toBe('pass123');
    expect(calls[2][0]).toBe('wifiApply');
    expect(calls[2][1][0]).toBe(0x01);
  });

  it('shows success message after sending', async () => {
    WiFiView.bleManager = makeBle();
    AppState.set({ bleStatus: 'connected' });
    WiFiView.mount(container());
    document.getElementById('ssid-input').value = 'Net';
    document.getElementById('send-wifi-btn').click();
    await vi.waitFor(() =>
      expect(document.querySelector('.feedback').textContent).toContain('sent')
    );
  });

  it('toggles password visibility', () => {
    WiFiView.bleManager = makeBle();
    WiFiView.mount(container());
    const pwInput = document.getElementById('password-input');
    const toggleBtn = document.querySelector('.btn-icon');
    expect(pwInput.type).toBe('password');
    toggleBtn.click();
    expect(pwInput.type).toBe('text');
    toggleBtn.click();
    expect(pwInput.type).toBe('password');
  });
});
