import { el } from '../utils/dom.js';
import AppState from '../state/AppState.js';

const DAY_ABBR = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Returns a 3-letter day abbreviation from a YYYY-MM-DD string.
 * @param {string} dateStr
 * @returns {string}
 */
export function dayLabel(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const day = new Date(y, m - 1, d).getDay();
  return DAY_ABBR[day] ?? dateStr;
}

/**
 * Draws a bar chart of step entries onto a canvas element.
 * @param {HTMLCanvasElement} canvas
 * @param {Array<{ date: string, steps: number }>} entries
 */
export function drawStepsChart(canvas, entries) {
  const ctx = canvas.getContext('2d');
  if (!ctx || entries.length === 0) return;

  const W = canvas.width;
  const H = canvas.height;
  const PAD = 30;
  const maxSteps = Math.max(...entries.map(e => e.steps), 1);
  const barW = (W - PAD * 2) / entries.length;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#4a90d9';

  entries.forEach((entry, i) => {
    const barH = ((entry.steps / maxSteps) * (H - PAD * 2));
    const x = PAD + i * barW + barW * 0.1;
    const y = H - PAD - barH;
    ctx.fillRect(x, y, barW * 0.8, barH);

    ctx.fillStyle = '#666';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(dayLabel(entry.date), x + barW * 0.4, H - 8);
    if (entry.steps > 0) {
      ctx.fillText(String(entry.steps), x + barW * 0.4, y - 4);
    }
    ctx.fillStyle = '#4a90d9';
  });
}

let _unsub = null;

export const StepsView = {
  mount(container) {
    const view = el('div', { className: 'view steps-view' });
    const heading = el('h1', {}, '7-Day Steps');
    const canvas = el('canvas', { width: '320', height: '200', className: 'steps-canvas' });
    const empty = el('p', { className: 'empty-msg', style: 'display:none' }, 'No step data yet.');

    view.append(heading, canvas, empty);
    container.append(view);

    function update(state) {
      if (!state.steps || state.steps.length === 0) {
        canvas.style.display = 'none';
        empty.style.display = '';
      } else {
        canvas.style.display = '';
        empty.style.display = 'none';
        drawStepsChart(canvas, state.steps);
      }
    }

    _unsub = AppState.subscribe(update);
    update(AppState.get());
  },

  unmount() {
    if (_unsub) { _unsub(); _unsub = null; }
  },
};
