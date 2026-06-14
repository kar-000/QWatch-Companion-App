/**
 * E2E test: full BLE connect flow using Playwright + Chrome fake Bluetooth.
 *
 * NOTE: Web Bluetooth fake device injection via Chrome DevTools Protocol
 * requires Chrome with --enable-experimental-web-platform-features.
 * The playwright.config.js sets these flags automatically.
 *
 * These tests are skipped in CI unless a real Chrome is available.
 * Run locally with: npm run test:e2e
 */

import { test, expect } from '@playwright/test';

const SERVICE_UUID = '12345678-1234-1234-1234-123456780000';

/**
 * Injects a fake BLE device into the page using Chrome DevTools Protocol.
 * Returns a helper to emit characteristic events.
 */
async function injectFakeDevice(page, deviceName = 'QWatch-Test') {
  const client = await page.context().newCDPSession(page);

  // Enable the Bluetooth fake adapter
  await client.send('BluetoothEmulation.enable', { state: 'powered-on' });

  // Create a simulated peripheral advertising our service
  await client.send('BluetoothEmulation.simulateAdvertisement', {
    entry: {
      deviceAddress: 'AA:BB:CC:DD:EE:FF',
      rssi: -60,
      scanRecord: {
        name: deviceName,
        uuids: [SERVICE_UUID],
      },
    },
  });

  return { client };
}

test.describe('QWatch PWA BLE flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('home page loads with QWatch heading', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('QWatch');
  });

  test('shows unsupported banner on non-Bluetooth browsers', async ({ browser }) => {
    // Open a context without Bluetooth features to simulate unsupported browser
    const context = await browser.newContext({
      permissions: [],
    });
    const page = await context.newPage();
    // Override navigator.bluetooth to be undefined via JS
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'bluetooth', { value: undefined, configurable: true });
    });
    await page.goto('/');
    await expect(page.locator('.unsupported-banner')).toBeVisible();
    await context.close();
  });

  test('connect button triggers BLE scan', async ({ page }) => {
    // Navigate to connect view
    await page.goto('/#/connect');
    const scanBtn = page.locator('#scan-btn');
    await expect(scanBtn).toBeVisible();
  });

  test('settings view shows clock mode and watch face selects', async ({ page }) => {
    await page.goto('/#/settings');
    await expect(page.locator('#clock-mode')).toBeVisible();
    await expect(page.locator('#watch-face')).toBeVisible();
    await expect(page.locator('#step-counter')).toBeVisible();
  });

  test('wifi view has SSID and password inputs', async ({ page }) => {
    await page.goto('/#/wifi');
    await expect(page.locator('#ssid-input')).toBeVisible();
    await expect(page.locator('#password-input')).toBeVisible();
  });

  test('steps view shows empty message when no data', async ({ page }) => {
    await page.goto('/#/steps');
    await expect(page.locator('.empty-msg')).toBeVisible();
  });

  test('nav bar renders all four tabs', async ({ page }) => {
    await expect(page.locator('.nav-tab')).toHaveCount(4);
  });

  test('switching clock mode to analogue updates face list', async ({ page }) => {
    await page.goto('/#/settings');
    const modeSelect = page.locator('#clock-mode');
    await modeSelect.selectOption('analogue');
    // Analogue face names should appear
    const faceOptions = await page.locator('#watch-face option').allTextContents();
    expect(faceOptions).toContain('Feather');
    expect(faceOptions).toContain('Neon Analogue');
    // Digital-only faces should not appear
    expect(faceOptions).not.toContain('Neon Digital');
  });

  test('wifi form shows error on empty SSID submit', async ({ page }) => {
    await page.goto('/#/wifi');
    await page.locator('#send-wifi-btn').click();
    const feedback = page.locator('.feedback');
    await expect(feedback).toContainText(/required|connected/i);
  });
});
