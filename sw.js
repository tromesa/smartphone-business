const CACHE_NAME = 'smartphone-business-v5';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './js/data.js',
  './js/audio.js',
  './js/canvas-logo.js',
  './js/canvas-box.js',
  './js/canvas-phone.js',
  './js/canvas-office.js',
  './js/canvas-chart.js',
  './js/engine.js',
  './js/ui.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) {
        return Promise.all(
          ASSETS.map(function (url) {
            return cache.add(new Request(url, { cache: 'reload' }));
          })
        );
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(
          keys.map(function (key) {
            if (key !== CACHE_NAME) {
              return caches.delete(key);
            }
            return null;
          })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
      .then(function () {
        return self.clients.matchAll({ type: 'window' });
      })
      .then(function (clients) {
        clients.forEach(function (client) {
          client.postMessage({ type: 'OFFLINE_READY' });
        });
      })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(req, { ignoreSearch: true }).then(function (cached) {
        const networkPromise = fetch(req)
          .then(function (networkRes) {
            if (networkRes && networkRes.status === 200) {
              cache.put(req, networkRes.clone());
            }
            return networkRes;
          })
          .catch(function () {
            return null;
          });

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }

        return networkPromise.then(function (res) {
          if (res) return res;
          if (req.mode === 'navigate') {
            return cache.match('./index.html', { ignoreSearch: true });
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        });
      });
    })
  );
});
