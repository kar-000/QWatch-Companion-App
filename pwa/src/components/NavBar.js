import { el } from '../utils/dom.js';
import AppState from '../state/AppState.js';
import Router from '../router.js';

const TABS = [
  { hash: '#/', label: 'Home', icon: '🏠' },
  { hash: '#/steps', label: 'Steps', icon: '👣' },
  { hash: '#/wifi', label: 'WiFi', icon: '📶' },
  { hash: '#/settings', label: 'Settings', icon: '⚙️' },
];

/**
 * Renders and manages the bottom navigation bar.
 * Returns an unmount function to clean up subscriptions.
 * @param {HTMLElement} container
 * @returns {{ unmount: () => void }}
 */
export function mountNavBar(container) {
  const nav = el('nav', { className: 'nav-bar', role: 'navigation' });

  function update(state) {
    nav.innerHTML = '';
    const isConnected = state.bleStatus === 'connected';
    for (const tab of TABS) {
      const active = window.location.hash === tab.hash || (!window.location.hash && tab.hash === '#/');
      const btn = el('button', {
        className: `nav-tab${active ? ' active' : ''}`,
        'aria-label': tab.label,
        onClick: () => Router.go(tab.hash),
      },
        el('span', { className: 'nav-icon' }, tab.icon),
        el('span', { className: 'nav-label' }, tab.label)
      );
      nav.append(btn);
    }
    // Connection status dot
    const dot = el('div', {
      className: `connection-dot ${isConnected ? 'connected' : 'disconnected'}`,
      title: isConnected ? `Connected: ${state.device?.name}` : 'Not connected',
    });
    nav.append(dot);
  }

  const unsub = AppState.subscribe(update);
  update(AppState.get());
  container.append(nav);

  return { unmount: () => { unsub(); nav.remove(); } };
}
