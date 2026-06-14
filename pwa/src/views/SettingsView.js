import { el, $ } from '../utils/dom.js';
import { encodeSettings, decodeSettings } from '../ble/protocol.js';
import { WATCH_FACES } from '../ble/constants.js';
import StorageService from '../services/StorageService.js';
import AppState from '../state/AppState.js';

/**
 * SettingsView — manage clock mode, watch face, and step counter.
 * Reads current settings from the watch on first connect, then writes on change.
 */
export const SettingsView = {
  bleManager: null,
  _container: null,

  async mount(container) {
    this._container = container;
    const view = el('div', { className: 'view settings-view' });

    const state = AppState.get();
    const settings = { ...state.settings };

    // Try to read live settings from the watch
    if (state.bleStatus === 'connected') {
      try {
        const dv = await SettingsView.bleManager.readCharacteristic('settings');
        const live = decodeSettings(dv);
        Object.assign(settings, live);
        AppState.set({ settings: { ...settings } });
      } catch { /* use AppState defaults */ }
    }

    const modeSelect = el('select', { id: 'clock-mode', className: 'select' });
    for (const mode of ['digital', 'analogue']) {
      const opt = el('option', { value: mode }, mode.charAt(0).toUpperCase() + mode.slice(1));
      if (mode === settings.clockMode) opt.selected = true;
      modeSelect.append(opt);
    }

    const faceSelect = el('select', { id: 'watch-face', className: 'select' });

    function populateFaces(mode) {
      faceSelect.innerHTML = '';
      for (const face of WATCH_FACES[mode]) {
        const opt = el('option', { value: face }, face);
        if (face === settings.watchFace) opt.selected = true;
        faceSelect.append(opt);
      }
    }
    populateFaces(settings.clockMode);

    const stepToggle = el('input', {
      type: 'checkbox',
      id: 'step-counter',
      ...(settings.stepCounter ? { checked: 'checked' } : {}),
    });

    async function applySettings() {
      const newSettings = {
        clockMode: modeSelect.value,
        watchFace: faceSelect.value,
        stepCounter: stepToggle.checked,
      };
      AppState.set({ settings: newSettings });
      StorageService.saveSettings(newSettings);
      if (AppState.get().bleStatus === 'connected') {
        try {
          await SettingsView.bleManager.writeCharacteristic('settings', encodeSettings(newSettings));
        } catch { /* non-fatal */ }
      }
    }

    modeSelect.addEventListener('change', () => {
      populateFaces(modeSelect.value);
      applySettings();
    });
    faceSelect.addEventListener('change', applySettings);
    stepToggle.addEventListener('change', applySettings);

    view.append(
      el('h1', {}, 'Settings'),
      el('label', { for: 'clock-mode' }, 'Clock Mode'),
      modeSelect,
      el('label', { for: 'watch-face' }, 'Watch Face'),
      faceSelect,
      el('div', { className: 'toggle-row' },
        stepToggle,
        el('label', { for: 'step-counter' }, 'Enable Step Counter')
      )
    );
    container.append(view);
  },

  unmount() {},
};
