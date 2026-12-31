// =====================================================================
// sync-lib.js — butang 🔄 Sync dikongsi oleh semua apps Mama Lion
//   (Lion Safari V2, Apps Pekerja, Akaun, Apps Pelanggan)
//
// Tekan Sync:
//   1. hantar semua data yang belum sampai ke server (rekod offline)
//   2. sambung semula ke Firebase → tarik data terkini dari server
//   3. semak versi apps di GitHub Pages; jika ada versi baru,
//      buang cache lama & muat semula supaya semua telefon selari
// Versi apps dibaca dari <meta name="app-versi" content="..."> setiap index.html.
// Semakan versi juga dibuat sendiri setiap 5 minit & bila apps dibuka semula.
// ⬆ KEMAS KINI AUTOMATIK (17 Dis 2026, permintaan Dato'): selain <meta app-versi>, setiap fail apps yang dimuatkan (HTML, JS, CSS)
//   dipantau melalui ETag / Last-Modified GitHub Pages — sebarang push ke repo dikesan tanpa perlu naikkan versi secara manual.
//   Bila ada perubahan, apps memuat semula SENDIRI apabila selamat: skrin dibuka, tiada borang / modal / medan sedang ditaip
//   (fungsi `sebelum` setiap apps), data offline telah dihantar. Jika tidak selamat, cuba lagi setiap 60 s. Had: sekali setiap 10 minit (elak gelung).
// =====================================================================
import { waitForPendingWrites, disableNetwork, enableNetwork } from 'https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js';

export const versiApps = () => document.querySelector('meta[name="app-versi"]')?.content || '';

const CSS = `
.jam-chip{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;border-radius:12px;padding:3px 10px;background:#1e293b;color:#f8fafc;
  font-family:inherit;line-height:1.15;white-space:nowrap;font-variant-numeric:tabular-nums}
.jam-chip b{font-size:15px;font-weight:800;letter-spacing:.5px}.jam-chip small{font-size:10.5px;color:#cbd5e1;font-weight:600;display:block;margin:0}
.sync-btn{display:inline-flex;align-items:center;gap:5px;border:0;border-radius:999px;padding:6px 11px;font-size:12px;font-weight:700;cursor:pointer;
  background:#1e293b;color:#e2e8f0;font-family:inherit;white-space:nowrap;line-height:1.2}
.sync-btn .ik{display:inline-block}
.sync-btn.jalan .ik{animation:syncPusing 1s linear infinite}
.sync-btn.baru{background:#f59e0b;color:#111;animation:syncDenyut 1.6s ease-in-out infinite}
.sync-btn.ok{background:#14532d;color:#bbf7d0}
.sync-btn.gagal{background:#7f1d1d;color:#fecaca}
@keyframes syncPusing{to{transform:rotate(360deg)}}
@keyframes syncDenyut{50%{box-shadow:0 0 0 6px #f59e0b44}}
#syncToast{position:fixed;left:50%;top:max(14px,env(safe-area-inset-top));transform:translateX(-50%);background:#0f172a;color:#fff;padding:11px 15px;border-radius:12px;
  font-size:14px;z-index:200;max-width:92%;text-align:center;box-shadow:0 6px 24px #0005;display:none;font-family:system-ui,Arial}
`;

const tidur = ms => new Promise(r => setTimeout(r, ms));
const hadMasa = (p, ms) => Promise.race([p, tidur(ms).then(() => 'tamat')]);
const jam = () => new Date().toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'});

function papar(m, ms = 3200){
  let t = document.getElementById('syncToast');
  if(!t){ t = document.createElement('div'); t.id = 'syncToast'; document.body.appendChild(t); }
  t.textContent = m; t.style.display = 'block';
  clearTimeout(t._h); t._h = setTimeout(() => t.style.display = 'none', ms);
}

// Baca versi apps terkini dari pelayan (bukan dari cache telefon)
async function versiPelayan(){
  const url = location.pathname.endsWith('/') ? location.pathname + 'index.html' : location.pathname;
  const r = await fetch(url + '?semak=' + Date.now(), {cache:'no-store'});
  if(!r.ok) throw new Error('HTTP ' + r.status);
  const m = (await r.text()).match(/<meta\s+name="app-versi"\s+content="([^"]*)"/i);
  return m ? m[1] : '';
}

// Buang cache apps ini & muat turun semula semua fail (HTML, JS, gambar) terus dari pelayan
async function segarkanFail(awalan){
  try{
    if('caches' in window){
      const ks = await caches.keys();
      await Promise.all(ks.filter(k => !awalan || k.startsWith(awalan)).map(k => caches.delete(k)));
    }
  }catch(_){}
  const fail = new Set([location.pathname]);
  try{ performance.getEntriesByType('resource').forEach(e => { const u = new URL(e.name); if(u.origin === location.origin) fail.add(u.pathname); }); }catch(_){}
  document.querySelectorAll('script[src],link[rel="manifest"],link[rel="stylesheet"]').forEach(x => { try{ const u = new URL(x.src || x.href, location.href); if(u.origin === location.origin) fail.add(u.pathname); }catch(_){} });
  await Promise.allSettled([...fail].map(p => fetch(p, {cache:'reload'})));
  try{ const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); }catch(_){}
}

/**
 * Pasang butang Sync.
 * @param {object} o
 *   store    — instance Firestore apps (boleh null jika apps tiada Firestore)
 *   tempat   — elemen / selector tempat butang diletak (butang ditambah di hujung)
 *   awalan   — awalan nama cache service worker apps (cth 'lionsafari-')
 *   sebelum  — fungsi pilihan; pulangkan teks amaran jika muat semula perlu disahkan (cth borang separuh diisi)
 */
// 🕒 Jam digital & tarikh semasa (waktu Malaysia) — dipaparkan di kepala setiap apps
const HARI_BM = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'], BULAN_BM = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
const p2 = n => String(n).padStart(2, '0');
export function waktuMY(){ try{ return new Date(new Date().toLocaleString('en-US', {timeZone: 'Asia/Kuala_Lumpur'})); }catch(_){ return new Date(); } }
export function fmtJam(d = waktuMY()){ return {jam: `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`, tarikh: `${HARI_BM[d.getDay()]}, ${d.getDate()} ${BULAN_BM[d.getMonth()]} ${d.getFullYear()}`}; }
export function pasangJam(tempat, {sebelum = null} = {}){
  const el = typeof tempat === 'string' ? document.querySelector(tempat) : tempat;
  if(!el) return null;
  if(!document.getElementById('syncCss')) document.head.insertAdjacentHTML('beforeend', `<style id="syncCss">${CSS}</style>`);
  let c = el.querySelector('.jam-chip');
  if(!c){ c = document.createElement('span'); c.className = 'jam-chip'; c.innerHTML = '<b></b><small></small>'; sebelum && el.contains(sebelum) ? el.insertBefore(c, sebelum) : el.appendChild(c); }
  const kemas = () => { const f = fmtJam(); c.querySelector('b').textContent = f.jam; c.querySelector('small').textContent = f.tarikh; };
  kemas(); clearInterval(c._t); c._t = setInterval(kemas, 1000);
  return c;
}

// ---- ⬆ Pemantauan fail apps (ETag / Last-Modified) ----
const KUNCI_AUTO = 'ml_autoMuat';
function failDipantau(){
  const s = new Set([location.pathname]);
  try{ performance.getEntriesByType('resource').forEach(e => { try{ const u = new URL(e.name); if(u.origin === location.origin && /\.(js|mjs|css|html|json)$/i.test(u.pathname)) s.add(u.pathname); }catch(_){} }); }catch(_){}
  document.querySelectorAll('script[src],link[rel="stylesheet"]').forEach(x => { try{ const u = new URL(x.src || x.href, location.href); if(u.origin === location.origin) s.add(u.pathname); }catch(_){} });
  return [...s].filter(p => !/\/sw\.js$/.test(p)).slice(0, 40);
}
async function tagFail(p){
  try{ const r = await fetch(p, {method: 'HEAD', cache: 'no-store'}); if(!r.ok) return ''; return r.headers.get('etag') || r.headers.get('last-modified') || ''; }catch(_){ return ''; }
}
const sedangTaip = () => { const a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); };

export function pasangSync({store = null, tempat, awalan = '', sebelum = null, auto = true} = {}){
  if(!document.getElementById('syncCss')) document.head.insertAdjacentHTML('beforeend', `<style id="syncCss">${CSS}</style>`);
  const versi = versiApps();
  let btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'sync-btn'; btn.title = `Sync data & apps (versi ${versi || '-'})`;
  btn.innerHTML = '<span class="ik">🔄</span><span class="tx">Sync</span>';
  let adaBaru = false, sibuk = false, terakhir = '';
  const set = (kelas, teks) => { btn.className = 'sync-btn ' + (kelas || ''); btn.querySelector('.tx').textContent = teks; };
  const asal = () => adaBaru ? set('baru', 'Kemas kini') : set('', terakhir ? `Sync · ${terakhir}` : 'Sync');

  function letak(){
    const el = typeof tempat === 'string' ? document.querySelector(tempat) : tempat;
    if(el && !el.contains(btn)) el.appendChild(btn);
  }
  letak();
  // Jam digital di sebelah butang Sync (kecuali apps yang ada jam sendiri: #jam)
  if(!document.getElementById('jam')){ const el = typeof tempat === 'string' ? document.querySelector(tempat) : tempat; if(el) pasangJam(el, {sebelum: btn}); }

  let jejak = null;   // Map laluan → ETag semasa apps dimuatkan
  async function failBerubah(){
    const L = failDipantau(), T = await Promise.all(L.map(tagFail));
    if(!jejak){ jejak = new Map(L.map((p, i) => [p, T[i]])); return false; }
    let ubah = false;
    L.forEach((p, i) => { if(!T[i]) return; if(!jejak.has(p)) jejak.set(p, T[i]); else if(jejak.get(p) && jejak.get(p) !== T[i]) ubah = true; });
    return ubah;
  }
  async function semakVersi(diam = true){
    if(!navigator.onLine) return false;
    try{
      let v = '';
      if(versi){ try{ v = await versiPelayan(); }catch(_){} }
      const ubah = await failBerubah();
      adaBaru = adaBaru || (!!v && v !== versi) || ubah;
      if(!sibuk) asal();
      if(adaBaru && auto) cubaAuto();
      else if(adaBaru && !diam) papar(`⬆ Versi baru apps tersedia${v && v !== versi ? ' (' + v + ')' : ''}. Tekan "Kemas kini".`);
      return adaBaru;
    }catch(_){ return false; }
  }
  // ⬆ Muat semula automatik bila selamat
  let tAuto = null;
  function cubaAuto(){
    clearTimeout(tAuto);
    if(!adaBaru || !auto) return;
    let akhir = 0; try{ akhir = Number(sessionStorage.getItem(KUNCI_AUTO)) || 0; }catch(_){}
    if(Date.now() - akhir < 10 * 60 * 1000){ if(!sibuk) asal(); return; }   // baru dimuat semula — tunggu tekan Kemas kini / semakan seterusnya
    const halang = document.visibilityState !== 'visible' ? 'tersembunyi' : sibuk ? 'sibuk' : sedangTaip() ? 'taip' : (sebelum ? sebelum() : '');
    if(halang){ tAuto = setTimeout(cubaAuto, 60 * 1000); return; }
    try{ sessionStorage.setItem(KUNCI_AUTO, String(Date.now())); }catch(_){}
    papar('⬆ Apps dikemas kini — memuat semula…', 3000);
    sync({auto: true});
  }

  async function sync({auto: modAuto = false} = {}){
    if(sibuk) return;
    if(!navigator.onLine){ set('gagal', 'Offline'); papar('📴 Tiada internet. Data yang dimasukkan disimpan dalam telefon dan akan dihantar sendiri bila online.', 4500); setTimeout(asal, 3000); return; }
    sibuk = true; set('jalan', 'Menyegerak…');
    try{
      // 1. hantar rekod yang belum sampai ke server
      if(store){
        const r = await hadMasa(waitForPendingWrites(store), 20000);
        if(r === 'tamat') papar('⏳ Sebahagian data masih dihantar — rangkaian perlahan. Cuba Sync sekali lagi sebentar.', 4500);
      }
      // 2. semak versi apps
      const baru = await semakVersi(true);
      // 3. sambung semula Firestore supaya semua senarai ditarik semula dari server
      if(store){ await disableNetwork(store); await tidur(300); await enableNetwork(store); }
      if(baru){
        const amaran = sebelum ? sebelum() : '';
        if(amaran && (modAuto || !confirm(`${amaran}\n\nMuat semula apps sekarang untuk versi baru?`))){ terakhir = jam(); sibuk = false; asal(); if(modAuto) tAuto = setTimeout(cubaAuto, 60 * 1000); return; }
        try{ sessionStorage.setItem('ml_autoBaru', '1'); }catch(_){}
        set('jalan', 'Memuat versi baru…');
        await segarkanFail(awalan);
        location.reload();
        return;
      }
      terakhir = jam();
      set('ok', `Selari · ${terakhir}`);
      papar(`✅ Data & apps selari (versi ${versi || '-'})`);
      setTimeout(() => { if(!sibuk) asal(); }, 4000);
    }catch(e){
      console.error(e);
      set('gagal', 'Gagal'); papar('⚠ Sync gagal: ' + (e.code || e.message || e), 4500);
      setTimeout(asal, 4000);
    }finally{ sibuk = false; }
  }

  btn.onclick = () => sync();
  try{ if(sessionStorage.getItem('ml_autoBaru')){ sessionStorage.removeItem('ml_autoBaru'); setTimeout(() => papar(`✅ Apps telah dikemas kini (versi ${versi || 'terkini'})`, 3500), 1500); } }catch(_){}
  // semakan automatik: bila dibuka, setiap 5 minit & bila apps kembali ke depan
  setTimeout(() => semakVersi(false), 4000);
  setInterval(() => semakVersi(true), 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible'){ if(adaBaru) cubaAuto(); else semakVersi(true); } });
  addEventListener('online', () => semakVersi(true));
  return {btn, letak, sync, semakVersi};
}
