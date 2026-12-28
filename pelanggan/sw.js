// Lion Members — simpan fail apps (data Firebase diurus berasingan)
const V = 'safari-members-v65';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', '../logo-lib.js', 'syiling.png', 'marmar.jpg', 'logo-mamalion.jpg', 'logo-lionking.jpg', 'sign-emas.png', 'sign-perak.png', '../firebase-config.js', '../safari-lib.js', '../sync-lib.js', '../i18n-lib.js', '../pasang-lib.js', '../promo-kad.js', 'kamus-en.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('safari-members-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if(e.request.method !== 'GET') return;
  const lib = (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) || u.hostname === 'cdn.jsdelivr.net' || u.hostname.endsWith('googleapis.com') || u.hostname === 'fonts.gstatic.com';
  if(u.origin !== location.origin && !lib) return;
  if(u.hostname === 'firestore.googleapis.com') return;
  e.respondWith(fetch(e.request, u.origin === location.origin ? {cache:'no-cache'} : {}).then(r => { if(r.ok){ const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch:true}).then(r => r || caches.match('index.html'))));
});
// 🔔 Push cop & resit (kad-wa → Firebase Cloud Messaging, mesej data sahaja) — sentiasa papar notifikasi (syarat iPhone)
self.addEventListener('push', e => {
  let j = {}; try{ j = e.data ? e.data.json() : {}; }catch(_){ j = {data: {isi: e.data?.text?.() || ''}}; }
  const d = j.data || j.notification || j;
  const tajuk = String(d.tajuk || d.title || '🦁 Lion Members').slice(0, 80), isi = String(d.isi || d.body || '').slice(0, 200);
  const pautan = /^\.\/?[^:]*$/.test(d.pautan || '') ? d.pautan : './';
  e.waitUntil(self.registration.showNotification(tajuk, {body: isi, icon: 'icon-192.png', badge: 'icon-192.png', tag: String(d.tag || 'lion').slice(0, 40), renotify: true, data: {pautan}}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const pautan = new URL(e.notification.data?.pautan || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window', includeUncontrolled:true}).then(l => l.length ? l[0].focus() : self.clients.openWindow(pautan)));
});
