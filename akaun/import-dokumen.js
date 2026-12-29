// 📂 Paparan dokumen Excel / CSV, senarai "Dokumen diimport" & import TEKUN. Logik: ../dokumen-lib.js
// Simpanan (rules sedia ada, pemilik & pegawai kewangan sahaja):
//   akaun/syarikat/memo/imp-{cap}            {jenisDok:'import', nama, saiz, jenis, helaian, bahagian, tindakan:[{apa, bil, unit, oleh, masa}], oleh, masa}
//   akaun/pejabat/entri_dok/imp-{cap}__{n}   {entriId, data (base64), n}
import { KOL_TEKUN, LABEL_JENIS, HAD_FAIL, jenisHelaian, jenisFail, kemasBaris, kiraDebitKredit, barisObjek, semakTekun, jurnalTekun, bakiTekun, potong } from '../dokumen-lib.js?v=2026.12.30-1';

const HAD_BARIS = 200;
export const CSS_DOKIMP = `.dk-nama{overflow-wrap:anywhere;margin:0 0 6px}.dk-tab{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;margin-top:10px}.dk-tab button{white-space:nowrap;min-height:44px}.dk-jadual{overflow:auto;max-height:65vh;border:1px solid #e5e7eb;border-radius:10px}
.dk-jadual td{white-space:pre-wrap;min-width:64px;max-width:260px;overflow-wrap:break-word}.dk-jadual td.r{white-space:nowrap}.dk-jadual tr:nth-child(even) td{background:#f9fafb}.dk-baris{display:flex;justify-content:space-between;gap:10px;align-items:center;border-top:1px solid #eef0f2;padding:10px 0}.dk-baris>div:first-child{min-width:0}.dk-baris button{min-height:44px;white-space:nowrap;flex:none}`;

export function modulDokumen(ctx){
  const {store, fs, esc, RM, toast, fmtTarikh, muatXLSX, bacaCSVBaris, tarikhImport, muatTurun, cetakRalat = e => toast('⚠ ' + (e.code || e.message))} = ctx;
  const {collection, doc, query, where, getDoc, getDocs, setDoc, deleteDoc, serverTimestamp, writeBatch, arrayUnion} = fs;
  const $ = s => document.querySelector(s);
  const RMs = s => RM(s / 100), saizT = n => n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`;
  const masaT = m => m ? new Date(m).toLocaleString('en-GB', {day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true}) : '';
  const COL_META = () => collection(store, 'akaun', 'syarikat', 'memo');
  const refMeta = id => doc(store, 'akaun', 'syarikat', 'memo', id), refData = (id, n) => doc(store, 'akaun', 'pejabat', 'entri_dok', `${id}__${n}`);
  const COL_JURNAL = () => collection(store, 'akaun', 'syarikat', 'jurnal');
  let senarai = null, sibuk = false;

  // ---------- Baca fail → helaian [{nama, baris (nilai asal), papar (teks)}] ----------
  async function bacaHelaian(nama, buf){
    if(/\.csv$/i.test(nama)){ const baris = bacaCSVBaris(new TextDecoder().decode(buf)); return {helaian: [{nama: 'CSV', baris, papar: baris}]}; }
    const X = await muatXLSX().catch(() => { throw new Error('Gagal memuat pembaca Excel (semak internet). Cuba simpan fail sebagai CSV.'); });
    let wb; try{ wb = X.read(buf, {cellDates: true}); }catch(e){ throw new Error('Fail tidak dapat dibaca. Jika fail dikunci dengan kata laluan, buang kata laluan dahulu.'); }
    const ambil = (ws, raw) => ws?.['!ref'] ? X.utils.sheet_to_json(ws, {header: 1, defval: '', raw, blankrows: true}) : [];
    const tarikhT = v => { const t = tarikhImport(v); return t ? t.split('-').reverse().join('/') : ''; };   // sentiasa hari/bulan/tahun, bukan format Amerika
    return {wb, helaian: wb.SheetNames.map(n => { const baris = ambil(wb.Sheets[n], true), papar = ambil(wb.Sheets[n], false);
      return {nama: n, baris, papar: papar.map((r, i) => r.map((x, j) => baris[i]?.[j] instanceof Date ? tarikhT(baris[i][j]) || x : x))}; })};
  }

  // ---------- Paparan ----------
  const nomborTeks = s => /^\(?-?(rm\s*)?[\d,]+(\.\d+)?\)?$/i.test(String(s).trim());
  function htmlHelaian(h, had){
    const b = kemasBaris(h.papar); if(!b.length) return '<p class="muted">Helaian ini kosong.</p>';
    const k = jenisHelaian(h) === 'imbangan' ? kiraDebitKredit(h.baris) : null;
    return (k ? `<p style="margin:4px 0 8px"><span class="tag ${k.seimbang ? 'ok' : 'warn'}">${k.seimbang ? '✅ Debit sama dengan kredit' : `⚠ Beza ${RMs(Math.abs(k.beza))}`}</span> <span class="muted">Debit ${RMs(k.dr)} · Kredit ${RMs(k.cr)} (dikira apps, tidak termasuk baris jumlah)</span></p>` : '')
      + `<div class="dk-jadual" tabindex="0"><table>${b.slice(0, had).map(r => `<tr>${r.map(x => `<td class="${nomborTeks(x) ? 'r' : ''}">${esc(x)}</td>`).join('')}</tr>`).join('')}</table></div>`
      + (b.length > had ? `<button class="small" data-dklagi style="margin-top:8px;min-height:44px">Papar semua ${b.length} baris</button>` : '');
  }
  function pasangPaparan(el, helaian){
    let i = Math.max(0, helaian.findIndex(h => ['imbangan', 'lejar', 'tekun', 'transaksi'].includes(jenisHelaian(h)))), had = HAD_BARIS;
    const lukis = () => {
      el.innerHTML = (helaian.length > 1 ? `<div class="dk-tab">${helaian.map((h, n) => `<button class="${n === i ? 'active' : ''}" aria-pressed="${n === i}" data-dkh="${n}">${esc(h.nama)}</button>`).join('')}</div>` : '') + htmlHelaian(helaian[i], had);
      el.querySelectorAll('[data-dkh]').forEach(b => b.onclick = () => { i = +b.dataset.dkh; had = HAD_BARIS; const x = el.querySelector('.dk-tab').scrollLeft; lukis(); el.querySelector('.dk-tab').scrollLeft = x; });
      const l = el.querySelector('[data-dklagi]'); if(l) l.onclick = () => { had = Infinity; lukis(); };
    };
    lukis();
  }
  const kepala = (nama, saiz, helaian) => `<p class="dk-nama"><b>${esc(nama)}</b></p><p class="muted" style="margin:0"><span class="tag">${esc(LABEL_JENIS[jenisFail(helaian)])}</span> ${helaian.length} helaian · ${saizT(saiz)}</p>`;

  // ---------- Simpan & buka fail asal ----------
  const kapId = async buf => 'imp-' + [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
  const base64 = buf => { const u = new Uint8Array(buf); let s = ''; for(let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  // F = {nama, buf, helaian}. Pulangkan {id, baru}. Metadata ditulis terakhir: fail separuh siap tidak muncul dalam senarai.
  async function simpanFail(F){
    if(F.buf.byteLength > HAD_FAIL) throw new Error(`Fail melebihi ${saizT(HAD_FAIL)}. Kecilkan fail dahulu.`);
    const id = await kapId(F.buf); if((await getDoc(refMeta(id))).exists()) return {id, baru: false};
    const p = potong(base64(F.buf));
    for(let n = 0; n < p.length; n++) await setDoc(refData(id, n), {entriId: id, n, data: p[n]});
    await setDoc(refMeta(id), {jenisDok: 'import', nama: F.nama.slice(0, 200), saiz: F.buf.byteLength, jenis: jenisFail(F.helaian), helaian: F.helaian.map(h => h.nama).slice(0, 60), bahagian: p.length, tindakan: [], oleh: ctx.nama(), masa: Date.now(), dicipta: serverTimestamp()});
    return {id, baru: true};
  }
  const catatTindakan = (id, t) => setDoc(refMeta(id), {tindakan: arrayUnion({...t, oleh: ctx.nama(), masa: Date.now()})}, {merge: true});
  async function ambilFail(m){
    const d = await Promise.all(Array.from({length: m.bahagian}, (_, n) => getDoc(refData(m.id, n))));
    if(d.some(x => !x.exists())) throw new Error('Sebahagian fail tiada dalam simpanan.');
    const s = atob(d.map(x => x.data().data).join('')), u = new Uint8Array(s.length); for(let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return u.buffer;
  }

  // ---------- Senarai "Dokumen diimport" ----------
  const statusDok = m => m.tindakan?.length ? m.tindakan.map(t => `${t.bil} rekod ${t.apa}${t.unit ? ' · ' + t.unit : ''}`).join('; ') : 'Rujukan sahaja';
  function lukisSenarai(){
    const el = $('#dkSenarai'); if(!el) return;
    el.innerHTML = !senarai ? '<p class="muted">Memuatkan…</p>' : !senarai.length ? '<p class="muted">Belum ada dokumen disimpan.</p>'
      : senarai.map(m => `<div class="dk-baris"><div><b style="overflow-wrap:anywhere">${esc(m.nama)}</b><br><span class="muted">${esc(LABEL_JENIS[m.jenis] || '')} · ${esc(statusDok(m))}<br>${esc(masaT(m.masa))} · ${esc(m.oleh || '')}</span></div><button data-dkbuka="${esc(m.id)}">👁 Lihat</button></div>`).join('');
    el.querySelectorAll('[data-dkbuka]').forEach(b => b.onclick = () => bukaSimpanan(b.dataset.dkbuka));
  }
  async function muatSenarai(){
    if(!ctx.bolehSimpan()) return;
    lukisSenarai();
    try{ senarai = (await getDocs(query(COL_META(), where('jenisDok', '==', 'import')))).docs.map(d => ({...d.data(), id: d.id})).sort((a, b) => b.masa - a.masa); lukisSenarai(); }
    catch(e){ const el = $('#dkSenarai'); if(el) el.innerHTML = `<p class="neg">⚠ Senarai tidak dapat dimuatkan (${esc(e.code || e.message)}).</p>`; }
  }
  async function bukaSimpanan(id){
    const m = senarai.find(x => x.id === id), el = $('#dkLihat'); if(!m || !el) return;
    el.innerHTML = '<div class="card muted">Membuka dokumen…</div>'; el.scrollIntoView({behavior: 'smooth', block: 'start'});
    try{
      const buf = await ambilFail(m), {helaian} = await bacaHelaian(m.nama, buf);
      el.innerHTML = `<div class="card"><div class="section-title"><h3>👁 Dokumen</h3><button data-dktutup>✕ Tutup</button></div>${kepala(m.nama, m.saiz, helaian)}<div data-dkisi></div>
        <div class="row" style="margin-top:12px"><button data-dkturun>⬇ Muat turun fail asal</button>${m.tindakan?.length ? '' : '<button class="danger" data-dkpadam>Padam dokumen</button>'}</div></div>`;
      pasangPaparan(el.querySelector('[data-dkisi]'), helaian);
      el.querySelector('[data-dktutup]').onclick = () => { el.innerHTML = ''; };
      el.querySelector('[data-dkturun]').onclick = () => muatTurun(new Blob([buf]), m.nama);
      const pd = el.querySelector('[data-dkpadam]'); if(pd) pd.onclick = async () => {
        if(!confirm(`Padam "${m.nama}" daripada Dokumen diimport? Tindakan ini tidak boleh dibatalkan.`)) return;
        pd.disabled = true;
        try{ await deleteDoc(refMeta(id)); for(let n = 0; n < m.bahagian; n++) await deleteDoc(refData(id, n)); el.innerHTML = ''; senarai = senarai.filter(x => x.id !== id); lukisSenarai(); toast('Dokumen dipadam'); }
        catch(e){ pd.disabled = false; cetakRalat(e); } };
    }catch(e){ el.innerHTML = `<div class="card neg">⚠ ${esc(e.message)}</div>`; }
  }

  // ---------- Fail baru dipilih ----------
  function paparDokumen(box, F, {nota = ''} = {}){
    const simpan = ctx.bolehSimpan();
    box.innerHTML = `<hr style="border:0;border-top:1px solid #e5e7eb;margin:12px 0">${kepala(F.nama, F.buf.byteLength, F.helaian)}${nota}<div data-dkisi></div>
      ${simpan ? `<button class="primary" style="width:100%;padding:13px;margin-top:12px" data-dksimpan>💾 Simpan sebagai dokumen rujukan</button><p class="muted">Tidak mengubah jualan, belanja atau lejar.</p>` : ''}`;
    pasangPaparan(box.querySelector('[data-dkisi]'), F.helaian);
    const b = box.querySelector('[data-dksimpan]'); if(b) b.onclick = async () => {
      b.disabled = true; b.textContent = 'Menyimpan…';
      try{ const r = await simpanFail(F); b.textContent = r.baru ? '✅ Disimpan dalam Dokumen diimport' : '✅ Fail ini sudah ada dalam Dokumen diimport'; muatSenarai(); }
      catch(e){ b.disabled = false; b.textContent = '💾 Cuba simpan lagi'; cetakRalat(e); } };
  }

  // ---------- TEKUN ----------
  async function paparTekun(box, F){
    if(!ctx.bolehSimpan()) return paparDokumen(box, F, {nota: '<div class="notice">Import TEKUN untuk pemilik & pegawai kewangan sahaja.</div>'});
    const h = F.helaian.find(x => jenisHelaian(x) === 'tekun');
    const [tt, js] = await Promise.all([ctx.tetapanLejar(), getDocs(COL_JURNAL())]);
    const jurnal = js.docs.map(d => d.data()), S = semakTekun(barisObjek(h.baris), {tarikhFn: tarikhImport, jurnal, dikunci: ctx.bulanDikunci(tt), mula: tt.mula || ''});
    const jum = (l, k) => l.reduce((t, x) => t + x.d[k], 0), byr = S.baru.filter(x => x.d.urusan === 'bayar'), trm = S.baru.filter(x => x.d.urusan === 'terima');
    const baki = bakiTekun({pembukaan: tt.pembukaan?.baris, jurnal, baru: S.baru, mula: tt.mula});
    const senaraiNota = l => l.slice(0, 10).map(x => `Baris ${x.no}: ${esc(x.ralat || x.sebab)}`).join('<br>') + (l.length > 10 ? `<br>…dan ${l.length - 10} lagi` : '');
    box.innerHTML = `<hr style="border:0;border-top:1px solid #e5e7eb;margin:12px 0">${kepala(F.nama, F.buf.byteLength, F.helaian)}
      <h3 style="margin:14px 0 6px">🏦 Semak rekod TEKUN</h3>
      ${S.baru.length ? `<table>${trm.length ? `<tr><td>Pinjaman diterima</td><td class="r">${trm.length} rekod</td><td class="r">${RMs(jum(trm, 'pokok'))}</td></tr>` : ''}${byr.length ? `<tr><td>Bayaran balik pokok</td><td class="r">${byr.length} rekod</td><td class="r">${RMs(jum(byr, 'pokok'))}</td></tr>` : ''}
        <tr><td>Caj (belanja)</td><td></td><td class="r">${RMs(jum(S.baru, 'caj'))}</td></tr><tr class="tot"><td colspan="2">Baki hutang TEKUN selepas import</td><td class="r">${RMs(baki)}</td></tr></table>
        ${baki < 0 ? '<div class="notice" style="margin-top:10px">⚠ Baki hutang jadi negatif. Pinjaman asal atau baki pembukaan TEKUN belum direkod dalam Lejar.</div>' : ''}
        <div class="dk-jadual" style="margin-top:10px"><table><tr><th>Tarikh</th><th>Urusan</th><th class="r">Jumlah</th><th class="r">Pokok</th><th class="r">Caj</th><th>Cara bayar</th><th>Rujukan</th></tr>${S.baru.map(({d}) => `<tr><td style="white-space:nowrap">${fmtTarikh(d.tarikh)} ${d.tarikh.slice(0, 4)}</td><td>${d.urusan === 'bayar' ? 'Bayar' : 'Terima'}</td><td class="r">${RMs(d.jumlah)}</td><td class="r">${RMs(d.pokok)}</td><td class="r">${RMs(d.caj)}</td><td>${esc(d.bayar)}</td><td>${esc(d.rujukan)}</td></tr>`).join('')}</table></div>` : '<p><b>Tiada rekod TEKUN baru untuk diimport.</b></p>'}
      ${S.pendua.length ? `<div class="notice" style="margin-top:10px"><b>${S.pendua.length} baris dilangkau:</b><br>${senaraiNota(S.pendua)}</div>` : ''}
      ${S.salah.length ? `<div class="notice" style="margin-top:10px"><b>${S.salah.length} baris perlu dibetulkan & tidak akan diimport:</b><br>${senaraiNota(S.salah)}</div>` : ''}
      ${S.baru.length ? `<button class="primary" style="width:100%;padding:13px;margin-top:12px" data-dktekun>✅ Sahkan & masukkan ${S.baru.length} rekod ke Lejar</button>` : ''}
      <details style="margin-top:12px"><summary class="muted">Lihat fail asal</summary><div data-dkisi></div></details>`;
    pasangPaparan(box.querySelector('[data-dkisi]'), F.helaian);
    const b = box.querySelector('[data-dktekun]'); if(!b) return;
    b.onclick = async () => {
      if(!confirm(`Masukkan ${S.baru.length} rekod TEKUN ke Lejar syarikat?`)) return;
      b.disabled = true;
      try{
        b.textContent = 'Menyimpan fail asal…'; const {id} = await simpanFail(F);
        for(let i = 0; i < S.baru.length; i += 20){   // kumpulan kecil: rules jurnal menyemak kunci bulan bagi setiap rekod
          b.textContent = `Menyimpan ${Math.min(i + 20, S.baru.length)}/${S.baru.length}…`;
          const w = writeBatch(store);
          S.baru.slice(i, i + 20).forEach(x => w.set(doc(store, 'akaun', 'syarikat', 'jurnal', x.id), {...jurnalTekun(x.d), sumberImport: 'tekun', dokId: id, fail: F.nama.slice(0, 200), oleh: ctx.nama(), olehUid: ctx.uid(), dicipta: serverTimestamp()}));
          await w.commit();
        }
        await catatTindakan(id, {apa: 'TEKUN', bil: S.baru.length, unit: 'Lejar'}); ctx.lejarBerubah();
        box.innerHTML = `<p class="pos"><b>✅ ${S.baru.length} rekod TEKUN masuk ke Lejar.</b></p><p class="muted">Lihat di Kewangan → Lejar & Imbangan Duga → 2040 Pinjaman TEKUN. Fail asal ada dalam Dokumen diimport.</p>`;
        muatSenarai();
      }catch(e){ b.disabled = false; b.textContent = 'Cuba lagi (rekod yang sudah masuk tidak berganda)'; cetakRalat(e); }
    };
  }
  async function templatTekun(){
    const contoh = [['2026-04-05', 'terima', 10000, 10000, 0, 'Bank / Transfer', 'CONTOH-1', 'Contoh: pinjaman diterima'], ['2026-05-05', 'bayar', 550, 500, 50, 'Bank / Transfer', 'CONTOH-2', 'Contoh: ansuran Mei']];
    const panduan = [['PANDUAN IMPORT TEKUN'], [], ['Lajur', 'Keterangan'], ['tarikh', 'cth 2026-05-05 atau 05/05/2026 (hari/bulan/tahun)'], ['urusan', 'bayar = bayaran balik; terima = wang pinjaman diterima'],
      ['jumlah', 'bayar: pokok + caj. terima: wang yang masuk (pokok − caj ditolak awal)'], ['pokok', 'Bahagian yang mengurangkan hutang'], ['caj', 'Caj / keuntungan TEKUN (belanja). Tulis 0 jika tiada'],
      ['bayar', "Bank / Transfer, Tunai, Dibayar Dato' (peribadi) atau Dibayar Datin (peribadi). Kosong = Bank"], ['rujukan', 'No. resit / rujukan. Bezakan jika ada dua bayaran sama pada hari yang sama'], [], ['Padam dua baris contoh dalam helaian "TEKUN" sebelum import.']];
    try{ const X = await muatXLSX(), wb = X.utils.book_new();
      X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([KOL_TEKUN, ...contoh]), 'TEKUN'); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(panduan), 'Panduan'); X.writeFile(wb, 'templat-import-tekun.xlsx');
    }catch(_){ muatTurun(new Blob(['\ufeff' + [KOL_TEKUN, ...contoh].map(r => r.join(',')).join('\n')], {type: 'text/csv;charset=utf-8'}), 'templat-import-tekun.csv'); }
  }

  const html = () => ctx.bolehSimpan() ? `<div id="dkLihat"></div><div class="card noprint"><h3 style="margin-top:0">🗂 Dokumen diimport</h3><div id="dkSenarai"></div></div>` : '';
  function pasang(){ const t = $('#btnTemplatTekun'); if(t) t.onclick = templatTekun; muatSenarai(); }
  return {html, pasang, bacaHelaian, paparDokumen, paparTekun, simpanFail, catatTindakan, muatSenarai, pasangPaparan, kepala};
}
