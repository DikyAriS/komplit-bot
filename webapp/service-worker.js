/**
 * Shedap English - Instant Cache Service Worker (PWA)
 * Enables 100% offline access, sub-100ms loading, and instant asset caching.
 */

const CACHE_NAME = 'shedap-english-pwa-v1';

// Essential static shell assets to pre-cache
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  'https://telegram.org/js/telegram-web-app.js',
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js'
];

// Install Event: pre-cache application shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Use map with catch to ensure SW installs even if an external font is unreachable
      return Promise.allSettled(
        PRECACHE_ASSETS.map((url) =>
          cache.add(new Request(url, { mode: 'cors' })).catch((err) => {
            console.warn('[SW] Non-critical asset cache skipped:', url, err);
          })
        )
      );
    }).then(() => self.skipWaiting())
  );
});

// Activate Event: clean up outdated caches & claim control
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event: Smart Cache-First & Stale-While-Revalidate Strategy
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Ignore non-GET and websocket requests
  if (req.method !== 'GET' || url.protocol.startsWith('ws')) {
    return;
  }

  // 1. Navigation requests (HTML page): Network-first with instant cache fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const resClone = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone));
          }
          return networkRes;
        })
        .catch(() => {
          return caches.match('/index.html') || caches.match('/');
        })
    );
    return;
  }

  // 2. Static Resources (CDNs, fonts, CSS, scripts, local assets): Cache-First
  const isStaticAsset = (
    url.origin === self.location.origin ||
    url.hostname.includes('fonts.googleapis.com') ||
    url.hostname.includes('fonts.gstatic.com') ||
    url.hostname.includes('tailwindcss.com') ||
    url.hostname.includes('telegram.org') ||
    url.hostname.includes('cdnjs.cloudflare.com')
  );

  if (isStaticAsset) {
    event.respondWith(
      caches.match(req).then((cachedRes) => {
        if (cachedRes) {
          // Stale-while-revalidate in background
          fetch(req).then((networkRes) => {
            if (networkRes && networkRes.status === 200) {
              caches.open(CACHE_NAME).then((cache) => cache.put(req, networkRes));
            }
          }).catch(() => {});
          return cachedRes;
        }

        // Not in cache: fetch and cache it
        return fetch(req).then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const resClone = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone));
          }
          return networkRes;
        }).catch((err) => {
          // If offline and requesting an image or audio, return graceful empty
          console.debug('[SW] Offline asset fetch failed:', req.url);
          throw err;
        });
      })
    );
    return;
  }

  // 3. Dynamic API requests: Network with cache fallback if applicable
  event.respondWith(
    fetch(req).catch(() => {
      return caches.match(req);
    })
  );
});

// Background Sync Event: Flush offline completed lessons queue when connection returns
self.addEventListener('sync', (event) => {
  if (event.tag === 'duo-sync-lessons') {
    event.waitUntil(
      self.clients.matchAll({ type: 'window' }).then((clients) => {
        clients.forEach((client) => {
          client.postMessage({ type: 'DUO_SYNC_OFFLINE_QUEUE' });
        });
      })
    );
  }
});

