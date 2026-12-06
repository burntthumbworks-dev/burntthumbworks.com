const CACHE_NAME = 'scarward-grimoire-v3';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/fonts/MedievalSharp.ttf',
  './assets/fonts/Spectral-Regular.ttf',
  './assets/fonts/Silkscreen-Regular.ttf',
  './assets/fonts/Silkscreen-Bold.ttf',
  './assets/backgrounds/title_ruins.png',
  './assets/backgrounds/overworld_map.png',
  './assets/backgrounds/dialogue_potomac_shallows.png',
  './assets/backgrounds/dialogue_patapsco_breakwater.png',
  './assets/backgrounds/dialogue_low_vale_mine.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((resp) => {
        if (resp && resp.status === 200) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return resp;
      });
    })
  );
});
