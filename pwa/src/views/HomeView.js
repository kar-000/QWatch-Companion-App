import { el } from '../utils/dom.js';
import { createBatteryIndicator } from '../components/BatteryIndicator.js';
import { createStatusBanner } from '../components/StatusBanner.js';
import AppState from '../state/AppState.js';
import Router from '../router.js';

/**
 * HomeView — main dashboard showing connection status and sync controls.
 */
let _unsub = null;

export const HomeView = {
  syncService: null,

  mount(container) {
    const view = el('div', { className: 'view home-view' });

    const deviceEl  = el('div', { className: 'device-name' });
    const batteryEl = el('div', { className: 'battery-slot' });
    const statusEl  = el('div', { className: 'status-slot' });

    const sendTimeBtn = el('button', {
      className: 'btn-secondary',
      id: 'send-time-btn',
      onClick: async () => {
        sendTimeBtn.disabled = true;
        await HomeView.syncService?.syncTime();
        sendTimeBtn.disabled = false;
      },
    }, '🕐 Send Time Now');

    const sendWeatherBtn = el('button', {
      className: 'btn-secondary',
      id: 'send-weather-btn',
      onClick: async () => {
        sendWeatherBtn.disabled = true;
        await HomeView.syncService?.syncWeather();
        sendWeatherBtn.disabled = false;
      },
    }, '🌤️ Send Weather Now');

    const connectBtn = el('button', {
      className: 'btn-primary',
      id: 'connect-btn',
      onClick: () => Router.go('#/'),
    }, '🔗 Connect Watch');

    view.append(
      el('h1', {}, 'QWatch'),
      deviceEl,
      batteryEl,
      statusEl,
      sendTimeBtn,
      sendWeatherBtn,
      connectBtn
    );
    container.append(view);

    function update(state) {
      const connected = state.bleStatus === 'connected';
      deviceEl.textContent = connected ? `Connected: ${state.device?.name}` : 'Not connected';
      batteryEl.replaceChildren(createBatteryIndicator(state.battery));
      statusEl.replaceChildren(createStatusBanner({ wifiConnected: state.wifiConnected, ntpSynced: state.ntpSynced }));
      sendTimeBtn.disabled = !connected;
      sendWeatherBtn.disabled = !connected;
      connectBtn.style.display = connected ? 'none' : '';
    }

    _unsub = AppState.subscribe(update);
    update(AppState.get());
  },

  unmount() {
    if (_unsub) { _unsub(); _unsub = null; }
  },
};
