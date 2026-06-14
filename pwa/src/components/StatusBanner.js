import { el } from '../utils/dom.js';

/**
 * Creates a status banner showing WiFi and NTP sync state.
 * @param {{ wifiConnected: boolean, ntpSynced: boolean }} status
 * @returns {HTMLElement}
 */
export function createStatusBanner({ wifiConnected, ntpSynced }) {
  return el('div', { className: 'status-banner' },
    el('span', { className: `status-pill ${wifiConnected ? 'on' : 'off'}` },
      `📶 WiFi: ${wifiConnected ? 'Connected' : 'Offline'}`
    ),
    el('span', { className: `status-pill ${ntpSynced ? 'on' : 'off'}` },
      `🕐 NTP: ${ntpSynced ? 'Synced' : 'Not synced'}`
    )
  );
}
