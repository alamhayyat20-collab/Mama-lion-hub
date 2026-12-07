const cacheName = 'lion-shell-v1-' + new URL(self.registration.scope).pathname;
const assets = ['./', './portal.css', './portal.js', './icon-192.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('lion-shell-') && key.endsWith(new URL(self.registration.scope).pathname) && key !== cacheName)
    .map(key => caches.delete(key)))));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !assets.some(asset => new URL(asset, self.registration.scope).href === event.request.url)) return;
  event.respondWith(fetch(event.request).catch(async () => (await caches.open(cacheName)).match(event.request)));
});
