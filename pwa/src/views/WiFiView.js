import { el } from '../utils/dom.js';
import { encodeWifi } from '../ble/protocol.js';
import StorageService from '../services/StorageService.js';
import AppState from '../state/AppState.js';

/**
 * WiFiView — sends WiFi credentials to the watch via BLE.
 */
export const WiFiView = {
  bleManager: null,

  mount(container) {
    const settings = StorageService.getSettings();
    const view = el('div', { className: 'view wifi-view' });

    const ssidInput = el('input', {
      type: 'text',
      id: 'ssid-input',
      placeholder: 'Network name (SSID)',
      value: settings.lastSsid || '',
      autocomplete: 'off',
    });

    const pwInput = el('input', {
      type: 'password',
      id: 'password-input',
      placeholder: 'Password',
      autocomplete: 'current-password',
    });

    const toggleBtn = el('button', {
      className: 'btn-icon',
      type: 'button',
      'aria-label': 'Show/hide password',
      onClick: () => {
        const show = pwInput.type === 'password';
        pwInput.type = show ? 'text' : 'password';
        toggleBtn.textContent = show ? '🙈' : '👁️';
      },
    }, '👁️');

    const feedback = el('p', { className: 'feedback', role: 'status' });

    const sendBtn = el('button', {
      className: 'btn-primary',
      id: 'send-wifi-btn',
      type: 'button',
      onClick: async () => {
        const ssid = ssidInput.value.trim();
        if (!ssid) { feedback.textContent = 'SSID is required.'; return; }
        const state = AppState.get();
        if (state.bleStatus !== 'connected') {
          feedback.textContent = 'Not connected to watch.';
          return;
        }
        sendBtn.disabled = true;
        feedback.textContent = 'Sending…';
        try {
          const { ssid: ssidBytes, password, apply } = encodeWifi(ssid, pwInput.value);
          await WiFiView.bleManager.writeCharacteristic('wifiSsid', ssidBytes);
          await WiFiView.bleManager.writeCharacteristic('wifiPassword', password);
          await WiFiView.bleManager.writeCharacteristic('wifiApply', apply);
          StorageService.saveSettings({ ...StorageService.getSettings(), lastSsid: ssid });
          feedback.textContent = '✅ Credentials sent!';
        } catch (e) {
          feedback.textContent = `Error: ${e.message}`;
        } finally {
          sendBtn.disabled = false;
        }
      },
    }, '📤 Send to Watch');

    view.append(
      el('h1', {}, 'WiFi Setup'),
      el('label', { for: 'ssid-input' }, 'Network (SSID)'),
      ssidInput,
      el('label', { for: 'password-input' }, 'Password'),
      el('div', { className: 'password-row' }, pwInput, toggleBtn),
      sendBtn,
      feedback
    );
    container.append(view);
  },

  unmount() {},
};
