import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { HomeView } from '../../src/views/HomeView.js';
import AppState from '../../src/state/AppState.js';

beforeEach(() => {
  AppState._reset();
  document.body.innerHTML = '<div id="app"></div>';
});

afterEach(() => {
  HomeView.unmount();
});

function container() {
  return document.getElementById('app');
}

describe('HomeView', () => {
  it('renders the QWatch heading', () => {
    HomeView.mount(container());
    expect(document.querySelector('h1').textContent).toBe('QWatch');
  });

  it('shows "Not connected" when disconnected', () => {
    HomeView.mount(container());
    expect(document.querySelector('.device-name').textContent).toContain('Not connected');
  });

  it('shows device name when connected', () => {
    AppState.set({ bleStatus: 'connected', device: { name: 'QWatch-01', id: 'x' } });
    HomeView.mount(container());
    expect(document.querySelector('.device-name').textContent).toContain('QWatch-01');
  });

  it('disables Send Time and Send Weather when disconnected', () => {
    HomeView.mount(container());
    expect(document.getElementById('send-time-btn').disabled).toBe(true);
    expect(document.getElementById('send-weather-btn').disabled).toBe(true);
  });

  it('enables Send buttons when connected', () => {
    AppState.set({ bleStatus: 'connected', device: { name: 'Q', id: 'x' } });
    HomeView.mount(container());
    expect(document.getElementById('send-time-btn').disabled).toBe(false);
    expect(document.getElementById('send-weather-btn').disabled).toBe(false);
  });

  it('hides connect button when connected', () => {
    AppState.set({ bleStatus: 'connected', device: { name: 'Q', id: 'x' } });
    HomeView.mount(container());
    expect(document.getElementById('connect-btn').style.display).toBe('none');
  });

  it('shows connect button when disconnected', () => {
    HomeView.mount(container());
    expect(document.getElementById('connect-btn').style.display).toBe('');
  });

  it('shows battery percentage', () => {
    AppState.set({ battery: 72 });
    HomeView.mount(container());
    expect(document.querySelector('.battery-slot').textContent).toContain('72%');
  });

  it('shows WiFi connected status', () => {
    AppState.set({ wifiConnected: true });
    HomeView.mount(container());
    expect(document.querySelector('.status-banner').textContent).toContain('Connected');
  });

  it('calls syncTime when Send Time button is clicked', async () => {
    const syncTime = vi.fn().mockResolvedValue(undefined);
    HomeView.syncService = { syncTime, syncWeather: vi.fn() };
    AppState.set({ bleStatus: 'connected', device: { name: 'Q', id: 'x' } });
    HomeView.mount(container());
    document.getElementById('send-time-btn').click();
    await vi.waitFor(() => expect(syncTime).toHaveBeenCalled());
  });

  it('updates reactively when state changes', () => {
    HomeView.mount(container());
    expect(document.querySelector('.device-name').textContent).toContain('Not connected');
    AppState.set({ bleStatus: 'connected', device: { name: 'Reactive', id: 'x' } });
    expect(document.querySelector('.device-name').textContent).toContain('Reactive');
  });
});
