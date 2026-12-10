// 🎨 Logo apps boleh ditukar dari Apps Akaun → ⚙️ Tetapan Apps → 🎨 Logo Apps (pemilik sahaja; 10 Dis 2026)
//
// Firestore:
//   logo_apps/{apps}          {[slot]: {data | src, nama, oleh, masa}}   — dibaca semua apps (logo bukan data sulit)
//   logo_perpustakaan/{id}    {nama, data, oleh, masa}                   — perpustakaan logo muat naik (Akaun sahaja)
//   logo_apps_log/{id}        {apps, slot, dari, ke, oleh, masa}         — rekod setiap perubahan
// Setiap apps ada logo cawangan sendiri. Logo asal kekal sebagai fail dalam folder apps; logo ganti disimpan sebagai data URL kecil.
// Cara pasang: <img> yang src-nya fail logo asal dalam folder apps sendiri ditukar automatik (MutationObserver),
// kecuali <img data-logo-tetap>. Untuk kegunaan bukan <img> (cth resit), guna logoApps.untuk(slot).
import { doc, onSnapshot } from 'https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js';

const C = (nama, fail, ket = '') => ({nama, fail, ket});
export const SLOT_APPS = {
  lionsafari: {nama: 'Kaunter (Lion Safari V2)', ikon: '🦁', folder: 'lionsafari', slot: {
    'mama-lion': C('Logo Mama Lion', 'logo-mamalion.jpg', 'Pemilih cawangan & header'),
    'lion-king': C('Logo Lion King', 'logo-lionking.jpg', 'Pemilih cawangan & header'),
    'resit-mama-lion': {...C('Logo resit Mama Lion', 'logo-mamalion.jpg', 'Printer 58mm — hitam putih, lebar 200 titik'), resit: true},
    'resit-lion-king': {...C('Logo resit Lion King', 'logo-lionking.jpg', 'Printer 58mm — hitam putih, lebar 200 titik'), resit: true}}},
  pekerja: {nama: 'Apps Pekerja', ikon: '👷', folder: 'pekerja', slot: {
    'mama-lion': C('Logo Mama Lion', 'logo-mamalion.jpg', 'Header & pilih cawangan'), 'lion-king': C('Logo Lion King', 'logo-lionking.jpg', 'Header & pilih cawangan')}},
  lioncrew: {nama: 'Lion Crew', ikon: '🦁', folder: 'lioncrew', slot: {
    apps: C('Logo apps Lion Crew', 'logo-lioncrew.png', 'Skrin log masuk'),
    'mama-lion': C('Logo Mama Lion', 'logo-mamalion.jpg', 'Header'), 'lion-king': C('Logo Lion King', 'logo-lionking.jpg', 'Header')}},
  pelanggan: {nama: 'Safari Members (Pelanggan)', ikon: '⭐', folder: 'pelanggan', slot: {
    'mama-lion': C('Logo Mama Lion', 'logo-mamalion.jpg', 'Kad ahli & halaman pelanggan'), 'lion-king': C('Logo Lion King', 'logo-lionking.jpg', 'Kad ahli & halaman pelanggan')}},
  lionwatch: {nama: 'Lion Watch (CCTV)', ikon: '🎥', folder: 'lionwatch', slot: {apps: C('Logo apps Lion Watch', 'icon-192.png', 'Skrin log masuk & header')}},
  lionparol: {nama: 'Lion Parol', ikon: '🛡', folder: 'lionparol', slot: {apps: C('Logo apps Lion Parol', 'logo-1.png', 'Header, log masuk & Utama')}},
  akaun: {nama: 'Pentadbiran (Petunjuk Pictures)', ikon: '💼', folder: 'akaun', slot: {
    petunjuk: C('Logo Petunjuk Pictures', 'logo-petunjuk.jpg', 'Header Akaun & laporan'),
    'mama-lion': C('Logo Mama Lion', 'logo-mamalion.jpg', 'Pemilih unit'), 'lion-king': C('Logo Lion King', 'logo-lionking.jpg', 'Pemilih unit'),
    pejabat: C('Logo Pejabat', 'logo-pejabat.png', 'Pemilih unit'), media: C('Logo Media', 'logo-media.png', 'Pemilih unit')}}};

// Logo terbina yang boleh dipilih (laluan dari akar repo)
export const LOGO_TERBINA = [
  ['Mama Lion', 'pelanggan/logo-mamalion.jpg'], ['Lion King', 'pelanggan/logo-lionking.jpg'],
  ['Petunjuk Pictures (asal)', 'akaun/logo-petunjuk.jpg'], ['Petunjuk Pictures (emas penuh)', 'akaun/logo-petunjuk-penuh.png'], ['Petunjuk Pictures (lambang P)', 'akaun/logo-petunjuk-p.png'],
  ['Pejabat', 'akaun/logo-pejabat.png'], ['Media', 'akaun/logo-media.png'],
  ['Lion Crew — Jiwa Murni', 'lioncrew/logo-lioncrew.png'], ['Lion Watch', 'lionwatch/logo-lionwatch.png'],
  ['Lion Parol — rasmi', 'lionparol/logo-1.png'], ['Lion Parol — topi navy', 'lionparol/logo-2.png'], ['Lion Parol — garang', 'lionparol/logo-3.png']];

const baca = k => { try{ return JSON.parse(localStorage.getItem(k) || '{}') || {}; }catch(_){ return {}; } };
const tulis = (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); }catch(_){} };
// URL logo ganti: data URL, atau laluan fail terbina (relatif dari akar repo) → URL penuh
export function urlLogo(v, akar){
  if(!v) return '';
  if(v.data) return v.data;
  if(v.src) return new URL(v.src, akar).href;
  return '';
}

export function pasangLogoApps(store, apps, {akar = new URL('../', location.href).href, bilaTukar} = {}){
  const def = SLOT_APPS[apps]; if(!def) return {untuk: () => '', henti(){}};
  const kunci = 'logoApps:' + apps;
  let ganti = baca(kunci);
  const failKeSlot = Object.fromEntries(Object.entries(def.slot).filter(([, s]) => !s.resit).map(([k, s]) => [s.fail, k]));
  const dirSini = location.pathname.replace(/[^/]*$/, '');
  function slotUntukImg(img){
    if(img.hasAttribute('data-logo-tetap')) return null;
    const asal = img.dataset.logoAsal || img.getAttribute('src') || '';
    if(!asal || asal.startsWith('data:')) return null;
    let u; try{ u = new URL(asal, location.href); }catch(_){ return null; }
    if(u.origin !== location.origin || u.pathname.replace(/[^/]*$/, '') !== dirSini) return null;   // hanya fail dalam folder apps sendiri
    return failKeSlot[u.pathname.split('/').pop()] || null;
  }
  function kemasImg(img){
    const slot = slotUntukImg(img); if(!slot) return;
    const baru = urlLogo(ganti[slot], akar);
    if(baru){ if(!img.dataset.logoAsal) img.dataset.logoAsal = img.getAttribute('src'); if(img.src !== baru) img.src = baru; }
    else if(img.dataset.logoAsal){ const a = img.dataset.logoAsal; delete img.dataset.logoAsal; img.setAttribute('src', a); }
  }
  const kemasSemua = (akarDom = document) => akarDom.querySelectorAll?.('img').forEach(kemasImg);
  const pemerhati = new MutationObserver(L => { for(const m of L){
    if(m.type === 'attributes'){ if(m.target.tagName === 'IMG' && !(m.target.getAttribute('src') || '').startsWith('data:')) { delete m.target.dataset.logoAsal; kemasImg(m.target); } }
    else m.addedNodes.forEach(n => { if(n.nodeType !== 1) return; if(n.tagName === 'IMG') kemasImg(n); else kemasSemua(n); }); } });
  pemerhati.observe(document.documentElement, {childList: true, subtree: true, attributes: true, attributeFilter: ['src']});
  kemasSemua();
  let henti = () => {};
  try{
    henti = onSnapshot(doc(store, 'logo_apps', apps), s => {
      ganti = s.exists() ? s.data() : {}; tulis(kunci, ganti); kemasSemua();
      try{ bilaTukar && bilaTukar(ganti); }catch(_){}
    }, () => {});
  }catch(_){}
  return {
    untuk: slot => urlLogo(ganti[slot], akar),
    henti(){ henti(); pemerhati.disconnect(); }
  };
}

// Tukar gambar kepada hitam putih (dither Floyd–Steinberg) untuk printer thermal 58mm, lebar maksimum `lebar` titik.
export function logoHitamPutih(url, lebar = 200){
  return new Promise((ok, gagal) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onerror = gagal; im.onload = () => {
    const k = Math.min(1, lebar / im.width), w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h), p = d.data, L = new Float32Array(w * h);
    for(let i = 0; i < w * h; i++) L[i] = 0.299 * p[i * 4] + 0.587 * p[i * 4 + 1] + 0.114 * p[i * 4 + 2];
    for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){
      const i = y * w + x, lama = L[i], baru = lama < 128 ? 0 : 255, e = lama - baru; L[i] = baru;
      if(x + 1 < w) L[i + 1] += e * 7 / 16;
      if(y + 1 < h){ if(x > 0) L[i + w - 1] += e * 3 / 16; L[i + w] += e * 5 / 16; if(x + 1 < w) L[i + w + 1] += e / 16; }
    }
    for(let i = 0; i < w * h; i++){ p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = L[i]; p[i * 4 + 3] = 255; }
    g.putImageData(d, 0, 0); ok(c.toDataURL('image/png'));
  }; im.src = url; });
}

// Saiz semula logo untuk disimpan (≤ `n` px, latar telus dikekalkan; JPEG latar putih jika masih besar)
export function sediakanLogo(url, n = 320){
  return new Promise((ok, gagal) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onerror = gagal; im.onload = () => {
    const k = Math.min(1, n / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h);
    let d = c.toDataURL('image/png');
    if(d.length > 180000){ const c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const g2 = c2.getContext('2d'); g2.fillStyle = '#fff'; g2.fillRect(0, 0, w, h); g2.drawImage(c, 0, 0); d = c2.toDataURL('image/jpeg', 0.85); }
    ok(d); }; im.src = url; });
}
