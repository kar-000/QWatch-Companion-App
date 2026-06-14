/** BLE service UUID for the QWatch GATT service. */
export const SERVICE_UUID = '12345678-1234-1234-1234-123456780000';

/** Logical name → full UUID for each GATT characteristic. */
export const CHARS = {
  wifiSsid:     '12345678-1234-1234-1234-123456780001',
  wifiPassword: '12345678-1234-1234-1234-123456780002',
  wifiApply:    '12345678-1234-1234-1234-123456780003',
  steps:        '12345678-1234-1234-1234-123456780004',
  battery:      '12345678-1234-1234-1234-123456780005',
  settings:     '12345678-1234-1234-1234-123456780006',
  status:       '12345678-1234-1234-1234-123456780007',
  time:         '12345678-1234-1234-1234-123456780008',
  weather:      '12345678-1234-1234-1234-123456780009',
};

/** Watch face names grouped by clock mode. Must match firmware exactly. */
export const WATCH_FACES = {
  digital: [
    'Neon Digital',
    'Chronos Digital',
    'Brix Digital',
    'Orbit Digital',
    'Circuit Digital',
    'Stone Digital',
    'Feather Digital',
    'Puppy',
  ],
  analogue: [
    'Feather',
    'Puppy',
    'Neon Analogue',
    'Orbit',
    'Circuit',
    'Brix',
    'Stone',
    'Chronos',
  ],
};
