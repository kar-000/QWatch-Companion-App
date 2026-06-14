/**
 * QWatch PWA — entry point.
 * Wires together BLE, sync service, views, router, and service worker registration.
 */

import BleManager from './ble/BleManager.js';
import { decodeSteps, decodeBattery, decodeStatus, decodeSettings } from './ble/protocol.js';
import SyncService from './services/SyncService.js';
import StorageService from './services/StorageService.js';
import AppState from './state/AppState.js';
import Router from './router.js';
import { mountNavBar } from './components/NavBar.js';
import { ConnectView } from './views/ConnectView.js';
import { HomeView } from './views/HomeView.js';
import { WiFiView } from './views/WiFiView.js';
import { StepsView } from './views/StepsView.js';
import { SettingsView } from './views/SettingsView.js';

const bleManager = new BleManager();

// Wire views to BLE manager and sync service
ConnectView.bleManager = bleManager;
WiFiView.bleManager = bleManager;
SettingsView.bleManager = bleManager;
HomeView.syncService = SyncService;

// Load persisted settings into state
AppState.set({ settings: StorageService.getSettings() });
AppState.set({ steps: StorageService.getSteps() });

// BLE event handlers
bleManager.on('connected', (device) => {
  AppState.set({ bleStatus: 'connected', device, error: null });

  // Read initial data from watch
  bleManager.readCharacteristic('battery')
    .then(dv => AppState.set({ battery: decodeBattery(dv) }))
    .catch(() => {});

  bleManager.readCharacteristic('steps')
    .then(dv => {
      const steps = decodeSteps(dv);
      AppState.set({ steps });
      StorageService.saveSteps(steps);
    })
    .catch(() => {});

  bleManager.readCharacteristic('settings')
    .then(dv => {
      const settings = decodeSettings(dv);
      AppState.set({ settings });
      StorageService.saveSettings(settings);
    })
    .catch(() => {});

  SyncService.start(bleManager);
  Router.go('#home');
});

bleManager.on('disconnected', () => {
  AppState.set({ bleStatus: 'disconnected', battery: null, wifiConnected: false, ntpSynced: false });
  SyncService.stop();
});

bleManager.on('error', (err) => {
  AppState.set({ error: err.message });
});

// Notification handlers
bleManager.onNotify('battery', (dv) => {
  AppState.set({ battery: decodeBattery(dv) });
});

bleManager.onNotify('status', (dv) => {
  const { wifiConnected, ntpSynced } = decodeStatus(dv);
  AppState.set({ wifiConnected, ntpSynced });
});

// Mount nav bar
mountNavBar(document.getElementById('nav-root'));

// Set up routes and start router
Router.init(document.getElementById('app'), {
  '#/':         HomeView,
  '#home':      HomeView,
  '#/steps':    StepsView,
  '#/wifi':     WiFiView,
  '#/settings': SettingsView,
  '#/connect':  ConnectView,
});

// Register service worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
