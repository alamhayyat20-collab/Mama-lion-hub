// 📑 IMPORT PINTAR — paparan & simpanan (24 Dis 2026). Logik pembacaan: import-lib.js.
// Fail dibaca DALAM peranti (pdf.js & Tesseract dalam vendor/); tiada penyata dihantar ke perkhidmatan luar.
// Firestore (pemilik & pegawai kewangan):
//   akaun/syarikat/import/{id}       rekod setiap import {jenis bank|resit, nama, hash, status, ringkas, cap[], padan[], oleh, masa}
//   akaun/syarikat/import_data/{id}  fail asal (kepingan base64) & keputusan setiap baris (JSON) — tidak boleh diubah / dipadam (jejak audit)
//   Rekod baharu: akaun/{unit}/entri/ib-{cap} (baris penyata) · ir-{hash} (resit) — id tetap, jadi import semula tidak menggandakan rekod.
import { VERSI_IMPORT, bacaPenyataBank, bacaJadual, bacaResit, kenalJenis, teksRosak, kemasOCR, cariAmaun, cadangKategori, padankan, rekodBankDariJurnal, capTransaksi, bezaHari } from './import-lib.js?v=2026.12.24-1';

const MAKS_FAIL = 8 * 1024 * 1024, KEPING = 700000, MAKS_OCR = 12, SEHALAMAN = 40;
const V = p => new URL('./vendor/' + p, import.meta.url).href;
let pdfjs = null, tess = null;
async function muatPdf(){ if(pdfjs) return pdfjs; const m = await import(V('pdfjs/pdf.min.js')); m.GlobalWorkerOptions.workerSrc = V('pdfjs/pdf.worker.min.js'); return pdfjs = m; }
async function muatOCR(kemajuan){
  if(tess) return tess;
  if(!window.Tesseract) await new Promise((ok, x) => { const s = document.createElement('script'); s.src = V('tesseract/tesseract.min.js'); s.onload = ok; s.onerror = () => x(new Error('Gagal memuat pembaca gambar (semak internet)')); document.head.appendChild(s); });
  kemajuan?.('Menyediakan pembaca gambar (kali pertama ±8 MB)…');
  tess = await window.Tesseract.createWorker(['eng', 'msa'], 1, {workerPath: V('tesseract/worker.min.js'), corePath: V('tesseract/tesseract-core-simd-lstm.wasm.js'), langPath: V('tesseract').replace(/\/$/, ''), gzip: true});
  await tess.setParameters({tessedit_pageseg_mode: '6', preserve_interword_spaces: '1'});
  return tess;
}
// Mod 6 (baris demi baris) mengekalkan amaun di lajur kanan. Jika hampir tiada amaun dijumpai, cuba mod 4 dan ambil yang lebih baik.
async function ocr(kanvas, kemajuan){
  const w = await muatOCR(kemajuan), baca = async () => (await w.recognize(kanvas)).data.text.split('\n').map(kemasOCR).filter(Boolean), bil = l => l.reduce((n, b) => n + cariAmaun(b).length, 0);
  const a = await baca(); if(bil(a) >= 2) return a;
  await w.setParameters({tessedit_pageseg_mode: '4'}); try{ const b = await baca(); return bil(b) > bil(a) ? b : a; } finally { await w.setParameters({tessedit_pageseg_mode: '6'}); }
}
// Kelabu + regang kontras supaya foto resit lebih jelas
function kemasKanvas(img, w, h){
  const k = Math.max(1, Math.min(3, 1600 / w)) * Math.min(1, 2600 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  const D = g.getImageData(0, 0, c.width, c.height), d = D.data, H = new Uint32Array(256); for(let i = 0; i < d.length; i += 4){ const y = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; d[i] = y; H[y]++; }
  const n = d.length / 4; let a = 0, b = 255, t = 0; while(a < 255 && (t += H[a]) < n * .01) a++; t = 0; while(b > 0 && (t += H[b]) < n * .05) b--; const r = Math.max(40, b - a);
  for(let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, (d[i] - a) * 255 / r));
  g.putImageData(D, 0, 0); return c;
}
async function barisPdf(hal){
  const T = (await hal.getTextContent()).items.filter(i => i.str && i.str.trim()).map(i => ({s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: Math.abs(i.transform[3]) || 8})).sort((a, b) => b.y - a.y || a.x - b.x);
  const B = []; T.forEach(i => { const l = B[B.length - 1]; if(l && Math.abs(l.y - i.y) <= Math.max(2, i.h * .4)) l.t.push(i); else B.push({y: i.y, t: [i]}); });
  return B.map(l => { let o = '', x = null; l.t.sort((a, b) => a.x - b.x).forEach(i => { if(x !== null) o += i.x - x > i.h * 1.2 ? '   ' : i.x - x > i.h * .12 ? ' ' : ''; o += i.s; x = i.x + i.w; }); return o; });
}
async function bacaPdf(buf, kemajuan){
  const P = await muatPdf(), tugas = P.getDocument({data: buf.slice(0), isEvalSupported: false});
  tugas.onPassword = (cuba, sebab) => { const p = prompt(sebab === 2 ? 'Kata laluan PDF salah. Cuba lagi:' : 'PDF ini berkunci. Masukkan kata laluan PDF (tidak disimpan):', ''); if(p === null) tugas.destroy(); else cuba(p); };
  let d; try{ d = await tugas.promise; }catch(e){ throw new Error(/password|destroy/i.test(e.name + e.message) ? 'PDF berkunci — kata laluan tidak dimasukkan' : 'PDF tidak dapat dibuka: ' + e.message); }
  let baris = []; for(let i = 1; i <= d.numPages; i++){ if(i % 5 === 1) kemajuan(`Membaca muka ${i}/${d.numPages}…`); baris.push(...await barisPdf(await d.getPage(i))); }
  const lukis = async (n, skala) => { const h = await d.getPage(n), v = h.getViewport({scale: skala}), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; await h.render({canvasContext: c.getContext('2d'), viewport: v}).promise; return c; };
  let pakaiOCR = false;
  if(teksRosak(baris.join('\n'))){ pakaiOCR = true; baris = []; if(d.numPages > MAKS_OCR) throw new Error(`PDF ini ialah imbasan ${d.numPages} muka (had ${MAKS_OCR}). Muat turun penyata asal daripada bank, atau pecahkan fail.`);
    for(let i = 1; i <= d.numPages; i++){ kemajuan(`Membaca imbasan muka ${i}/${d.numPages}…`); const c = await lukis(i, 2.4); baris.push(...await ocr(kemasKanvas(c, c.width, c.height), kemajuan)); } }
  const pratonton = async () => (await lukis(1, 1.4)).toDataURL('image/jpeg', .75);
  return {baris, ocr: pakaiOCR, muka: d.numPages, pratonton};
}
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const keB64 = f => new Promise((ok, x) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = x; r.readAsDataURL(f); });

const TINDAKAN = {
  padan: '🔗 Sudah ada rekod', belanja: '💸 Belanja', pembelian: '📦 Pembelian', lunas: '✅ Bayar hutang pembekal', pinjaman: '🤝 Pinjaman pihak berkaitan', jualan: '🧾 Hasil media / iklan', jurnal: '📒 Akaun lejar lain', abai: '⏭ Jangan rekod'};
const SEBAB = ['Jualan QR / kad: sudah direkod oleh apps kaunter', 'Bank-in tunai: rekod di Bank-in Tunai (CDM)', 'Pindahan antara akaun bank syarikat', 'Gaji: rekod di Pekerja → Penyata Gaji', 'Caruman berkanun: rekod di Pekerja → Penyata Gaji', 'Transaksi dibatalkan / dipulangkan oleh bank', 'Lain-lain'];
const REKOD = ['belanja', 'pembelian', 'lunas', 'pinjaman', 'jualan', 'jurnal'];

export function modulImport(ctx){
  const {store, fs, esc, RM, fmtTarikh, toast, bukaModal, tutupModal, PUSAT, unit: UNIT, namaUnit, colFor} = ctx;
  const {collection, doc, getDoc, getDocs, setDoc, updateDoc, query, where, writeBatch, serverTimestamp, arrayUnion} = fs;
  const cImp = () => collection(store, 'akaun', 'syarikat', 'import'), cData = () => collection(store, 'akaun', 'syarikat', 'import_data');
  const tk = t => t ? `${fmtTarikh(t)} ${t.slice(0, 4)}` : '—';
  const S = {F: [], buka: -1, mesej: '', sibuk: false, lama: null, jenis: 'auto'};
  const kotak = () => document.getElementById('ipKotak');
  const lukis = () => { const k = kotak(); if(k){ k.innerHTML = isi(); pasangIsi(); } };
  const pesan = m => { S.mesej = m; const e = document.getElementById('ipMesej'); if(e) e.textContent = m; };
  const muatLama = async (paksa) => { if(!S.lama || paksa) S.lama = (await getDocs(cImp())).docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => (b.masa || 0) - (a.masa || 0)); return S.lama; };

  // ---------- Paparan utama ----------
  const html = () => `<div class="card noprint"><h3 style="margin-top:0">📑 Import pintar — penyata bank, resit & invois</h3>
    <p class="muted" style="margin-top:0">Muat naik <b>PDF, gambar, Excel atau CSV</b>. Apps membaca, memadankan dengan rekod sedia ada, dan anda semak dahulu. <b>Tiada apa masuk lejar sebelum anda sahkan.</b> Fail dibaca dalam peranti ini; fail asal disimpan untuk juruaudit.</p>
    <div id="ipKotak">${isi()}</div></div>`;
  function isi(){
    const f = S.F[S.buka];
    return `<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><select id="ipJenis" style="width:auto;margin:0">${[['auto', 'Kenal pasti sendiri'], ['bank', 'Penyata bank'], ['resit', 'Resit / invois']].map(([v, l]) => `<option value="${v}" ${v === S.jenis ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <label class="primary" style="padding:10px 12px;border-radius:9px;cursor:pointer;background:#1F3A68;color:#fff;font-size:14px;margin:0${S.sibuk ? ';opacity:.5;pointer-events:none' : ''}">📂 Pilih fail<input type="file" id="ipFail" multiple accept=".pdf,.xlsx,.xls,.csv,image/*,application/pdf" style="display:none" data-pf-abai></label>
      <button id="ipSejarah">📚 Rekod import</button></div>
      <div id="ipMesej" class="muted" style="margin-top:8px" role="status">${esc(S.mesej)}</div>
      ${S.F.length ? `<div style="margin-top:8px">${S.F.map((x, i) => `<div class="row" style="justify-content:space-between;gap:8px;padding:8px 10px;border:1px solid ${i === S.buka ? '#C9A646' : '#e5e7eb'};border-radius:10px;margin-bottom:6px"><span style="min-width:0;overflow-wrap:anywhere">${x.ralat ? '⚠' : x.siap ? '✅' : x.jenis === 'bank' ? '🏦' : '🧾'} <b>${esc(x.nama)}</b><br><span class="${x.ralat ? 'neg' : 'muted'}" style="font-size:12px">${esc(x.ralat || x.siap || x.nota || '')}</span></span>
        <span class="row" style="gap:4px;flex-wrap:nowrap">${x.ralat || x.siap ? '' : `<button class="small ${i === S.buka ? '' : 'primary'}" data-ipbuka="${i}">${i === S.buka ? 'Tutup' : 'Semak'}</button>`}<button class="small" data-ipbuang="${i}" aria-label="Buang dari senarai">✕</button></span></div>`).join('')}</div>` : ''}
      ${f && !f.siap && !f.ralat ? (f.jenis === 'bank' ? panelBank(f) : panelResit(f)) : ''}`;
  }
  function pasangIsi(){
    const q = s => kotak().querySelector(s), qa = s => kotak().querySelectorAll(s);
    q('#ipJenis').onchange = e => { S.jenis = e.target.value; };
    q('#ipFail').onchange = e => { const l = [...e.target.files]; e.target.value = ''; if(l.length) proses(l); };
    q('#ipSejarah').onclick = sejarah;
    qa('[data-ipbuka]').forEach(b => b.onclick = () => { const i = +b.dataset.ipbuka; S.buka = S.buka === i ? -1 : i; lukis(); });
    qa('[data-ipbuang]').forEach(b => b.onclick = () => { const i = +b.dataset.ipbuang, f = S.F[i]; if(!f.siap && !f.ralat && !confirm('Buang fail ini daripada senarai? Semakan yang belum disimpan akan hilang.')) return; S.F.splice(i, 1); S.buka = -1; lukis(); });
    const f = S.F[S.buka]; if(f && !f.siap && !f.ralat) f.jenis === 'bank' ? pasangBank(f) : pasangResit(f);
  }

  // ---------- Baca fail ----------
  async function proses(senarai){
    S.sibuk = true; lukis(); await ctx.sediaBank(); await muatLama(true).catch(e => { console.warn('import lama', e); S.lama = []; });
    for(const f of senarai){
      const x = {nama: f.name.slice(0, 120), saiz: f.size, mime: f.type || '', fail: f};
      try{
        pesan(`Membaca ${f.name}…`); if(f.size > MAKS_FAIL) throw new Error('Fail melebihi 8 MB. Pecahkan atau kecilkan fail.');
        const buf = await f.arrayBuffer(); x.hash = hex(await crypto.subtle.digest('SHA-256', buf)).slice(0, 32);
        if(S.F.some(y => y.hash === x.hash && !y.ralat && !y.siap)) throw new Error('Fail yang sama sudah ada dalam senarai');
        x.lama = S.lama.filter(y => y.hash === x.hash);
        let P = null, baris = null;
        if(/\.(xlsx|xls|csv)$/i.test(f.name)){
          const helaian = /\.csv$/i.test(f.name) ? [ctx.csvKeJadual(await f.text())] : await (async () => { const X = await ctx.muatXLSX(), wb = X.read(buf, {cellDates: true}); return wb.SheetNames.map(n => X.utils.sheet_to_json(wb.Sheets[n], {header: 1, defval: '', raw: true})); })();
          const kepala = helaian.map(h => (h[0] || []).map(k => String(k).trim().toLowerCase()));
          if(kepala.some(k => k.includes('jenis') && k.includes('tarikh'))){ ctx.templat(f); pesan('Fail ini menggunakan templat apps — disambung di bahagian "Import dari Excel" di bawah.'); continue; }
          P = helaian.map(bacaJadual).find(p => p?.tx.length); if(!P) throw new Error('Lajur tidak dikenali. Pastikan ada tajuk lajur Tarikh, Butiran, dan Debit / Kredit atau Amaun.');
          x.jenis = 'bank';
        } else {
          const pdf = /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name), r = pdf ? await bacaPdf(buf, pesan) : await bacaGambar(f);
          baris = r.baris; x.ocr = r.ocr; x.pratonton = await r.pratonton(); x.pdf = pdf;
          x.jenis = S.jenis === 'auto' ? kenalJenis(baris.join('\n')) : S.jenis;
          if(x.jenis === 'bank') P = bacaPenyataBank(baris, {hariIni: ctx.today()});
        }
        if(x.jenis === 'bank'){ if(!P.tx.length) throw new Error('Tiada transaksi dapat dibaca. Jika ini resit, pilih "Resit / invois" dan cuba lagi.'); x.P = P; await sediaBankFail(x); }
        else { x.R = bacaResit(baris, {hariIni: ctx.today()}); await sediaResitFail(x); }
      }catch(e){ console.warn('import', e); x.ralat = e.code === 'permission-denied' ? 'Akses ditolak — hanya pemilik & pegawai kewangan' : e.message || 'Fail tidak dapat dibaca'; }
      S.F.push(x);
    }
    S.sibuk = false; S.mesej = ''; if(S.buka < 0 || !S.F[S.buka] || S.F[S.buka].siap) S.buka = S.F.findIndex(x => !x.ralat && !x.siap); lukis();
  }
  async function bacaGambar(f){
    const u = URL.createObjectURL(f), img = await new Promise((ok, x) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => x(new Error('Gambar tidak dapat dibuka. Guna JPG atau PNG.')); i.src = u; });
    pesan('Membaca gambar…'); const baris = await ocr(kemasKanvas(img, img.naturalWidth, img.naturalHeight), pesan);
    return {baris, ocr: true, pratonton: async () => { const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = img.naturalWidth * k; c.height = img.naturalHeight * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); return c.toDataURL('image/jpeg', .75); }};
  }
  const geser = (t, n) => new Date(Date.parse(t) + n * 86400000).toISOString().slice(0, 10);
  const docs = s => s.docs.map(d => ({id: d.id, ...d.data()}));
  /** Rekod semua unit antara dua tarikh (termasuk hutang yang dilunaskan dalam tempoh itu) */
  async function rekodTempoh(a, b){
    const ba = a.slice(0, 7), bb = b.slice(0, 7), entri = {}, bankin = {};
    await Promise.all([...UNIT.map(async u => { const [x, y] = await Promise.all([getDocs(query(colFor(u.id), where('bulan', '>=', ba), where('bulan', '<=', bb))), getDocs(query(colFor(u.id), where('tarikh_lunas', '>=', a), where('tarikh_lunas', '<=', b)))]);
      entri[u.id] = [...new Map([...docs(x), ...docs(y)].map(e => [e.id, e])).values()]; }),
      ...ctx.cawangan.map(async c => { bankin[c.id] = docs(await getDocs(query(collection(store, 'kakitangan', c.id, 'bankin'), where('bulan', '>=', ba), where('bulan', '<=', bb)))); })]);
    const [pj, mj] = await Promise.all([getDocs(ctx.colPJ()), getDocs(ctx.colJurnal())]);
    return {entri, bankin, pendahuluan: docs(pj), manual: docs(mj), aset: []};
  }

  // ---------- PENYATA BANK ----------
  async function sediaBankFail(x){
    const T = x.P.tx, t = T.map(y => y.tarikh).sort(); x.mula = t[0]; x.tamat = t[t.length - 1]; pesan('Memadankan dengan rekod sedia ada…');
    const ak = ctx.akaunBank().find(a => a.akhir === x.P.akhir); x.akaun = ak ? ak.id : '';
    x.D = await rekodTempoh(geser(x.mula, -7), geser(x.tamat, 7));
    x.hutang = (await Promise.all(UNIT.map(async u => docs(await getDocs(query(colFor(u.id), where('hutang', '==', true)))).map(e => ({...e, unit: u.id}))))).flat().filter(e => !e.lunas && !e.batal);
    x.tapis = 'semak'; x.muka = 0; padanBank(x);
  }
  const kodAkaun = x => x.akaun === '__tunai' ? '1010' : x.akaun === '__petty' ? '1020' : '1030';
  function padanBank(x){
    const T = x.P.tx, bank = kodAkaun(x) === '1030', siap = S.lama.filter(y => y.jenis === 'bank' && y.status === 'siap'); capTransaksi(T, x.P.akhir || x.akaun);
    const pernah = new Set(siap.flatMap(y => y.cap || [])), guna = new Set(siap.flatMap(y => y.padan || [])); T.forEach(y => { delete y.padan; });
    x.rekod = rekodBankDariJurnal(ctx.binaJurnal(x.D), kodAkaun(x)); padankan(T.filter(y => !pernah.has(y.cap)), x.rekod, {guna});
    const hutang = [...x.hutang];
    T.forEach(y => {
      const c = cadangKategori(y.perkara, y.arah); y.k = {tindakan: '', unit: PUSAT, kategori: '', perkara: y.perkara.slice(0, 120), sebab: '', pihak: '', kod: '', hutang: '', ok: false}; y.lama = pernah.has(y.cap);
      if(y.lama) return Object.assign(y.k, {tindakan: 'abai', sebab: 'Sudah diproses dalam import terdahulu', ok: true});
      if(y.padan) return Object.assign(y.k, {tindakan: 'padan', ok: y.padan.kuat && (y.sah || y.baki === null)});
      const h = y.arah === 'keluar' ? hutang.findIndex(e => Math.round(e.amaun * 100) === Math.round(y.amaun * 100) && e.tarikh <= y.tarikh) : -1;
      if(h >= 0){ const e = hutang.splice(h, 1)[0]; return Object.assign(y.k, {tindakan: 'lunas', hutang: e.unit + '/' + e.id}); }
      Object.assign(y.k, {tindakan: c.tindakan || '', kategori: c.kategori || '', sebab: c.sebab || ''});
      if(!bank && y.k.tindakan === 'abai') y.k.tindakan = '';
    });
    x.nota = `${T.length} transaksi · ${tk(x.mula)} – ${tk(x.tamat)}`;
  }
  const tapisan = {semak: ['Perlu disemak', y => !y.k.ok], padan: ['Sudah ada rekod', y => y.k.tindakan === 'padan'], baru: ['Rekod baharu', y => REKOD.includes(y.k.tindakan)], abai: ['Jangan rekod', y => y.k.tindakan === 'abai'], semua: ['Semua', () => true]};
  function ringkasBank(x){
    const T = x.P.tx, b = T.filter(y => y.k.ok && REKOD.includes(y.k.tindakan));
    return `<div class="row" style="gap:6px;flex-wrap:wrap;margin:10px 0">${Object.entries(tapisan).map(([k, [l, f]]) => `<button class="small ${x.tapis === k ? 'primary' : ''}" data-iptapis="${k}">${l} (${T.filter(f).length})</button>`).join('')}</div>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px"><button class="small" id="ipSahSemua">✓ Sahkan semua dalam tapisan ini</button></div>
      <div class="card" style="background:#f8fafc;box-shadow:none;border:1px solid #cbd5e1"><b>${b.length} rekod baharu disahkan</b> · keluar ${RM(b.filter(y => y.arah === 'keluar').reduce((t, y) => t + y.amaun, 0))} · masuk ${RM(b.filter(y => y.arah === 'masuk').reduce((t, y) => t + y.amaun, 0))} · ${T.filter(y => !y.k.ok).length} belum disemak
        <button class="primary" id="ipSimpanBank" style="width:100%;padding:13px;margin-top:8px" ${S.sibuk ? 'disabled' : ''}>💾 Masukkan yang disahkan ke lejar</button></div>`;
  }
  function panelBank(x){
    const P = x.P, T = P.tx, bank = ctx.akaunBank(), F = T.filter(tapisan[x.tapis][1]), hal = Math.max(1, Math.ceil(F.length / SEHALAMAN)); x.muka = Math.min(x.muka, hal - 1);
    const qr = T.filter(y => y.arah === 'masuk' && /Jualan QR/.test(y.k.sebab)), jl = x.rekod.filter(r => r.sumber === 'jualan' && r.tarikh >= x.mula && r.tarikh <= x.tamat), dipadan = new Set([...T.filter(y => y.padan && y.k.tindakan === 'padan').map(y => y.padan.ref), ...S.lama.flatMap(y => y.padan || [])]);
    const tiada = x.rekod.filter(r => r.sumber !== 'jualan' && r.tarikh >= x.mula && r.tarikh <= x.tamat && !dipadan.has(r.ref)), jum = l => l.reduce((t, r) => t + r.amaun, 0);
    return `<div class="card" style="box-shadow:none;border:1px solid #e5e7eb;padding:12px"><h3 style="margin-top:0">🏦 ${esc(P.bank || 'Senarai transaksi')} ${P.akhir ? '(' + esc(P.akhir) + ')' : ''}</h3>
      <div class="muted">${tk(x.mula)} – ${tk(x.tamat)} · masuk <b>${RM(P.masuk)}</b> · keluar <b>${RM(P.keluar)}</b>${P.bakiAkhir !== null ? ` · baki akhir <b>${RM(P.bakiAkhir)}</b>` : ''} · ${P.bilSah}/${T.length} baris tepat dengan baki berjalan</div>
      ${x.ocr ? '<div class="notice">📷 Dibaca daripada imbasan / gambar, jadi angka boleh tersilap. PDF asal daripada bank lebih tepat.</div>' : ''}
      ${P.amaran.length ? `<div class="notice"><b>⚠ Semak dahulu:</b><br>${P.amaran.map(esc).join('<br>')}</div>` : ''}
      ${x.lama.length ? `<div class="notice">Fail ini pernah diimport (${x.lama.map(y => new Date(y.masa).toLocaleDateString('en-GB')).join(', ')}). Baris yang sudah diproses tidak akan dimasukkan lagi.</div>` : ''}
      <label>Transaksi ini daripada akaun</label><select id="ipAkaun" style="max-width:360px"><option value="">— pilih akaun —</option>${bank.map(a => `<option value="${esc(a.id)}" ${a.id === x.akaun ? 'selected' : ''}>${esc(a.bank)} (${esc(a.akhir)})</option>`).join('')}<option value="__tunai" ${x.akaun === '__tunai' ? 'selected' : ''}>Bukan bank: Tunai</option><option value="__petty" ${x.akaun === '__petty' ? 'selected' : ''}>Bukan bank: Petty Cash</option></select>
      ${qr.length || jl.length ? `<p class="muted" style="font-size:13px">📊 Jualan QR / kad: penyata <b>${RM(jum(qr))}</b> · lejar <b>${RM(jum(jl))}</b> bagi tempoh sama · beza ${RM(jum(qr) - jum(jl))} (caj terminal dan tarikh kredit boleh menyebabkan beza).</p>` : ''}
      ${tiada.length ? `<details><summary><b>${tiada.length} rekod lejar tiada dalam penyata ini</b> (${RM(jum(tiada))})</summary><p class="muted" style="font-size:12px">Mungkin dibayar dari akaun bank lain, belum dikreditkan, atau tersalah rekod.</p><div class="scroll"><table>${tiada.slice(0, 100).map(r => `<tr><td>${tk(r.tarikh)}</td><td>${esc(r.teks)}</td><td class="r">${r.arah === 'keluar' ? '−' : '+'}${RM(r.amaun)}</td></tr>`).join('')}</table></div></details>` : ''}
      <div id="ipRingkas">${ringkasBank(x)}</div>
      ${x.beku ? '<div class="notice">Simpanan terdahulu belum selesai. Tekan butang simpan sekali lagi untuk menyambung. Pilihan dikunci supaya rekod tidak bercanggah.</div>' : ''}<div id="ipBaris"${x.beku ? ' inert style="opacity:.6"' : ''}>${F.slice(x.muka * SEHALAMAN, (x.muka + 1) * SEHALAMAN).map(y => barisBank(x, y)).join('') || '<p class="muted">Tiada baris dalam tapisan ini.</p>'}</div>
      ${hal > 1 ? `<div class="row" style="justify-content:center;gap:8px"><button class="small" data-ipmuka="-1" ${x.muka ? '' : 'disabled'}>‹ Sebelum</button><span class="muted">${x.muka + 1} / ${hal}</span><button class="small" data-ipmuka="1" ${x.muka < hal - 1 ? '' : 'disabled'}>Seterusnya ›</button></div>` : ''}</div>`;
  }
  const kunciSerupa = y => y.arah + '|' + y.perkara.toLowerCase().replace(/[\d\W_]+/g, ' ').trim().split(' ').slice(0, 4).join(' ');
  const o = (l, s, kosong) => (kosong ? `<option value="">${kosong}</option>` : '') + l.map(v => { const [a, b] = Array.isArray(v) ? v : [v, v]; return `<option value="${esc(a)}" ${a === s ? 'selected' : ''}>${esc(b)}</option>`; }).join('');
  function barisBank(x, y){
    const k = y.k, i = y.no, boleh = Object.entries(TINDAKAN).filter(([t]) => (t !== 'padan' || y.padan) && (t !== 'pinjaman' || x.akaun !== '__petty') && (y.arah === 'keluar' ? t !== 'jualan' : !['belanja', 'pembelian', 'lunas'].includes(t))), serupa = y.lama ? 0 : x.P.tx.filter(z => z !== y && !z.lama && !z.k.ok && kunciSerupa(z) === kunciSerupa(y)).length;
    const h = y.arah === 'keluar' ? x.hutang.filter(e => Math.round(e.amaun * 100) === Math.round(y.amaun * 100)) : [];
    const medan = k.tindakan === 'padan' ? `<div class="muted" style="font-size:13px">🔗 ${tk(y.padan.tarikh)} · ${esc(y.padan.teks)}${y.padan.kuat ? '' : ' <b>(amaun sama sahaja: pastikan betul)</b>'}</div>`
      : ['belanja', 'pembelian'].includes(k.tindakan) ? `<div class="two"><select data-ip="kategori" aria-label="Kategori">${o(k.tindakan === 'belanja' ? ctx.KAT_BELANJA : ctx.KAT_PEMBELIAN, k.kategori, '— kategori —')}</select><select data-ip="unit" aria-label="Unit">${o(UNIT.map(u => [u.id, u.nama]), k.unit)}</select></div><input data-ip="perkara" aria-label="Perkara" value="${esc(k.perkara)}">`
      : k.tindakan === 'lunas' ? `<select data-ip="hutang" aria-label="Hutang pembekal">${o(h.map(e => [e.unit + '/' + e.id, `${tk(e.tarikh)} · ${e.pembekal || e.perkara || ''}${e.invois ? ' (Inv ' + e.invois + ')' : ''} · ${RM(e.amaun)}`]), k.hutang, h.length ? '— pilih hutang —' : 'Tiada hutang dengan amaun ini')}</select>`
      : k.tindakan === 'pinjaman' ? `<select data-ip="pihak" aria-label="Pihak">${o(ctx.pihak(), k.pihak, y.arah === 'masuk' ? '— diterima daripada —' : '— dibayar balik kepada —')}</select>`
      : k.tindakan === 'jualan' ? '<div class="muted" style="font-size:13px">Direkod sebagai hasil unit Pengiklanan & Media. Jualan cucian datang dari apps kaunter, jadi tidak direkod di sini.</div>'
      : k.tindakan === 'jurnal' ? `<select data-ip="kod" aria-label="Akaun lejar">${o(ctx.akaunLejar.filter(a => a.kod !== kodAkaun(x) && !/^206/.test(a.kod)).map(a => [a.kod, a.kod + ' ' + a.nama]), k.kod, y.arah === 'masuk' ? '— akaun kredit —' : '— akaun debit —')}</select><input data-ip="perkara" aria-label="Perkara" value="${esc(k.perkara)}">`
      : k.tindakan === 'abai' ? (y.lama ? `<div class="muted" style="font-size:13px">${esc(k.sebab)}</div>` : `<select data-ip="sebab" aria-label="Sebab">${o(SEBAB, k.sebab, '— sebab —')}</select>`) : '';
    return `<div data-ipno="${i}" style="border:1px solid ${k.ok ? '#86efac' : '#e5e7eb'};border-left:5px solid ${k.ok ? '#16a34a' : '#d97706'};border-radius:10px;padding:9px 11px;margin-bottom:7px${y.lama ? ';opacity:.6' : ''}">
      <div class="row" style="justify-content:space-between;gap:8px;flex-wrap:nowrap;align-items:flex-start"><div style="min-width:0;overflow-wrap:anywhere"><b>${tk(y.tarikh)}</b>${y.sah ? '' : ' <span class="tag warn" title="Tidak dapat disemak dengan baki berjalan">⚠</span>'}<br><span class="muted" style="font-size:13px">${esc(y.perkara)}</span></div><b class="${y.arah === 'masuk' ? 'pos' : 'neg'}" style="white-space:nowrap">${y.arah === 'masuk' ? '+' : '−'}${RM(y.amaun)}</b></div>
      ${y.lama ? medan : `<div style="margin-top:6px"><select data-ip="tindakan" aria-label="Tindakan">${o(boleh, k.tindakan, '— pilih tindakan —')}</select>${medan}</div>
      <div class="row" style="gap:8px;justify-content:space-between;margin-top:6px"><label style="display:flex;gap:8px;align-items:center;margin:0"><input type="checkbox" data-ip="ok" ${k.ok ? 'checked' : ''} style="width:22px;height:22px;margin:0"> Sahkan</label>${serupa ? `<button class="small" data-ipserupa>Guna untuk ${serupa} baris serupa</button>` : ''}</div>`}</div>`;
  }
  function kurang(x, y){   // apa yang belum lengkap (kosong = sedia)
    const k = y.k; if(!k.tindakan) return 'pilih tindakan'; if(['belanja', 'pembelian'].includes(k.tindakan) && !k.kategori) return 'pilih kategori'; if(k.tindakan === 'lunas' && !x.hutang.some(e => e.unit + '/' + e.id === k.hutang)) return 'pilih hutang';
    if(k.tindakan === 'pinjaman' && !k.pihak) return 'pilih pihak'; if(k.tindakan === 'jurnal' && !k.kod) return 'pilih akaun lejar'; if(k.tindakan === 'abai' && !k.sebab) return 'pilih sebab'; return '';
  }
  function pasangBank(x){
    const K = kotak(), T = x.P.tx; const segarR = () => { K.querySelector('#ipRingkas').innerHTML = ringkasBank(x); pasangR(); };
    const pasangR = () => { K.querySelectorAll('[data-iptapis]').forEach(b => b.onclick = () => { x.tapis = b.dataset.iptapis; x.muka = 0; lukis(); });
      K.querySelector('#ipSimpanBank').onclick = () => simpanBank(x);
      K.querySelector('#ipSahSemua').onclick = () => { if(x.beku) return; const L = T.filter(tapisan[x.tapis][1]).filter(y => !y.k.ok), s = L.filter(y => !kurang(x, y)); if(!s.length) return toast(L.length ? 'Lengkapkan tindakan dahulu' : 'Tiada yang perlu disahkan');
        if(!confirm(`Sahkan ${s.length} baris?${L.length - s.length ? `\n${L.length - s.length} baris belum lengkap dan akan ditinggalkan.` : ''}`)) return; s.forEach(y => { y.k.ok = true; }); lukis(); }; };
    pasangR(); K.querySelectorAll('[data-ipmuka]').forEach(b => b.onclick = () => { x.muka += +b.dataset.ipmuka; lukis(); });
    K.querySelector('#ipAkaun').disabled = !!x.beku; K.querySelector('#ipAkaun').onchange = e => { const lama = kodAkaun(x); x.akaun = e.target.value; if(kodAkaun(x) !== lama) padanBank(x); lukis(); };
    const B = K.querySelector('#ipBaris');
    B.onchange = e => { const m = e.target.dataset.ip, el = e.target.closest('[data-ipno]'); if(!m || !el) return; const y = T.find(z => z.no === +el.dataset.ipno);
      if(m === 'ok'){ const c = e.target.checked && kurang(x, y); if(c){ toast('Belum lengkap: ' + c); y.k.ok = false; } else y.k.ok = e.target.checked; }
      else { y.k[m] = e.target.value; y.k.ok = false; if(m === 'tindakan') y.k.kategori = ''; }
      el.outerHTML = barisBank(x, y); segarR(); };
    B.onclick = e => { if(e.target.dataset.ipserupa === undefined) return; const y = T.find(z => z.no === +e.target.closest('[data-ipno]').dataset.ipno), c = kurang(x, y); if(c) return toast('Lengkapkan baris ini dahulu: ' + c);
      if(['padan', 'lunas'].includes(y.k.tindakan)) return toast('Tindakan ini mesti dibuat satu demi satu');
      const s = T.filter(z => z !== y && !z.lama && !z.k.ok && kunciSerupa(z) === kunciSerupa(y)); s.forEach(z => { z.k = {...y.k, perkara: z.k.perkara, ok: false}; }); toast(`${s.length} baris diisi sama. Semak dan sahkan.`); lukis(); };
  }
  async function simpanFailAsal(x, id){
    const ada = x.lama.find(y => y.failId && y.bilKeping); if(ada) return {failId: ada.failId, bilKeping: ada.bilKeping};
    const b = await keB64(x.fail), n = Math.ceil(b.length / KEPING); for(let i = 0; i < n; i++){ pesan(`Menyimpan fail asal ${i + 1}/${n}…`); await setDoc(doc(cData(), `${id}-f${i}`), {importId: id, jenis: 'fail', n: i, data: b.slice(i * KEPING, (i + 1) * KEPING)}); }
    return {failId: id, bilKeping: n};
  }
  const idImport = x => x.hash + (x.lama.length ? '-' + (x.lama.length + 1) : '');
  async function simpanBank(x){
    if(S.sibuk) return; const T = x.P.tx, L = T.filter(y => y.k.ok && !y.lama), R = L.filter(y => REKOD.includes(y.k.tindakan)); if(!L.length) return toast('Belum ada baris yang disahkan');
    if(!x.akaun) return toast('Pilih akaun bagi transaksi ini dahulu');
    const dua = R.filter(y => y.k.tindakan === 'lunas').map(y => y.k.hutang); if(new Set(dua).size !== dua.length) return toast('Satu hutang dipilih untuk dua bayaran — semak semula');
    if(R.length && await ctx.semakKunci(...new Set(R.map(y => y.tarikh)))) return;
    const m = ctx.mulaLejar(), awal = m ? R.filter(y => y.tarikh < m).length : 0, belum = T.filter(y => !y.k.ok).length;
    if(!confirm(`Masukkan ${R.length} rekod baharu ke lejar?\n${L.length - R.length} baris lain ditanda sudah ada rekod / jangan rekod.${belum ? `\n\n${belum} baris belum disemak: muat naik fail yang sama kemudian untuk menyambung.` : ''}${awal ? `\n\n⚠ ${awal} rekod bertarikh sebelum tarikh potong lejar dan tidak akan masuk lejar.` : ''}${x.P.amaran.length ? '\n\n⚠ Ada amaran ketepatan pada penyata ini.' : ''}`)) return;
    S.sibuk = true; lukis();
    try{
      x.beku = true; const id = idImport(x), ak = ctx.akaunBank().find(a => a.id === x.akaun), bankAkaun = ak ? {id: ak.id, bank: ak.bank, akhir: ak.akhir} : null, tunai = x.akaun === '__tunai', petty = x.akaun === '__petty', bayar = tunai ? 'Tunai' : petty ? 'Petty Cash' : 'Bank / Transfer', kodW = kodAkaun(x), F = await simpanFailAsal(x, id);
      const baris = T.map(y => ({no: y.no, tarikh: y.tarikh, perkara: y.perkara, arah: y.arah, amaun: y.amaun, baki: y.baki, sah: y.sah, cap: y.cap, keputusan: {...y.k, padan: y.k.tindakan === 'padan' ? y.padan?.ref || '' : ''}}));
      for(let i = 0; i * 400 < baris.length; i++) await setDoc(doc(cData(), `${id}-b${i}`), {importId: id, jenis: 'baris', n: i, data: JSON.stringify(baris.slice(i * 400, (i + 1) * 400))});
      const ref = doc(cImp(), id), bil = {}; L.forEach(y => { bil[y.k.tindakan] = (bil[y.k.tindakan] || 0) + 1; });
      await setDoc(ref, {jenis: 'bank', nama: x.nama, saiz: x.saiz, mime: x.mime, hash: x.hash, ...F, bilBaris: Math.ceil(baris.length / 400), bank: x.P.bank || '', akhir: x.P.akhir || '', bankAkaun, bayar, mula: x.mula, tamat: x.tamat, masuk: x.P.masuk, keluar: x.P.keluar, bakiAwal: x.P.bakiAwal ?? null, bakiAkhir: x.P.bakiAkhir ?? null, amaran: x.P.amaran, ocr: !!x.ocr,
        jumlah: T.length, belum, bil, cap: L.map(y => y.cap), padan: L.filter(y => y.k.tindakan === 'padan').map(y => y.padan.ref), status: 'proses', oleh: ctx.nama(), uid: ctx.uid(), masa: Date.now(), versi: VERSI_IMPORT});
      const asas = {importId: id, assignedUid: ctx.uid(), oleh: ctx.nama(), dicipta: serverTimestamp()};
      for(let i = 0; i < R.length; i += 200){ pesan(`Menyimpan rekod ${Math.min(i + 200, R.length)}/${R.length}…`); const w = writeBatch(store);
        R.slice(i, i + 200).forEach(y => { const k = y.k, e = {tarikh: y.tarikh, bulan: y.tarikh.slice(0, 7), amaun: y.amaun, catatan: `Import ${x.P.bank || x.nama}${x.P.akhir ? ' (' + x.P.akhir + ')' : ''} baris ${y.no}: ${y.perkara}`, importBaris: y.no, ...asas}, rId = 'ib-' + y.cap;
          if(k.tindakan === 'lunas'){ const [u, hid] = k.hutang.split('/'); return w.update(doc(colFor(u), hid), {hutang: false, lunas: true, tarikh_lunas: y.tarikh, bayar_lunas: bayar, bankAkaun_lunas: bankAkaun, rujukan_lunas: '', pemberi_lunas: null, importLunas: {importId: id, baris: y.no}, dikemaskini_oleh: ctx.nama()}); }
          if(k.tindakan === 'pinjaman') return w.set(doc(colFor(PUSAT), rId), {...ctx.entriPinjaman({terima: y.arah === 'masuk', k: k.pihak, tarikh: y.tarikh, amaun: y.amaun, bank: bankAkaun, tunai, rujukan: '', catatan: ''}), ...e});
          if(k.tindakan === 'jurnal') return w.set(doc(colFor(PUSAT), rId), {...e, jenis: 'jurnal', sumber: 'import-bank', cawangan: PUSAT, perkara: k.perkara || y.perkara, bayar, bankAkaun, baris: y.arah === 'masuk' ? [{kod: kodW, dr: y.amaun}, {kod: k.kod, cr: y.amaun}] : [{kod: k.kod, dr: y.amaun}, {kod: kodW, cr: y.amaun}]});
          if(k.tindakan === 'jualan') return w.set(doc(colFor('media'), rId), {...e, jenis: 'jualan', sumber: 'import-bank', cawangan: 'media', perkara: y.perkara, tunai: tunai || petty ? y.amaun : 0, qr: 0, kad: 0, ewallet: 0, lain: tunai || petty ? 0 : y.amaun, kereta: 0, hutang: false, guna_petty: false});
          w.set(doc(colFor(k.unit), rId), {...e, jenis: k.tindakan, sumber: 'import-bank', cawangan: k.unit, kategori: k.kategori, perkara: k.perkara || k.kategori, bayar, bankAkaun, rujukan: '', hutang: false, guna_petty: petty, petty_arah: petty ? 'keluar' : null, ...(k.tindakan === 'pembelian' ? {pembekal: '', invois: '', lunas: false} : {})}); });
        await w.commit(); }
      await updateDoc(ref, {status: 'siap', masaSiap: Date.now()});
      x.siap = `${R.length} rekod baharu dimasukkan · ${L.length - R.length} baris lain disemak${belum ? ` · ${belum} belum disemak` : ''}`; x.fail = null; toast('✅ ' + x.siap); ctx.selepas();
    }catch(e){ console.error(e); toast('⚠ Belum selesai: ' + (e.code || e.message) + '. Tekan simpan sekali lagi — rekod tidak akan berganda.'); }
    S.sibuk = false; S.mesej = ''; lukis();
  }

  // ---------- RESIT / INVOIS ----------
  async function sediaResitFail(x){
    const R = x.R; Object.assign(x, {b: {tarikh: R.tarikh, amaun: R.amaun || '', pembekal: R.pembekal, invois: R.invois, jenis: R.cadang.tindakan === 'pembelian' ? 'pembelian' : 'belanja', kategori: R.cadang.kategori || '', perkara: R.pembekal || '', unit: PUSAT, bayar: '', akaun: ''}, calon: [], pilih: ''}); x.nota = `${R.jenisDok === 'invois' ? 'Invois' : 'Resit'} · ${R.amaun ? RM(R.amaun) : 'amaun tidak dijumpai'}`; await cariCalon(x);
  }
  async function cariCalon(x){
    const {tarikh, amaun, invois} = x.b, a = Math.round((parseFloat(amaun) || 0) * 100); x.calon = []; if(!a || !/^\d{4}-\d\d-\d\d$/.test(tarikh)) return; pesan('Mencari rekod yang sepadan…');
    const D = await rekodTempoh(geser(tarikh, -31), geser(tarikh, 45)), iv = String(invois || '').replace(/\W/g, '').toLowerCase();
    Object.entries(D.entri).forEach(([u, l]) => l.forEach(e => { if(e.batal || !['belanja', 'pembelian', 'petty'].includes(e.jenis) || e.petty_arah === 'masuk') return; const sama = Math.round(e.amaun * 100) === a, h = Math.abs(bezaHari(e.tarikh, tarikh)), inv = iv.length >= 3 && String(e.invois || '').replace(/\W/g, '').toLowerCase() === iv;
      if((sama && h <= 21) || inv) x.calon.push({...e, unit: u, h, inv, sama}); }));
    x.calon.sort((p, q) => q.inv - p.inv || p.h - q.h); x.calon = x.calon.slice(0, 5); const c = x.calon[0]; x.pilih = c && (c.inv && c.sama || (c.h <= 3 && x.calon.filter(z => z.h <= 3).length === 1)) ? c.unit + '/' + c.id : x.calon.length ? '' : '__baru'; S.mesej = '';
  }
  function panelResit(x){
    const b = x.b, bank = ctx.akaunBank(), siap = x.lama.filter(y => y.status === 'siap');
    return `<div class="card" style="box-shadow:none;border:1px solid #e5e7eb;padding:12px"><h3 style="margin-top:0">🧾 Semak ${x.R.jenisDok}</h3>
      ${siap.length ? `<div class="notice">⚠ Fail yang sama sudah direkod pada ${new Date(siap[0].masa).toLocaleString('en-GB')} oleh ${esc(siap[0].oleh || '')}. Tidak perlu direkod lagi.</div>` : ''}
      <div style="display:flex;gap:14px;flex-wrap:wrap"><div style="flex:1 1 220px;max-width:340px"><img src="${x.pratonton}" alt="Resit yang dimuat naik" style="width:100%;max-height:420px;object-fit:contain;border:1px solid #e5e7eb;border-radius:8px;background:#fff"></div>
      <div style="flex:2 1 280px;min-width:0"><div class="two"><div><label>Tarikh</label><input type="date" data-ir="tarikh" value="${esc(b.tarikh)}"></div><div><label>Jumlah (RM)${x.R.yakinAmaun ? '' : ' <span class="tag warn">semak</span>'}</label><input type="number" step="0.01" inputmode="decimal" data-ir="amaun" value="${esc(b.amaun)}"></div>
        <div><label>Pembekal</label><input data-ir="pembekal" value="${esc(b.pembekal)}"></div><div><label>No. invois / resit</label><input data-ir="invois" value="${esc(b.invois)}"></div></div>
        <div class="muted" style="font-size:12px">Angka dibaca oleh apps. Bandingkan dengan gambar sebelum menyimpan.</div>
        <b style="display:block;margin-top:10px">Tindakan</b>
        ${x.calon.map(c => `<label style="display:flex;gap:8px;align-items:flex-start;margin:6px 0"><input type="radio" name="irPilih" value="${esc(c.unit + '/' + c.id)}" ${x.pilih === c.unit + '/' + c.id ? 'checked' : ''} style="width:20px;height:20px;margin:0;flex:none"><span>📎 Lampirkan pada rekod sedia ada: <b>${esc(c.perkara || c.kategori || '')}</b> · ${tk(c.tarikh)} · ${RM(c.amaun)} · ${esc(namaUnit(c.unit))}${c.dokumen?.length ? ` · ${c.dokumen.length} dokumen` : ''}${c.sama ? '' : ' <span class="tag warn">amaun berbeza</span>'}</span></label>`).join('')}
        <label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="radio" name="irPilih" value="__baru" ${x.pilih === '__baru' ? 'checked' : ''} style="width:20px;height:20px;margin:0;flex:none"> ➕ Cipta rekod baharu</label>
        <div style="${x.pilih === '__baru' ? '' : 'display:none'}"><div class="two"><div><label>Jenis</label><select data-ir="jenis">${o([['belanja', 'Belanja'], ['pembelian', 'Pembelian']], b.jenis)}</select></div><div><label>Kategori</label><select data-ir="kategori">${o(b.jenis === 'belanja' ? ctx.KAT_BELANJA : ctx.KAT_PEMBELIAN, b.kategori, '— pilih —')}</select></div>
          <div><label>Unit</label><select data-ir="unit">${o(UNIT.map(u => [u.id, u.nama]), b.unit)}</select></div><div><label>Cara bayar</label><select data-ir="bayar">${o(b.jenis === 'belanja' ? ctx.CARA_BELANJA : ctx.CARA_PEMBELIAN, b.bayar, '— pilih —')}</select></div></div>
          ${b.bayar === 'Bank / Transfer' ? `<label>Dari akaun bank</label><select data-ir="akaun">${o(bank.map(a => [a.id, `${a.bank} (${a.akhir})`]), b.akaun, '— pilih —')}</select>` : ''}${b.bayar === ctx.BAYAR_SYK ? `<label>Syarikat yang membayar</label><select data-ir="akaun">${o(ctx.pihak().filter(p => p[0].startsWith('syk:')), b.akaun, '— pilih —')}</select>` : ''}
          <label>Perkara</label><input data-ir="perkara" value="${esc(b.perkara)}"></div>
        <button class="primary" id="irSimpan" style="width:100%;padding:13px;margin-top:10px" ${S.sibuk || siap.length ? 'disabled' : ''}>💾 Sahkan & simpan</button></div></div></div>`;
  }
  function pasangResit(x){
    const K = kotak(); K.querySelectorAll('[data-ir]').forEach(e => e.onchange = async () => { const m = e.dataset.ir; x.b[m] = e.value; if(m === 'jenis') x.b.kategori = x.b.bayar = ''; if(m === 'bayar') x.b.akaun = '';
      if(['tarikh', 'amaun', 'invois'].includes(m)) await cariCalon(x).catch(er => toast('⚠ ' + (er.code || er.message))); if(['jenis', 'bayar', 'tarikh', 'amaun', 'invois'].includes(m)) lukis(); });
    K.querySelectorAll('[name="irPilih"]').forEach(e => e.onchange = () => { x.pilih = e.value; lukis(); }); K.querySelector('#irSimpan').onclick = () => simpanResit(x);
  }
  async function simpanResit(x){
    if(S.sibuk) return; const b = x.b, amaun = Math.round((parseFloat(b.amaun) || 0) * 100) / 100, baru = x.pilih === '__baru';
    if(!x.pilih) return toast('Pilih: lampirkan pada rekod sedia ada, atau cipta rekod baharu');
    if(baru){ if(!/^\d{4}-\d\d-\d\d$/.test(b.tarikh) || !(amaun > 0)) return toast('Isi tarikh & jumlah'); if(b.tarikh > ctx.today()) return toast('Tarikh belum tiba'); if(!b.kategori) return toast('Pilih kategori'); if(!b.bayar) return toast('Pilih cara bayar');
      if((b.bayar === 'Bank / Transfer' && ctx.akaunBank().length || b.bayar === ctx.BAYAR_SYK) && !b.akaun) return toast('Pilih akaun / syarikat yang membayar');
      if(x.calon.length && !confirm(`Ada ${x.calon.length} rekod dengan amaun atau no. invois yang sama. Pasti ini belanja yang BERBEZA?`)) return; if(await ctx.semakKunci(b.tarikh)) return; }
    const sedia = !baru && x.calon.find(c => c.unit + '/' + c.id === x.pilih); if(sedia && (sedia.dokumen?.length || 0) >= 5) return toast('Rekod itu sudah ada 5 dokumen');
    S.sibuk = true; lukis();
    try{
      const id = idImport(x), F = await simpanFailAsal(x, id), unit = baru ? b.unit : sedia.unit, eId = baru ? 'ir-' + x.hash.slice(0, 20) : sedia.id, dId = 'ir-' + x.hash.slice(0, 20);
      const asalPdf = x.pdf && x.saiz <= 750 * 1024, data = asalPdf ? 'data:application/pdf;base64,' + await keB64(x.fail) : x.pratonton, dok = {id: dId, nama: x.nama.replace(/\.\w+$/, '') + (asalPdf ? '.pdf' : '.jpg'), jenis: asalPdf ? 'application/pdf' : 'image/jpeg', saiz: Math.round(data.length * .75)};
      const ref = doc(cImp(), id); await setDoc(ref, {jenis: 'resit', nama: x.nama, saiz: x.saiz, mime: x.mime, hash: x.hash, ...F, ocr: !!x.ocr, dibaca: {tarikh: x.R.tarikh, amaun: x.R.amaun, pembekal: x.R.pembekal, invois: x.R.invois}, disahkan: baru ? {tarikh: b.tarikh, amaun, pembekal: b.pembekal, invois: b.invois} : null, keputusan: baru ? 'baharu' : 'lampir', entri: unit + '/' + eId, status: 'proses', oleh: ctx.nama(), uid: ctx.uid(), masa: Date.now(), versi: VERSI_IMPORT});
      await setDoc(doc(collection(store, 'akaun', unit, 'entri_dok'), dId), {nama: dok.nama, jenis: dok.jenis, saiz: dok.saiz, data, entriId: eId, kelas: 'invois', importId: id, oleh: ctx.nama(), masa: Date.now()});
      if(baru){ const by = b.bayar, ak = ctx.akaunBank().find(a => a.id === b.akaun), petty = by === 'Petty Cash';
        await setDoc(doc(colFor(unit), eId), {jenis: b.jenis, tarikh: b.tarikh, bulan: b.tarikh.slice(0, 7), cawangan: unit, amaun, kategori: b.kategori, perkara: b.perkara.trim() || b.pembekal.trim() || b.kategori, pembekal: b.pembekal.trim(), invois: b.invois.trim(), bayar: by, bankAkaun: ak && by === 'Bank / Transfer' ? {id: ak.id, bank: ak.bank, akhir: ak.akhir} : null, pemberi: ctx.pemberi(by, b.akaun), rujukan: '',
          hutang: by === 'Kredit (Hutang)', lunas: false, guna_petty: petty, petty_arah: petty ? 'keluar' : null, dokumen: [dok], sumber: 'import-resit', catatan: '', importId: id, assignedUid: ctx.uid(), oleh: ctx.nama(), dicipta: serverTimestamp()}); }
      else await updateDoc(doc(colFor(unit), eId), {dokumen: arrayUnion(dok)});
      await updateDoc(ref, {status: 'siap', masaSiap: Date.now()});
      x.siap = baru ? `Rekod baharu ${RM(amaun)} disimpan` : `Dilampirkan pada ${sedia.perkara || sedia.kategori}`; x.fail = null; toast('✅ ' + x.siap); ctx.selepas(); S.buka = S.F.findIndex(y => !y.siap && !y.ralat);
    }catch(e){ console.error(e); toast('⚠ Belum selesai: ' + (e.code || e.message) + '. Cuba lagi — rekod tidak akan berganda.'); }
    S.sibuk = false; S.mesej = ''; lukis();
  }

  // ---------- 📚 Rekod import (jejak audit) ----------
  async function sejarah(){
    try{ await muatLama(true); }catch(e){ return toast('⚠ ' + (e.code || e.message)); }
    bukaModal(`<h3 style="margin-top:0">📚 Rekod import</h3><p class="muted" style="margin-top:0">Fail asal dan keputusan setiap baris disimpan dan tidak boleh diubah.</p>${S.lama.slice(0, 100).map(y => `<div class="card" style="box-shadow:none;border:1px solid #e5e7eb;padding:10px"><b>${y.jenis === 'bank' ? '🏦' : '🧾'} ${esc(y.nama)}</b>${y.status === 'siap' ? '' : ' <span class="tag warn">belum selesai</span>'}<br><span class="muted" style="font-size:13px">${new Date(y.masa).toLocaleString('en-GB')} · ${esc(y.oleh || '')}${y.jenis === 'bank' ? ` · ${tk(y.mula)} – ${tk(y.tamat)} · ${Object.entries(y.bil || {}).map(([k, n]) => `${esc((TINDAKAN[k] || k).replace(/^\S+ /, ''))} ${n}`).join(', ')}${y.belum ? `, belum disemak ${y.belum}` : ''}` : ` · ${y.keputusan === 'lampir' ? 'dilampirkan pada rekod sedia ada' : 'rekod baharu ' + RM(y.disahkan?.amaun)}`}</span>
      <div class="row" style="gap:6px;margin-top:6px"><button class="small" data-ipturun="${esc(y.id)}">⬇ Fail asal</button>${y.jenis === 'bank' ? `<button class="small" data-ipcsv="${esc(y.id)}">⬇ Keputusan (CSV)</button>` : ''}</div></div>`).join('') || '<p class="muted">Belum ada import.</p>'}<button id="ipTutup">Tutup</button>`);
    document.getElementById('ipTutup').onclick = tutupModal;
    const turun = (blob, n) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = n; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); };
    const keping = async (id, h, n) => (await Promise.all([...Array(n).keys()].map(async i => (await getDoc(doc(cData(), `${id}-${h}${i}`))).data()?.data ?? '')));
    document.querySelectorAll('[data-ipturun]').forEach(b => b.onclick = async () => { const y = S.lama.find(z => z.id === b.dataset.ipturun); b.disabled = true; try{ const s = atob((await keping(y.failId, 'f', y.bilKeping)).join('')); turun(new Blob([Uint8Array.from(s, c => c.charCodeAt(0))], {type: y.mime || 'application/octet-stream'}), y.nama); }catch(e){ toast('⚠ ' + (e.code || e.message)); } b.disabled = false; });
    document.querySelectorAll('[data-ipcsv]').forEach(b => b.onclick = async () => { const y = S.lama.find(z => z.id === b.dataset.ipcsv); try{ const L = (await keping(y.id, 'b', y.bilBaris)).flatMap(t => JSON.parse(t || '[]')), q = v => { let s = String(v ?? ''); if(/^[=+\-@]/.test(s) && isNaN(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
      turun(new Blob(['\ufeff' + [['No', 'Tarikh', 'Butiran', 'Arah', 'Amaun', 'Baki', 'Tindakan', 'Disahkan', 'Unit', 'Kategori / akaun', 'Sebab / padanan']].concat(L.map(r => [r.no, r.tarikh, r.perkara, r.arah, r.amaun, r.baki, r.keputusan.tindakan, r.keputusan.ok ? 'Ya' : 'Belum', r.keputusan.unit, r.keputusan.kategori || r.keputusan.kod || r.keputusan.pihak || r.keputusan.hutang, r.keputusan.sebab || r.keputusan.padan])).map(r => r.map(q).join(',')).join('\n')], {type: 'text/csv;charset=utf-8'}), 'keputusan-' + y.nama.replace(/\.\w+$/, '') + '.csv'); }catch(e){ toast('⚠ ' + (e.code || e.message)); } });
  }
  return {html, pasang: pasangIsi, belumSiap: () => S.sibuk || S.F.some(x => !x.siap && !x.ralat) ? 'Import belum selesai disemak.' : ''};
}
