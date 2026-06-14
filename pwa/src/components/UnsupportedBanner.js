import { el } from '../utils/dom.js';

/**
 * Renders a browser compatibility warning when Web Bluetooth is unavailable.
 * @param {HTMLElement} container
 */
export function renderUnsupportedBanner(container) {
  container.append(
    el('div', { className: 'unsupported-banner' },
      el('div', { className: 'unsupported-icon' }, '⚠️'),
      el('h2', {}, 'Browser Not Supported'),
      el('p', {},
        'Web Bluetooth is not available in this browser. ' +
        'This app requires Chrome or Edge on Android or desktop.'
      ),
      el('p', {},
        'iOS Safari does not support Web Bluetooth. ' +
        'On iPhone or iPad, the QWatch companion app is not available as a PWA — ' +
        'please use the native Flutter app instead.'
      ),
      el('p', {},
        'Firefox does not support Web Bluetooth regardless of platform.'
      )
    )
  );
}
