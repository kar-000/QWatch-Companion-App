import { precacheAndRoute } from 'workbox-precaching';
import { registerRoute } from 'workbox-routing';
import { CacheFirst, NetworkFirst } from 'workbox-strategies';

// Precache all Vite build assets (injected by vite-plugin-pwa)
precacheAndRoute(self.__WB_MANIFEST);

// Serve weather API requests network-first, fall back to cache
registerRoute(
  ({ url }) => url.hostname === 'api.open-meteo.com',
  new NetworkFirst({ cacheName: 'weather-cache', networkTimeoutSeconds: 5 })
);

// All other navigation requests serve the app shell
registerRoute(
  ({ request }) => request.mode === 'navigate',
  new CacheFirst({ cacheName: 'app-shell' })
);
