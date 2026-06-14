import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { StepsView, dayLabel, drawStepsChart } from '../../src/views/StepsView.js';
import AppState from '../../src/state/AppState.js';

// JSDOM has no canvas support — stub getContext
beforeEach(() => {
  HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    set fillStyle(_) {},
    set font(_) {},
    set textAlign(_) {},
  });
  AppState._reset();
  document.body.innerHTML = '<div id="app"></div>';
});

afterEach(() => {
  StepsView.unmount();
  vi.restoreAllMocks();
});

function container() { return document.getElementById('app'); }

describe('dayLabel', () => {
  it('converts 2024-01-01 (Monday) to Mon', () => {
    expect(dayLabel('2024-01-01')).toBe('Mon');
  });
  it('converts 2024-01-07 (Sunday) to Sun', () => {
    expect(dayLabel('2024-01-07')).toBe('Sun');
  });
  it('converts 2024-01-06 (Saturday) to Sat', () => {
    expect(dayLabel('2024-01-06')).toBe('Sat');
  });
});

describe('StepsView rendering', () => {
  it('shows empty message when no steps', () => {
    AppState.set({ steps: [] });
    StepsView.mount(container());
    expect(document.querySelector('.empty-msg').style.display).toBe('');
    expect(document.querySelector('.steps-canvas').style.display).toBe('none');
  });

  it('shows canvas when steps are present', () => {
    AppState.set({ steps: [{ date: '2024-01-01', steps: 5000 }] });
    StepsView.mount(container());
    expect(document.querySelector('.steps-canvas').style.display).toBe('');
    expect(document.querySelector('.empty-msg').style.display).toBe('none');
  });

  it('updates when AppState steps change', () => {
    StepsView.mount(container());
    expect(document.querySelector('.empty-msg').style.display).toBe('');
    AppState.set({ steps: [{ date: '2024-01-02', steps: 3000 }] });
    expect(document.querySelector('.steps-canvas').style.display).toBe('');
  });
});

describe('drawStepsChart', () => {
  it('does not throw with a valid entry', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 200;
    expect(() => drawStepsChart(canvas, [{ date: '2024-01-01', steps: 1000 }])).not.toThrow();
  });

  it('does nothing with empty entries array', () => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    drawStepsChart(canvas, []);
    expect(ctx.fillRect).not.toHaveBeenCalled();
  });
});
