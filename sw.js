// AIGAMERIA Service Worker — Offline first PWA
const CACHE_NAME = 'aigameria-v2';
const ASSETS = [
  './',
  './css/system.css?v=2',
  './css/hub.css?v=2',
  './js/icons.js',
  './js/app.js',
  './js/phone.js',
  './manifest.json',
  'https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@400;500;600;700&family=Michroma&display=swap'
];

// Install — cache assets
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// Activate — clean old caches
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch — serve from cache, fallback to network
self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request))
  );
});

// Listen for UI update message from main app
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'UPDATE_UI') {
    // Broadcast to all clients to refresh theme/styles
    self.clients.matchAll().then((clients) => {
      clients.forEach((client) => {
        client.postMessage({ type: 'UI_UPDATED', version: e.data.version });
      });
    });
  }
});
