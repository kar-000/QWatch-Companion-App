# QWatch PWA — User Guide

## Browser Compatibility

> **Important:** Web Bluetooth is only available in **Chrome** and **Edge** on Android and desktop.
>
> - **iOS Safari:** Not supported. There is no workaround — use the Flutter app instead.
> - **Firefox:** Not supported on any platform.
> - **Samsung Internet:** Not supported.
>
> The app will show a clear warning if you open it in an unsupported browser.

---

## Installing as a PWA on Android

1. Open Chrome and navigate to the app URL.
2. Tap the **three-dot menu** → **Add to Home screen** (or look for the install banner at the bottom).
3. Tap **Add** in the confirmation dialog.
4. The QWatch icon will appear on your home screen.

The installed PWA works offline for browsing previously loaded data. BLE sync requires an active connection.

---

## Connecting to Your QWatch

1. Make sure your QWatch is powered on and not connected to another device.
2. Open the app and tap **Connect Watch** or navigate to the Connect screen.
3. Tap **Scan for QWatch** — your browser will show a device picker.
4. Select your QWatch from the list and tap **Pair**.
5. The connection dot in the bottom-right of the nav bar turns green when connected.

**Tip:** Keep your phone close to the watch (within 1–2 metres) during setup.

---

## Home Screen

Shows the overall status of your connected watch:

- **Device name** — the name of the connected QWatch
- **Battery %** — live battery level (updates via BLE notification)
- **WiFi pill** — whether the watch is connected to a WiFi network
- **NTP pill** — whether the watch's clock is synced via NTP

**Send Time Now** — immediately syncs the current time to the watch (also happens automatically every 5 minutes).

**Send Weather Now** — fetches current weather using your phone's location and sends it to the watch (also happens automatically every 30 minutes). You must grant location permission when prompted.

---

## WiFi Setup

Sends your home WiFi credentials to the watch so it can sync time via NTP and fetch weather independently.

1. Enter your **Network name (SSID)** — type it exactly as it appears on your router.
2. Enter your **Password** (tap the eye icon to show/hide).
3. Tap **Send to Watch**.

The watch will attempt to connect immediately. Check the WiFi status pill on the Home screen — it turns green once connected.

**Note:** The app saves your SSID for convenience but never stores your password.

---

## Steps History

Displays a 7-day bar chart of step counts read from the watch.

- Each bar represents one day; today is on the right.
- Step counts are shown above each bar.
- If the watch has no step data yet (e.g., step counter was just enabled), the chart shows "No step data yet."

---

## Settings

**Clock Mode** — toggle between Digital and Analogue face styles.

**Watch Face** — choose from the available faces for the selected clock mode. The list updates automatically when you change the mode. Changes are sent to the watch immediately.

Digital faces: Neon Digital, Chronos Digital, Brix Digital, Orbit Digital, Circuit Digital, Stone Digital, Feather Digital, Puppy

Analogue faces: Feather, Puppy, Neon Analogue, Orbit, Circuit, Brix, Stone, Chronos

**Step Counter** — enable or disable the watch's built-in pedometer.

---

## Automatic Sync

When connected, the app syncs automatically in the background:

| Data | Interval |
|---|---|
| Time + UTC offset | Every 5 minutes |
| Weather | Every 30 minutes |
| Battery | Continuous (BLE notify) |
| WiFi / NTP status | Continuous (BLE notify) |

> **Note:** Sync only runs while the app tab is active. Web Bluetooth cannot be accessed from a service worker, so the app cannot sync while completely closed. For reliable background sync, keep the app open while near your watch.

---

## Troubleshooting

**Device not found in scan list**
- Make sure the watch is powered on and not already connected to another device or phone.
- Move your phone closer to the watch.
- On Android 12+, ensure you granted "Nearby devices" permission to the browser.

**Connection drops frequently**
- Keep the phone and watch within 2 metres.
- The app will attempt to reconnect automatically up to 3 times with increasing delays (2s, 4s, 8s). If all attempts fail, tap Connect Watch to reconnect manually.

**Weather not updating**
- Check that you granted location permission to the browser.
- Ensure you have an internet connection on your phone.
- Weather is cached for 30 minutes; tap "Send Weather Now" to force a fresh fetch.

**Watch shows wrong time**
- Tap "Send Time Now" to force a time sync.
- The UTC offset is taken from your phone's current timezone. If you recently changed timezones, reconnect and send time again.

**Settings not saving on the watch**
- Ensure you are connected (green dot in nav bar) before changing settings.
- If the watch restarts, it may revert to its saved settings. Resend settings after any firmware update.
