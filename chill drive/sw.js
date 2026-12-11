const CACHE = 'chill-drive-v2';
const FILES = [
  './',
  './index.html',
  './manifest.json',
  './assets/chilldrive/car.webp',
  './assets/chilldrive/fork.webp',
  './assets/chilldrive/vegetation-atlas.webp',
  './assets/chilldrive/weather-atlas.webp',
  './assets/chilldrive/landscape-pine.webp',
  './assets/chilldrive/landscape-autumn.webp',
  './assets/chilldrive/landscape-desert.webp',
  './assets/chilldrive/landscape-snow.webp'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok && response.type === 'basic') {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request, copy));
    }
    return response;
  }).catch(() => caches.match('./index.html'))));
});
