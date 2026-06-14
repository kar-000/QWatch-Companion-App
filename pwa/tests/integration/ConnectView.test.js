import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ConnectView } from '../../src/views/ConnectView.js';
import AppState from '../../src/state/AppState.js';

function makeBle() {
  return { scan: vi.fn().mockResolvedValue(undefined) };
}

beforeEach(() => {
  AppState._reset();
  document.body.innerHTML = '<div id="app"></div>';
  ConnectView.bleManager = makeBle();
});

afterEach(() => {
  ConnectView.unmount();
  vi.unstubAllGlobals();
});

function container() { return document.getElementById('app'); }

describe('ConnectView — unsupported browser', () => {
  it('shows UnsupportedBanner when navigator.bluetooth is missing', () => {
    vi.stubGlobal('navigator', {});
    ConnectView.mount(container());
    expect(document.querySelector('.unsupported-banner')).not.toBeNull();
    expect(document.getElementById('scan-btn')).toBeNull();
  });
});

describe('ConnectView — supported browser', () => {
  beforeEach(() => {
    vi.stubGlobal('navigator', { bluetooth: {} });
  });

  it('shows scan button', () => {
    ConnectView.mount(container());
    expect(document.getElementById('scan-btn')).not.toBeNull();
  });

  it('does not show unsupported banner', () => {
    ConnectView.mount(container());
    expect(document.querySelector('.unsupported-banner')).toBeNull();
  });

  it('calls bleManager.scan() when scan button is clicked', async () => {
    ConnectView.mount(container());
    document.getElementById('scan-btn').click();
    await vi.waitFor(() => expect(ConnectView.bleManager.scan).toHaveBeenCalled());
  });

  it('disables scan button while scanning', async () => {
    let resolveScan;
    ConnectView.bleManager.scan = vi.fn().mockReturnValue(new Promise(r => { resolveScan = r; }));
    ConnectView.mount(container());
    document.getElementById('scan-btn').click();
    await Promise.resolve();
    expect(document.getElementById('scan-btn').disabled).toBe(true);
    resolveScan();
  });

  it('re-enables scan button if device not selected (NotFoundError)', async () => {
    ConnectView.bleManager.scan = vi.fn().mockRejectedValue(
      Object.assign(new Error('not found'), { name: 'NotFoundError' })
    );
    ConnectView.mount(container());
    document.getElementById('scan-btn').click();
    // Flush promise microtasks for the rejected scan to propagate through catch
    for (let i = 0; i < 10; i++) await Promise.resolve();
    expect(document.getElementById('scan-btn').disabled).toBe(false);
  });

  it('shows connected message when AppState becomes connected', async () => {
    ConnectView.mount(container());
    AppState.set({ bleStatus: 'connected', device: { name: 'MyWatch', id: 'x' } });
    await vi.waitFor(() =>
      document.querySelector('.connect-status').textContent.includes('MyWatch')
    );
  });
});
