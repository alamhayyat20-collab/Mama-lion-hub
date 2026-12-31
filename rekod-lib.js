// 📸 Galeri Gambar Order & 🔎 Sejarah Pelanggan (20 Dis 2026)
// Dikongsi oleh: Kaunter (lionsafari/), Pentadbiran (akaun/) dan Apps Pekerja (pekerja/, kuasa 🔎 'sejarah').
// BACA SAHAJA — tiada rekod diubah. Gambar disimpan dalam Firestore: lionsafari/{cawangan}/order_gambar/{orderId}
// (plat, emblem, calar[]) dan lionsafari/{cawangan}/foto_keadaan/{id} (gambar keadaan asal dari Queue).
import { normPlat, paparPlat, normTelefon, hariOperasi, itemOrder } from './safari-lib.js?v=2026.12.27-1';

export const CAW_REKOD = [{id: 'mama-lion', nama: 'Mama Lion'}, {id: 'lion-king', nama: 'Lion King'}];
const namaCaw = id => CAW_REKOD.find(c => c.id === id)?.nama || id;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const RM = n => 'RM' + (Number(n) || 0).toFixed(2).replace(/\.00$/, '');
const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const fTarikh = t => { if(!t) return '-'; const d = new Date(t + 'T12:00:00'); return `${HARI[d.getDay()]}, ${t.slice(8, 10)}/${t.slice(5, 7)}/${t.slice(0, 4)}`; };
const fMasa = ms => { if(!ms) return ''; const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const tambahHari = (t, n) => { const d = new Date(t + 'T12:00:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const sorokTel = t => { const s = String(t || ''); return s.length > 7 ? s.slice(0, 4) + '****' + s.slice(-3) : s; };
const masaOrder = o => o.masaDibuat || o.dibuat?.toMillis?.() || 0;

// Plat disimpan seperti ditaip (paparPlat) → cari beberapa bentuk (JUT4001 / JUT 4001 / J UT 4001)
export function bentukPlat(t){
  const n = normPlat(t), g = n.match(/[A-Z]+|\d+/g) || [];
  return [...new Set([paparPlat(t), n, g.join(' '), g.length > 2 ? g.slice(0, 2).join(' ') + g.slice(2).join('') : '', g.length > 2 ? g[0] + ' ' + g.slice(1).join('') : ''].filter(Boolean))].slice(0, 10);
}
// Input carian: no. telefon (9+ digit, tiada huruf) atau no. plat
export function jenisCarian(q){
  const s = String(q || '').trim();
  if(!s) return null;
  if(!/[A-Za-z]/.test(s) && s.replace(/\D/g, '').length >= 9) return {jenis: 'telefon', nilai: normTelefon(s)};
  const n = normPlat(s);
  return n.length >= 2 ? {jenis: 'plat', nilai: n, bentuk: bentukPlat(s)} : null;
}
// Ringkasan sejarah daripada senarai order (tidak termasuk batal & latihan)
export function ringkasSejarah(L){
  const sah = L.filter(o => o.status !== 'Batal' && !o.latihan);
  const dibayar = sah.filter(o => o.tarikhBayar || o.bayar);
  const kira = {}; sah.forEach(o => { if(o.pakej) kira[o.pakej] = (kira[o.pakej] || 0) + 1; });
  const tarikh = sah.map(o => o.tarikhBayar || o.tarikh).filter(Boolean).sort();
  return {
    lawatan: sah.length, batal: L.filter(o => o.status === 'Batal').length,
    belanja: dibayar.reduce((s, o) => s + (Number(o.jumlah) || 0), 0),
    freeWash: sah.filter(o => o.freeWash).length,
    pertama: tarikh[0] || '', terakhir: tarikh[tarikh.length - 1] || '',
    pakejKerap: Object.entries(kira).sort((a, b) => b[1] - a[1])[0]?.[0] || '',
    plat: [...new Map(sah.filter(o => o.plat).map(o => [normPlat(o.plat), o.plat])).values()],
    cawangan: [...new Set(sah.map(o => o._caw).filter(Boolean))]
  };
}

const CSS = `
#rkLapis{position:fixed;inset:0;z-index:99990;background:#f4f1ea;overflow:auto;font-family:inherit;color:#1f2937;-webkit-overflow-scrolling:touch}
#rkLapis *{box-sizing:border-box}
#rkLapis .rk-bar{position:sticky;top:0;z-index:2;background:#1f1a14;color:#f3c34a;display:flex;align-items:center;gap:8px;padding:10px 12px;padding-top:max(10px,env(safe-area-inset-top))}
#rkLapis .rk-bar b{flex:1;font-size:17px}
#rkLapis button{font:inherit;cursor:pointer;border:1px solid #d6cfbf;background:#fff;color:#1f2937;border-radius:9px;padding:8px 12px}
#rkLapis .rk-bar button{background:#f3c34a;border:none;color:#1f1a14;font-weight:800}
#rkLapis .rk-emas{background:#c99a1b;border-color:#c99a1b;color:#fff;font-weight:800}
#rkLapis .rk-isi{max-width:1100px;margin:auto;padding:12px}
#rkLapis .rk-kad{background:#fff;border:1px solid #e5dfd2;border-radius:12px;padding:12px;margin-bottom:10px}
#rkLapis input,#rkLapis select{font:inherit;padding:9px 10px;border:1px solid #d6cfbf;border-radius:9px;background:#fff;min-width:0}
#rkLapis .rk-baris{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#rkLapis .rk-chip{padding:6px 10px;border-radius:999px;font-size:13px}
#rkLapis .rk-chip.on{background:#1f1a14;color:#f3c34a;border-color:#1f1a14}
#rkLapis .rk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
#rkLapis .rk-g{background:#fff;border:1px solid #e5dfd2;border-radius:12px;overflow:hidden;cursor:pointer}
#rkLapis .rk-g.batal{opacity:.6}
#rkLapis .rk-ft{display:grid;grid-template-columns:1fr 1fr;gap:2px;background:#eee;aspect-ratio:2/1}
#rkLapis .rk-ft div{background:#ddd center/cover no-repeat;position:relative;display:flex;align-items:center;justify-content:center;color:#888;font-size:12px}
#rkLapis .rk-ft span{position:absolute;left:4px;bottom:4px;background:#0009;color:#fff;font-size:10px;padding:1px 5px;border-radius:5px}
#rkLapis .rk-gi{padding:8px 10px;font-size:13px;line-height:1.45}
#rkLapis .rk-plat{display:inline-block;background:#111;color:#fff;font-weight:800;letter-spacing:1px;padding:1px 7px;border-radius:5px}
#rkLapis .rk-tag{display:inline-block;font-size:11px;padding:1px 7px;border-radius:999px;background:#eef2ff;color:#3730a3;margin:1px 2px 1px 0}
#rkLapis .rk-tag.m{background:#fee2e2;color:#991b1b}#rkLapis .rk-tag.k{background:#fef3c7;color:#92400e}#rkLapis .rk-tag.h{background:#dcfce7;color:#166534}
#rkLapis .rk-muted{color:#6b7280;font-size:12.5px}
#rkLapis .rk-stat{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}
#rkLapis .rk-stat div{background:#faf7f0;border-radius:10px;padding:8px 10px}#rkLapis .rk-stat b{display:block;font-size:18px}
#rkLapis .rk-v{border-top:1px solid #eee;padding:10px 0;display:flex;gap:10px;align-items:flex-start}
#rkLapis .rk-v:first-child{border-top:none}
#rkLapis .rk-th{width:64px;height:64px;border-radius:8px;background:#ddd center/cover;flex:none;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:22px}
#rkKotak{position:fixed;inset:0;z-index:99995;background:#000e;display:flex;flex-direction:column}
#rkKotak .rk-kb{display:flex;gap:8px;align-items:center;padding:10px;padding-top:max(10px,env(safe-area-inset-top));color:#fff}
#rkKotak .rk-kb b{flex:1}
#rkKotak button,#rkKotak a{font:inherit;background:#fff2;color:#fff;border:none;border-radius:9px;padding:8px 12px;text-decoration:none;cursor:pointer}
#rkKotak .rk-kimg{flex:1;display:flex;align-items:center;justify-content:center;min-height:0;padding:6px}
#rkKotak img{max-width:100%;max-height:100%;object-fit:contain}
#rkKotak .rk-kn{color:#ddd;text-align:center;padding:8px 10px 16px;font-size:14px}
@media print{#rkLapis .rk-bar button,#rkLapis .rk-kawal{display:none}}`;
function pasangCSS(){ if(document.getElementById('rkCSS')) return; const s = document.createElement('style'); s.id = 'rkCSS'; s.textContent = CSS; document.head.appendChild(s); }

function lapis(tajuk){
  pasangCSS(); document.getElementById('rkLapis')?.remove();
  const w = document.createElement('div'); w.id = 'rkLapis';
  w.innerHTML = `<div class="rk-bar"><b>${tajuk}</b><button data-rk="tutup">✕ Tutup</button></div><div class="rk-isi"></div>`;
  document.body.appendChild(w);
  const sebelum = document.body.style.overflow; document.body.style.overflow = 'hidden';
  const tutup = () => { w.remove(); document.getElementById('rkKotak')?.remove(); document.body.style.overflow = sebelum; document.removeEventListener('keydown', esc_); };
  const esc_ = e => { if(e.key === 'Escape' && !document.getElementById('rkKotak')) tutup(); };
  document.addEventListener('keydown', esc_);
  w.querySelector('[data-rk="tutup"]').onclick = tutup;
  return w.querySelector('.rk-isi');
}

// Paparan gambar skrin penuh: ◀ ▶, muat turun
function kotakGambar(senarai, mula = 0, tajuk = ''){
  if(!senarai.length) return;
  document.getElementById('rkKotak')?.remove();
  let i = Math.min(mula, senarai.length - 1);
  const k = document.createElement('div'); k.id = 'rkKotak'; document.body.appendChild(k);
  const lukis = () => { const g = senarai[i];
    k.innerHTML = `<div class="rk-kb"><b>${esc(tajuk)} · ${i + 1}/${senarai.length}</b><a download="${esc((g.fail || 'gambar') + '.jpg')}" href="${g.src}">⬇ Simpan</a><button data-k="x">✕</button></div>
      <div class="rk-kimg"><img src="${g.src}" alt="${esc(g.label)}"></div>
      <div class="rk-kn">${senarai.length > 1 ? '<button data-k="-">◀</button> ' : ''}<b>${esc(g.label)}</b>${g.nota ? `<br>${esc(g.nota)}` : ''}${senarai.length > 1 ? ' <button data-k="+">▶</button>' : ''}</div>`;
    k.querySelector('[data-k="x"]').onclick = () => { k.remove(); document.removeEventListener('keydown', kk); };
    k.querySelector('[data-k="-"]')?.addEventListener('click', () => { i = (i - 1 + senarai.length) % senarai.length; lukis(); });
    k.querySelector('[data-k="+"]')?.addEventListener('click', () => { i = (i + 1) % senarai.length; lukis(); }); };
  const kk = e => { if(!document.body.contains(k)) return document.removeEventListener('keydown', kk);
    if(e.key === 'Escape'){ k.remove(); document.removeEventListener('keydown', kk); }
    else if(e.key === 'ArrowLeft'){ i = (i - 1 + senarai.length) % senarai.length; lukis(); }
    else if(e.key === 'ArrowRight'){ i = (i + 1) % senarai.length; lukis(); } };
  document.addEventListener('keydown', kk); lukis();
}

// Muat gambar order (cache) — {plat, emblem, calar[]}
function pemuat(ctx){
  const {store, fs} = ctx, OG = new Map();
  const gambar = (caw, id) => {
    const k = caw + '|' + id;
    if(!OG.has(k)) OG.set(k, fs.getDoc(fs.doc(fs.collection(store, 'lionsafari', caw, 'order_gambar'), id)).then(s => s.exists() ? s.data() : {}).catch(() => ({})));
    return OG.get(k);
  };
  const keadaanOrder = (caw, id) => fs.getDocs(fs.query(fs.collection(store, 'lionsafari', caw, 'foto_keadaan'), fs.where('orderId', '==', id)))
    .then(s => s.docs.map(d => d.data()).sort((a, b) => (a.masa || 0) - (b.masa || 0))).catch(() => []);
  return {gambar, keadaanOrder};
}
function senaraiGambar(o, g, keadaan){
  const f = normPlat(o.plat) || 'kenderaan', L = [];
  if(g?.plat) L.push({src: g.plat, label: `No. plat — ${o.plat}`, fail: `${f}-plat`});
  if(g?.emblem) L.push({src: g.emblem, label: `Emblem — ${o.plat}`, fail: `${f}-emblem`});
  (g?.calar || []).forEach((s, i) => L.push({src: s, label: `Calar / kemik ${i + 1} — ${o.plat}`, fail: `${f}-calar-${i + 1}`}));
  (keadaan || []).forEach((x, i) => L.push({src: x.gambar, label: `Keadaan asal ${i + 1} — ${x.oleh || ''} ${fMasa(x.masa)}`, nota: x.nota || '', fail: `${f}-keadaan-${i + 1}`}));
  return L;
}
async function bukaGambarOrder(ctx, P, o, keadaanSedia){
  const [g, k] = await Promise.all([P.gambar(o._caw, o.id), keadaanSedia ? Promise.resolve(keadaanSedia) : P.keadaanOrder(o._caw, o.id)]);
  const L = senaraiGambar(o, g, k);
  if(!L.length) return ctx.toast ? ctx.toast('Tiada gambar untuk order ini') : alert('Tiada gambar untuk order ini');
  kotakGambar(L, 0, `${o.plat} · ${fTarikh(o.tarikh)}`);
}
const tagStatus = o => o.status === 'Batal' ? `<span class="rk-tag m">❌ Batal${o.batal?.sebab ? ': ' + esc(o.batal.sebab) : ''}</span>`
  : (o.tarikhBayar || o.bayar) ? `<span class="rk-tag h">✅ Dibayar ${esc(o.bayar?.kaedah || '')}</span>` : `<span class="rk-tag k">⏳ ${esc(o.status || 'Aktif')}</span>`;

// ================================================================
// 📸 GALERI GAMBAR ORDER — ikut tarikh & cawangan
// ctx: {store, fs:{collection, query, where, getDocs, doc, getDoc}, cawangan, log?, toast?, cawanganTetap?}
// ================================================================
export function bukaGaleri(ctx, {tarikh} = {}){
  const isi = lapis('📸 Galeri Gambar Order'), P = pemuat(ctx), {store, fs} = ctx;
  let caw = CAW_REKOD.some(c => c.id === ctx.cawangan) ? ctx.cawangan : 'mama-lion';
  let hari = tarikh || tambahHari(hariOperasi(), -1), tapis = 'semua', L = [], K = {}, giliran = 0;
  const TAPIS = [['semua', 'Semua'], ['tiadaEmblem', '⚠ Tiada emblem'], ['calar', '🔍 Ada calar'], ['keadaan', '📷 Gambar keadaan'], ['batal', '❌ Batal']];
  isi.innerHTML = `<div class="rk-kad rk-kawal"><div class="rk-baris">
      ${ctx.cawanganTetap ? `<b>${esc(namaCaw(caw))}</b>` : `<select id="rkCaw">${CAW_REKOD.map(c => `<option value="${c.id}" ${c.id === caw ? 'selected' : ''}>${c.nama}</option>`).join('')}</select>`}
      <button id="rkKelmarin">◀</button><input id="rkTarikh" type="date" value="${hari}" max="${hariOperasi()}"><button id="rkEsok">▶</button>
      <button class="rk-emas" id="rkPapar">Papar</button></div>
      <div class="rk-baris" style="margin-top:8px" id="rkTapis">${TAPIS.map(([k, n]) => `<button class="rk-chip ${k === tapis ? 'on' : ''}" data-tp="${k}">${n}</button>`).join('')}</div>
      <p class="rk-muted" style="margin:8px 0 0">Gambar order (plat, emblem, calar) diambil semasa Order Baru. Gambar keadaan diambil dari Queue (📷). Tekan kad untuk lihat semua gambar & simpan.</p></div>
    <div id="rkRingkas"></div><div class="rk-grid" id="rkGrid"></div>`;
  const $ = s => isi.querySelector(s);
  const lukis = () => {
    const ada = o => o.gambar ? true : null;
    const n = L.length, bayar = L.filter(o => o.status !== 'Batal'), plat = L.filter(o => o.gambar?.plat).length,
      emb = L.filter(o => o.gambar?.emblem).length, cal = L.reduce((s, o) => s + (o.gambar?.calar || 0), 0), kd = Object.values(K).reduce((s, x) => s + x.length, 0);
    $('#rkRingkas').innerHTML = `<div class="rk-kad"><div class="rk-stat">
      <div><b>${n}</b>order (${bayar.length} sah)</div><div><b>${plat}/${n}</b>gambar plat</div><div><b>${emb}/${n}</b>gambar emblem</div>
      <div><b>${cal}</b>gambar calar</div><div><b>${kd}</b>gambar keadaan</div></div>
      ${n && emb < n ? `<p class="rk-muted" style="margin:8px 0 0">⚠ ${n - emb} order tiada gambar emblem${L.some(o => !o.gambar) ? ' (order lama / dari Apps Pelanggan mungkin tiada rekod gambar)' : ''}.</p>` : ''}</div>`;
    const S = L.filter(o => tapis === 'semua' ? true : tapis === 'tiadaEmblem' ? !o.gambar?.emblem : tapis === 'calar' ? (o.gambar?.calar || 0) > 0
      : tapis === 'keadaan' ? (K[o.id] || []).length > 0 : o.status === 'Batal');
    $('#rkGrid').innerHTML = S.length ? S.map(o => `<div class="rk-g ${o.status === 'Batal' ? 'batal' : ''}" data-og="${o.id}">
      <div class="rk-ft"><div data-ogf="${o.id}|plat">${ada(o) === null ? 'tiada rekod' : o.gambar.plat ? '⏳' : 'tiada plat'}<span>Plat</span></div><div data-ogf="${o.id}|emblem">${o.gambar?.emblem ? '⏳' : 'tiada emblem'}<span>Emblem</span></div></div>
      <div class="rk-gi"><span class="rk-plat">${esc(o.plat)}</span> <span class="rk-muted">${esc(o.no || '')} · ${fMasa(masaOrder(o))}</span><br>
        ${esc(o.kenderaan || '')} · ${esc(o.pakej || '')} · <b>${RM(o.jumlah)}</b><br>
        ${tagStatus(o)}${o.freeWash ? '<span class="rk-tag">🎁 Free Wash</span>' : ''}${(o.gambar?.calar || 0) ? `<span class="rk-tag k">🔍 ${o.gambar.calar} calar</span>` : ''}${(K[o.id] || []).length ? `<span class="rk-tag">📷 ${K[o.id].length} keadaan</span>` : ''}<br>
        <span class="rk-muted">${o.mo?.nama ? `🧾 MO: ${esc(o.mo.nama)}` : `Oleh: ${esc(o.dibuatOleh || o.sumber || '-')}`}</span></div></div>`).join('')
      : `<div class="rk-kad rk-muted">${n ? 'Tiada order untuk tapisan ini.' : 'Tiada order pada tarikh ini.'}</div>`;
    isi.querySelectorAll('[data-og]').forEach(el => el.onclick = () => { const o = L.find(x => x.id === el.dataset.og); if(o) bukaGambarOrder(ctx, P, o, K[o.id] || []); });
    // thumbnail: muat 3 serentak
    const id = ++giliran, q = S.filter(o => o.gambar?.plat || o.gambar?.emblem || !o.gambar);
    let j = 0; const kerja = async () => { while(j < q.length && id === giliran){ const o = q[j++]; const g = await P.gambar(caw, o.id); if(id !== giliran) return;
      ['plat', 'emblem'].forEach(t => { const el = isi.querySelector(`[data-ogf="${o.id}|${t}"]`); if(!el) return;
        if(g[t]){ el.style.backgroundImage = `url(${g[t]})`; el.firstChild.nodeType === 3 && (el.firstChild.textContent = ''); } else if(el.firstChild?.nodeType === 3) el.firstChild.textContent = t === 'plat' ? 'tiada plat' : 'tiada emblem'; }); } };
    kerja(); kerja(); kerja();
  };
  const muat = async () => {
    hari = $('#rkTarikh').value || hari; if($('#rkCaw')) caw = $('#rkCaw').value;
    $('#rkGrid').innerHTML = '<div class="rk-kad rk-muted">⏳ Memuatkan…</div>'; $('#rkRingkas').innerHTML = '';
    try{
      const [s, k] = await Promise.all([fs.getDocs(fs.query(fs.collection(store, 'lionsafari', caw, 'order'), fs.where('tarikh', '==', hari))),
        fs.getDocs(fs.query(fs.collection(store, 'lionsafari', caw, 'foto_keadaan'), fs.where('tarikh', '==', hari))).catch(() => ({docs: []}))]);
      L = s.docs.map(d => ({id: d.id, _caw: caw, ...d.data()})).filter(o => !o.latihan).sort((a, b) => masaOrder(a) - masaOrder(b));
      K = {}; k.docs.forEach(d => { const x = d.data(); (K[x.orderId] = K[x.orderId] || []).push(x); });
      Object.values(K).forEach(a => a.sort((x, y) => (x.masa || 0) - (y.masa || 0)));
      ctx.log?.('Galeri gambar order', `${namaCaw(caw)} · ${hari} · ${L.length} order`);
      lukis();
    }catch(e){ $('#rkGrid').innerHTML = `<div class="rk-kad" style="color:#b91c1c">⚠ ${esc(e.code || e.message)}</div>`; }
  };
  $('#rkPapar').onclick = muat;
  $('#rkTarikh').onchange = muat; $('#rkCaw')?.addEventListener('change', muat);
  $('#rkKelmarin').onclick = () => { $('#rkTarikh').value = tambahHari($('#rkTarikh').value || hari, -1); muat(); };
  $('#rkEsok').onclick = () => { const t = tambahHari($('#rkTarikh').value || hari, 1); if(t > hariOperasi()) return; $('#rkTarikh').value = t; muat(); };
  $('#rkTapis').onclick = e => { const b = e.target.closest('[data-tp]'); if(!b) return; tapis = b.dataset.tp; isi.querySelectorAll('[data-tp]').forEach(x => x.classList.toggle('on', x === b)); lukis(); };
  muat();
}

// ================================================================
// 🔎 SEJARAH PELANGGAN — cari ikut no. plat atau no. telefon, satu / kedua-dua cawangan
// ctx: {store, fs, cawangan, log?, toast?, sorokTelefon?}
// ================================================================
export function bukaSejarah(ctx, {cari = ''} = {}){
  const isi = lapis('🔎 Sejarah Pelanggan'), P = pemuat(ctx), {store, fs} = ctx;
  let caw = 'semua';
  isi.innerHTML = `<div class="rk-kad rk-kawal">
      <div class="rk-baris"><input id="rkQ" placeholder="No. plat (cth WUR 232) atau no. telefon" style="flex:2;min-width:200px;text-transform:uppercase" value="${esc(cari)}">
      <select id="rkCawS"><option value="semua">Kedua-dua cawangan</option>${CAW_REKOD.map(c => `<option value="${c.id}">${c.nama}</option>`).join('')}</select>
      <button class="rk-emas" id="rkCari">🔍 Cari</button></div>
      <p class="rk-muted" style="margin:8px 0 0">Semua lawatan, pakej, bayaran, MO & gambar kenderaan. Baca sahaja.${ctx.sorokTelefon ? ' No. telefon disorok (PDPA).' : ''} Setiap carian direkod dalam log.</p></div>
    <div id="rkHasil"></div>`;
  const $ = s => isi.querySelector(s);
  const tel = t => ctx.sorokTelefon ? sorokTel(t) : t;
  const cariOrder = async c => {
    const W = CAW_REKOD.filter(x => caw === 'semua' || x.id === caw);
    const hasil = await Promise.all(W.map(w => fs.getDocs(fs.query(fs.collection(store, 'lionsafari', w.id, 'order'),
      c.jenis === 'telefon' ? fs.where('telefon', '==', c.nilai) : fs.where('plat', 'in', c.bentuk)))
      .then(s => s.docs.map(d => ({id: d.id, _caw: w.id, ...d.data()}))).catch(e => { console.warn('sejarah', w.id, e); return []; })));
    return hasil.flat().filter(o => !o.latihan && (c.jenis === 'telefon' || normPlat(o.plat) === c.nilai))
      .sort((a, b) => (b.masaBayar || masaOrder(b)) - (a.masaBayar || masaOrder(a)));
  };
  const papar = (c, L) => {
    if(!L.length){ $('#rkHasil').innerHTML = `<div class="rk-kad rk-muted">Tiada rekod untuk ${c.jenis === 'telefon' ? 'no. telefon' : 'no. plat'} ini${c.jenis === 'plat' ? ' — cuba cari dengan no. telefon pelanggan' : ''}.</div>`; return; }
    const r = ringkasSejarah(L), akhir = L[0], ahli = L.find(o => o.ahli)?.ahli;
    const telAkhir = L.find(o => o.telefon)?.telefon || '';
    $('#rkHasil').innerHTML = `<div class="rk-kad">
        <div class="rk-baris" style="justify-content:space-between"><div><b style="font-size:18px">${esc(akhir.nama || 'Pelanggan')}</b>
          ${ahli ? `<span class="rk-tag h">⭐ Ahli ${esc(ahli.kod || '')}</span>` : '<span class="rk-tag">Bukan ahli</span>'}<br>
          <span class="rk-muted">${telAkhir ? '📞 ' + esc(tel(telAkhir)) + ' · ' : ''}${r.plat.map(p => `<span class="rk-plat">${esc(p)}</span>`).join(' ')}</span></div>
          ${c.jenis === 'plat' && telAkhir ? `<button id="rkSemuaKend">🚗 Semua kenderaan pelanggan ini</button>` : ''}</div>
        <div class="rk-stat" style="margin-top:10px"><div><b>${r.lawatan}</b>lawatan</div><div><b>${RM(r.belanja)}</b>jumlah dibayar</div>
          <div><b>${r.freeWash}</b>Free Wash</div><div><b>${r.terakhir ? fTarikh(r.terakhir).split(', ')[1] : '-'}</b>lawatan terakhir</div>
          <div><b>${r.pertama ? fTarikh(r.pertama).split(', ')[1] : '-'}</b>lawatan pertama</div><div><b style="font-size:14px">${esc(r.pakejKerap || '-')}</b>pakej kerap</div></div>
        ${r.batal ? `<p class="rk-muted" style="margin:8px 0 0">❌ ${r.batal} order dibatalkan (tidak dikira).</p>` : ''}</div>
      <div class="rk-kad"><b>Sejarah lawatan (${L.length})</b>${L.map(o => `<div class="rk-v">
        <div class="rk-th" data-sg="${o._caw}|${o.id}">${o.gambar?.plat || !o.gambar ? '⏳' : '📷'}</div>
        <div style="flex:1;min-width:0"><b>${fTarikh(o.tarikhBayar || o.tarikh)}</b> <span class="rk-muted">${fMasa(o.masaBayar || masaOrder(o))} · ${esc(namaCaw(o._caw))} · ${esc(o.no || '')}</span><br>
          <span class="rk-plat">${esc(o.plat)}</span> ${esc(o.kenderaan || '')} · ${tagStatus(o)}${o.freeWash ? '<span class="rk-tag">🎁 Free Wash</span>' : ''}<br>
          <span style="font-size:13px">${itemOrder(o).filter(([n]) => n).map(([n, h]) => `${esc(n)} ${RM(h)}`).join(' · ')}</span>
          ${Number(o.diskaun) ? `<br><span class="rk-muted">Diskaun ${RM(o.diskaun)}</span>` : ''}<br>
          <b>${RM(o.jumlah)}</b> <span class="rk-muted">${o.mo?.nama ? `· 🧾 MO ${esc(o.mo.nama)}` : ''}${o.dibuatOleh ? ` · Order: ${esc(o.dibuatOleh)}` : ''}${o.dibayarOleh ? ` · Bayar: ${esc(o.dibayarOleh)}` : ''}</span>
          ${o.catatan ? `<br><span class="rk-muted">📝 ${esc(o.catatan)}</span>` : ''}</div></div>`).join('')}</div>`;
    $('#rkSemuaKend')?.addEventListener('click', () => { $('#rkQ').value = telAkhir; jalan(); });
    isi.querySelectorAll('[data-sg]').forEach(el => { const [cw, id] = el.dataset.sg.split('|'), o = L.find(x => x.id === id && x._caw === cw);
      el.onclick = () => bukaGambarOrder(ctx, P, o);
      if(o.gambar?.plat || !o.gambar) P.gambar(cw, id).then(g => { const s = g.plat || g.emblem; if(s){ el.style.backgroundImage = `url(${s})`; el.textContent = ''; } else el.textContent = '📷'; }); });
  };
  const jalan = async () => {
    const c = jenisCarian($('#rkQ').value); caw = $('#rkCawS').value;
    if(!c) return ctx.toast ? ctx.toast('Isi no. plat atau no. telefon') : null;
    $('#rkHasil').innerHTML = '<div class="rk-kad rk-muted">⏳ Mencari…</div>';
    try{
      const L = await cariOrder(c);
      ctx.log?.('Sejarah pelanggan', `${c.jenis === 'telefon' ? 'telefon ' + sorokTel(c.nilai) : 'plat ' + c.nilai} · ${caw === 'semua' ? 'kedua-dua cawangan' : namaCaw(caw)} · ${L.length} rekod`);
      papar(c, L);
    }catch(e){ $('#rkHasil').innerHTML = `<div class="rk-kad" style="color:#b91c1c">⚠ ${esc(e.code || e.message)}</div>`; }
  };
  $('#rkCari').onclick = jalan; $('#rkQ').addEventListener('keydown', e => { if(e.key === 'Enter') jalan(); });
  if(cari) jalan(); else setTimeout(() => $('#rkQ').focus(), 50);
}
