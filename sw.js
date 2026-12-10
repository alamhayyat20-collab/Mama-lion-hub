// Pembersih: SW lama "Carian Lot Bukit Goh" pernah berdaftar di akar repo ini.
// Apps itu telah berpindah ke /bukitgoh-lot/ (10 Dis 2026). SW ini buang cache lamanya
// sahaja (bg-lot-*) dan menyahdaftar dirinya — cache apps Mama Lion tidak disentuh.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => k.startsWith('bg-lot-')).map(k => caches.delete(k)));
    await self.registration.unregister();
    const cs = await self.clients.matchAll({type: 'window'});
    cs.forEach(c => c.navigate(c.url));
  })());
});
