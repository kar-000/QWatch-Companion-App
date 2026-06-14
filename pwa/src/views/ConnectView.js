import { el } from '../utils/dom.js';
import { renderUnsupportedBanner } from '../components/UnsupportedBanner.js';
import AppState from '../state/AppState.js';

/**
 * ConnectView — shown when bleStatus is 'disconnected'.
 * Shows browser compatibility check, scan button, and device list.
 */
let _unsub = null;

export const ConnectView = {
  /**
   * @param {import('../ble/BleManager.js').default} bleManager
   */
  bleManager: null,

  mount(container) {
    if (!('bluetooth' in navigator)) {
      renderUnsupportedBanner(container);
      return;
    }

    const view = el('div', { className: 'view connect-view' });

    const title = el('h1', {}, 'Connect to QWatch');
    const status = el('p', { className: 'connect-status' }, '');
    const scanBtn = el('button', {
      className: 'btn-primary',
      id: 'scan-btn',
      onClick: async () => {
        scanBtn.disabled = true;
        status.textContent = 'Scanning…';
        try {
          await ConnectView.bleManager?.scan();
        } catch (e) {
          status.textContent = e.name === 'NotFoundError' ? 'No device selected.' : `Error: ${e.message}`;
          scanBtn.disabled = false;
        }
      },
    }, '🔍 Scan for QWatch');

    view.append(title, status, scanBtn);
    container.append(view);

    _unsub = AppState.subscribe((state) => {
      if (state.bleStatus === 'connected') {
        scanBtn.disabled = true;
        status.textContent = `Connected to ${state.device?.name}`;
      }
    });
  },

  unmount() {
    if (_unsub) { _unsub(); _unsub = null; }
  },
};
