import { el } from '../utils/dom.js';

/**
 * Returns a battery icon string based on percentage.
 * @param {number|null} pct
 */
function batteryIcon(pct) {
  if (pct === null) return '🔋';
  if (pct >= 80) return '🔋';
  if (pct >= 50) return '🔋';
  if (pct >= 20) return '🪫';
  return '🪫';
}

/**
 * Creates a battery indicator element.
 * @param {number|null} pct - Battery percentage or null if unknown.
 * @returns {HTMLElement}
 */
export function createBatteryIndicator(pct) {
  const label = pct !== null ? `${pct}%` : '--';
  return el('div', { className: 'battery-indicator', title: `Battery: ${label}` },
    el('span', { className: 'battery-icon' }, batteryIcon(pct)),
    el('span', { className: 'battery-label' }, label)
  );
}
