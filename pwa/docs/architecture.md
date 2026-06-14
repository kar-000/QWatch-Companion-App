# QWatch PWA — Architecture

## Module Dependency Graph

```
main.js
 ├── ble/BleManager.js ──────── ble/constants.js
 │                               ble/protocol.js (pure)
 ├── services/SyncService.js ── services/WeatherService.js
 │                               services/StorageService.js
 ├── state/AppState.js          (no deps — standalone pub/sub)
 ├── router.js                  (no deps)
 ├── components/NavBar.js ───── state/AppState.js
 │                               router.js
 │                               utils/dom.js
 └── views/
      ├── ConnectView.js ─────── ble/BleManager.js, AppState, utils/dom, components/UnsupportedBanner
      ├── HomeView.js ─────────── AppState, SyncService, router, utils/dom, components/{Battery,Status}
      ├── WiFiView.js ─────────── ble/protocol, StorageService, AppState, utils/dom
      ├── StepsView.js ────────── AppState, utils/dom
      └── SettingsView.js ─────── ble/{protocol,constants}, StorageService, AppState, utils/dom
```

## Data Flow

```
QWatch BLE Device
      │
      │  GATT notifications / reads / writes
      ▼
BleManager.js           (only file that touches navigator.bluetooth)
      │
      │  emits 'connected', 'disconnected', 'error', 'notify:battery', 'notify:status'
      ▼
main.js                 (wires BLE events → AppState updates + SyncService start/stop)
      │
      ▼
AppState.js             (pub/sub state store)
      │
      │  subscribe() → callback on every state change
      ▼
Views / Components      (re-render affected DOM subtrees)
```

## BLE Connection State Machine

```
         scan()
disconnected ──────────────────► scanning
      ▲                              │
      │                  requestDevice resolves
      │                              │
      │  disconnect() /              ▼
      │  max retries hit         connecting
      │                              │
      │  gattserverdisconnected      │  GATT connect + service + chars cached
      │◄─────────────────────────────┤
      │                              ▼
      │◄──────────────────────── connected
             disconnect()
```

Auto-reconnect on unexpected drop: exponential backoff (2s, 4s, 8s), max 3 attempts.
Manual disconnect suppresses auto-reconnect.
All GATT characteristic handles are re-fetched after every reconnect (they are invalidated).

## Background Sync Timeline

```
t=0                         t=5min           t=10min       t=30min
│── connect ──► SyncService.start() ──────────────────────────────►
│                │
│                ├── syncTime() ──────────────────► syncTime() ─────►
│                │
│                └── syncWeather() ──────────────────────────────────► syncWeather()
```

Sync runs in `setInterval` in the page context. Service workers cannot access Web Bluetooth,
so background sync (when page is suspended) is a platform limitation, not a design gap.

## Tech Stack Decision Log

| Decision | Choice | Alternative considered | Reason |
|---|---|---|---|
| Framework | Vanilla JS | Preact, Svelte | 5 screens, BLE/DOM calls need no virtual DOM, zero upgrade risk |
| State | Custom pub/sub (30 LOC) | Redux, Zustand | No need for selectors, middleware, or devtools for this scope |
| Chart | Canvas (50 LOC) | Chart.js, Recharts | Avoid ~200KB dependency for one bar chart |
| Build | Vite + vite-plugin-pwa | Webpack + Workbox | ESM native, fast, tight Workbox integration |
| Tests | Vitest + JSDOM | Jest | Shares Vite config, vi.stubGlobal for BLE mock, fake timers built-in |
| E2E | Playwright | Cypress | Chrome CDP access for BLE fake adapter, better multi-browser |
| Docs | JSDoc + Markdown | TypeDoc, Storybook | Low overhead, no build step, stays close to source |
