// Lion Parol — simpan fail apps (kod dikongsi dengan Apps Pekerja: ../pekerja/app.js) (data Firebase diurus berasingan)
const V = 'lionparol-v16';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', '../logo-lib.js', 'logo-lionparol.png', 'logo-kepala.png', 'logo-1.png', 'logo-2.png', 'logo-3.png', '../pekerja/app.js', '../parol-lib.js', 'logo-mamalion.jpg', 'logo-lionking.jpg', '../firebase-config.js', '../pekerja-lib.js', '../rekod-lib.js', '../safari-lib.js', '../sync-lib.js', '../i18n-lib.js', '../pasang-lib.js', '../kamus-en.js', '../promo-kad.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('lionparol-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if(e.request.method !== 'GET') return;
  const firebaseLib = u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/');
  if(u.origin !== location.origin && !firebaseLib) return;
  e.respondWith(fetch(e.request, u.origin === location.origin ? {cache:'no-cache'} : {}).then(r => { if(r.ok){ const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch:true}).then(r => r || caches.match('index.html'))));
});
// Tekan notifikasi → buka apps
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window', includeUncontrolled:true}).then(l => l.length ? l[0].focus() : self.clients.openWindow('./')));
});
