# QWatch BLE Protocol Reference

## Service

**UUID:** `12345678-1234-1234-1234-123456780000`

The QWatch advertises a single custom GATT service. The companion app filters device scans by this service UUID.

---

## Characteristics

| Logical Name | UUID | Direction | Operation | Format |
|---|---|---|---|---|
| `wifiSsid` | `...0001` | Phone → Watch | Write | UTF-8 string |
| `wifiPassword` | `...0002` | Phone → Watch | Write | UTF-8 string |
| `wifiApply` | `...0003` | Phone → Watch | Write | 1 byte: `0x01` |
| `steps` | `...0004` | Watch → Phone | Read | Binary (see below) |
| `battery` | `...0005` | Watch → Phone | Notify | 1 byte (0–100) |
| `settings` | `...0006` | Bidirectional | Read + Write | JSON (see below) |
| `status` | `...0007` | Watch → Phone | Notify | 2 bytes (see below) |
| `time` | `...0008` | Phone → Watch | Write | 8 bytes (see below) |
| `weather` | `...0009` | Phone → Watch | Write | JSON (see below) |

---

## Format Details

### `steps` (0004) — 7-day history

Each entry is exactly **15 bytes**:

```
Bytes 0–10:  ASCII date string, null-padded to 11 bytes
             Example: "2024-01-15\0" = [0x32 0x30 0x32 0x34 … 0x00]
Bytes 11–14: uint32 little-endian step count

Full 7-entry payload = 105 bytes
```

Annotated single entry example:

```
Byte  0: 0x32  '2'
Byte  1: 0x30  '0'
Byte  2: 0x32  '2'
Byte  3: 0x34  '4'
Byte  4: 0x2D  '-'
Byte  5: 0x30  '0'
Byte  6: 0x31  '1'
Byte  7: 0x2D  '-'
Byte  8: 0x31  '1'
Byte  9: 0x35  '5'
Byte 10: 0x00  (null terminator)
Bytes 11–14: [0xE8 0x03 0x00 0x00] = 1000 steps (uint32 LE)
```

The payload may be shorter than 105 bytes if fewer than 7 days of data exist. The decoder iterates in 15-byte chunks.

### `battery` (0005) — notify

Single byte. Value is battery percentage 0–100. The watch sends this as a notification when the level changes.

### `settings` (0006) — read/write JSON

```json
{
  "clockMode": "digital",
  "watchFace": "Neon Digital",
  "stepCounter": true
}
```

- `clockMode`: `"digital"` or `"analogue"`
- `watchFace`: exact name string from the firmware face list (case-sensitive)
- `stepCounter`: boolean

The app reads this on connect to populate state from the watch, and writes it back on any user change.

**Valid digital face names:** Neon Digital, Chronos Digital, Brix Digital, Orbit Digital, Circuit Digital, Stone Digital, Feather Digital, Puppy

**Valid analogue face names:** Feather, Puppy, Neon Analogue, Orbit, Circuit, Brix, Stone, Chronos

### `status` (0007) — notify, 2 bytes

```
Byte 0: 1 = WiFi connected, 0 = not connected
Byte 1: 1 = NTP synced,     0 = not synced
```

### `time` (0008) — 8 bytes

```
Bytes 0–3: uint32 little-endian — Unix timestamp (seconds since epoch)
Bytes 4–7: int32  little-endian — UTC offset in seconds
```

UTC offset examples: `+3600` = UTC+1, `-18000` = UTC-5.

**Important:** JavaScript's `Date.getTimezoneOffset()` returns minutes **west** (sign-flipped from ISO 8601). Use `new Date().getTimezoneOffset() * -60` to get seconds in the correct sign convention.

### `weather` (0009) — JSON

```json
{ "t": 22, "c": 3, "o": -18000 }
```

- `"t"`: temperature in Celsius (integer, rounded)
- `"c"`: WMO weather interpretation code (from Open-Meteo `weather_code`)
- `"o"`: UTC offset in seconds (from Open-Meteo `utc_offset_seconds`)

The firmware parses exactly these three single-character keys. Do not rename them.

---

## WiFi Provisioning Sequence

Three writes must be sent **in order**:

1. Write SSID string to characteristic `0001`
2. Write password string to characteristic `0002`
3. Write `0x01` to characteristic `0003` (applies credentials)

The watch only attempts WiFi connection after step 3.

---

## Notification Resubscription

After every reconnect, the app must call `startNotifications()` again on `battery` (0005) and `status` (0007). GATT notification subscriptions are lost when the connection drops.
