# QWatch PWA — Developer Guide

## Prerequisites

- **Node.js 20+** (`node --version` should be ≥ 20)
- **Chrome or Edge** (for manual BLE testing and E2E tests)
- **A QWatch device** (for end-to-end hardware testing)

---

## Project Setup

```bash
cd QWatch-Companion-App/pwa
npm install
```

---

## NPM Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start Vite dev server at `http://localhost:5173` |
| `npm run build` | Build optimised PWA into `dist/` |
| `npm run preview` | Serve the `dist/` build locally |
| `npm run test` | Run unit + integration tests (Vitest) |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run tests and generate coverage report in `coverage/` |
| `npm run test:e2e` | Run E2E tests with Playwright |
| `npm run test:e2e:ui` | Run E2E tests with Playwright's interactive UI |

---

## HTTPS Requirement

Web Bluetooth requires a **secure context** — either:
- `localhost` (development — Vite dev server qualifies)
- A domain served over **HTTPS** (production)

If you test on a real device over your LAN, you must set up HTTPS (e.g., with a self-signed cert or use [mkcert](https://mkcert.dev/)). Plain HTTP over `192.168.x.x` will not grant BLE access.

---

## Running E2E Tests

E2E tests use Playwright with Chrome's experimental Web Bluetooth flags. The `playwright.config.js` sets these automatically.

```bash
# Install Playwright browsers (first time only)
npx playwright install chromium

# Run E2E tests
npm run test:e2e

# Run with UI (shows browser)
npm run test:e2e:ui
```

The E2E tests use Chrome DevTools Protocol (`BluetoothEmulation`) to inject fake BLE devices. This avoids needing real hardware in CI. However, for full integration testing, connect a physical QWatch.

---

## Coverage Report

```bash
npm run test:coverage
# HTML report: coverage/index.html
```

The 90% threshold (lines, functions, branches) is enforced — the build exits non-zero if coverage falls below it.

**Coverage scope:** `src/**/*.js` only.

**Excluded from threshold:**
- `public/sw-custom.js` — service worker runs in a separate context that V8 cannot instrument
- `src/index.html` — markup, not logic

If you add a new module in `src/`, add corresponding tests before merging.

---

## Adding a New Watch Face

1. In the firmware, add the face name to `watch_faces.cpp`.
2. In the PWA, update `src/ble/constants.js`:
   ```js
   export const WATCH_FACES = {
     digital: [..., 'My New Face'],   // or analogue
   };
   ```
3. No other code changes are needed — `SettingsView` reads from `WATCH_FACES` dynamically.
4. Update `docs/ble-protocol.md` and `docs/usage.md` with the new face name.

---

## Adding a New BLE Characteristic

1. Add the UUID to `src/ble/constants.js` in the `CHARS` object.
2. Add encode/decode functions to `src/ble/protocol.js` (keep them pure).
3. Add unit tests in `tests/unit/ble/protocol.test.js`.
4. Use `bleManager.readCharacteristic()` / `writeCharacteristic()` / `onNotify()` in your view or service.
5. Update `docs/ble-protocol.md`.

---

## Deploying

The PWA is a static site. After `npm run build`, the `dist/` folder can be served from any static host.

### GitHub Pages

```bash
npm run build
# Push dist/ to the gh-pages branch, or use a GitHub Action
```

The site **must** be served over HTTPS. GitHub Pages handles this automatically.

### Netlify

Connect the repo. Set build command to `npm run build` and publish directory to `dist`.

### Local HTTPS (for testing on a real phone)

```bash
npm install -g mkcert
mkcert -install
mkcert localhost 192.168.x.x  # your LAN IP
# Then update vite.config.js to use the generated cert files
```

### Self-hosted

Any web server that can serve static files over HTTPS works (nginx, Caddy, etc.).

---

## Project Structure

See [architecture.md](./architecture.md) for the module dependency graph and data flow diagrams.

## BLE Protocol

See [ble-protocol.md](./ble-protocol.md) for the complete characteristic reference.

## User Guide

See [usage.md](./usage.md) for the end-user guide including troubleshooting.
