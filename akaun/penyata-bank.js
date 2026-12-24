// =====================================================================
// akaun/penyata-bank.js — 🏧 Penyata Bank: import Excel / CSV, padan dengan rekod Pentadbiran, rekod yang tertinggal (24 Dis 2026)
// Data: akaun/syarikat/bank_tx/{id}   {akaunId, bank{bank, akhir}, tarikh, bulan, huraian, rujukan, arah, amaun, baki, failId, status, rujuk, kelas, semak, oleh, dicipta}
//         status: baru | padan (rujuk = rekod sedia ada) | direkod (rujuk = belanja yang dicipta dari sini) | kelas (dikelaskan sahaja, tiada rekod akaun)
//       akaun/syarikat/bank_fail/{sha256} {nama, akaunId, dari, hingga, bil, baharu, masuk, keluar, oleh, masa}
// Fail asal tidak dimuat naik. Kredit tidak pernah menjadi jualan di sini.
// =====================================================================
import * as B from '../bank-lib.js?v=2026.12.24-1';

export function modulPenyataBank(ctx){
  const {store, fs, esc, RM, fmtTarikh, toast} = ctx;
  const cTx = () => fs.collection(store, 'akaun', 'syarikat', 'bank_tx'), cFail = () => fs.collection(store, 'akaun', 'syarikat', 'bank_fail');
  const st = {kunci: '', muat: false, ralat: '', tx: [], calon: [], fail: [], cadang: {}, tapis: 'belum', akaunId: '', draf: null, sibuk: false};
  const akaun = () => (ctx.akaunBank() || []).filter(a => a.aktif !== false);
  const akaunIni = () => akaun().find(a => a.id === st.akaunId) || akaun()[0] || null;
  const labelA = a => a ? `${a.bank} (${a.akhir})` : '';
  const geser = (b, n) => { const d = new Date(b + '-15T12:00:00'); d.setMonth(d.getMonth() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const jum = (l, a) => l.filter(x => x.arah === a).reduce((t, x) => t + x.amaun, 0);
  const ralatTeks = e => e.code === 'permission-denied' ? 'Tiada kebenaran. Firestore Rules untuk Penyata Bank mungkin belum diterbitkan.' : (e.code || e.message);

  async function muat(paksa = false){
    const b = ctx.bulan(); if(st.muat || (!paksa && st.kunci === b)) return;
    st.muat = true; st.ralat = ''; st.kunci = b; if(!paksa){ st.tx = []; st.cadang = {}; } ctx.refresh();
    try{
      const B3 = [geser(b, -1), b, geser(b, 1)], q = (c, ...f) => fs.getDocs(fs.query(c, ...f)).then(s => s.docs.map(d => ({...d.data(), id: d.id})));
      const [tx, fail, ent, lun, bk] = await Promise.all([
        q(cTx(), fs.where('bulan', 'in', B3)), q(cFail(), fs.orderBy('masa', 'desc'), fs.limit(10)),
        Promise.all(ctx.unit().map(u => q(fs.collection(store, 'akaun', u.id, 'entri'), fs.where('bulan', 'in', B3)).then(l => l.flatMap(e => B.calonEntri(e, u.id))))),
        Promise.all(ctx.unit().map(u => q(fs.collection(store, 'akaun', u.id, 'entri'), fs.where('lunas', '==', true)).then(l => l.flatMap(e => B.calonEntri(e, u.id))))),
        Promise.all(ctx.kedai().map(c => q(fs.collection(store, 'kakitangan', c.id, 'bankin'), fs.where('bulan', 'in', B3)).then(l => l.map(x => ({...x, c: c.id})))))]);
      if(ctx.bulan() !== b){ st.muat = false; return muat(true); }
      st.tx = tx; st.fail = fail; st.calon = [...new Map([...ent.flat(), ...lun.flat(), ...B.calonBankin(bk.flat())].map(c => [c.kunci, c])).values()];
      kiraCadangan();
    }catch(e){ console.error(e); st.ralat = ralatTeks(e); }
    st.muat = false; ctx.refresh();
  }
  const diguna = () => new Set(st.tx.filter(x => ['padan', 'direkod'].includes(x.status) && x.rujuk).map(x => x.rujuk.kunci));
  const akhirIkut = x => x.bank?.akhir || '';
  function kiraCadangan(){ st.cadang = B.cadangPadanan(st.tx.filter(x => x.status === 'baru'), st.calon, diguna(), akhirIkut); }
  const senaraiBulan = () => { const a = akaunIni(); return st.tx.filter(x => x.bulan === ctx.bulan() && a && x.akaunId === a.id).sort((p, q) => p.tarikh.localeCompare(q.tarikh) || (p.susun || 0) - (q.susun || 0)); };

  // ---------- 1. Baca fail (dalam pelayar; tiada apa disimpan sehingga ditekan Simpan) ----------
  async function pilihFail(f){
    const a = akaunIni(); if(!a) return toast('Pilih akaun bank dahulu');
    st.draf = {nama: f.name, membaca: true}; ctx.refresh();
    try{
      if(/\.pdf$/i.test(f.name)) throw new Error('PDF belum disokong. Muat turun penyata dalam bentuk Excel atau CSV dari laman bank.');
      if(f.size > 8 * 1024 * 1024) throw new Error('Fail melebihi 8 MB.');
      const buf = await f.arrayBuffer(), hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(x => x.toString(16).padStart(2, '0')).join('');
      let baris;
      if(/\.(csv|txt)$/i.test(f.name)) baris = B.csvKeBaris(new TextDecoder().decode(buf));
      else { const X = await ctx.muatXLSX().catch(() => { throw new Error('Gagal memuat pembaca Excel (semak internet). Cuba simpan fail sebagai CSV.'); });
        const wb = X.read(buf), L = wb.SheetNames.map(n => X.utils.sheet_to_json(wb.Sheets[n], {header: 1, defval: '', raw: true, blankrows: true}));
        baris = L.find(l => B.cariTajuk(l)) || L.sort((p, q) => q.length - p.length)[0] || []; }
      if(!baris.some(b => b.some(x => String(x).trim()))) throw new Error('Fail kosong.');
      const t = B.cariTajuk(baris);
      st.draf = {nama: f.name, hash, baris, akaunId: a.id, bank: {bank: a.bank, akhir: a.akhir}, tajukBaris: t ? t.baris : 0, lajur: t ? t.lajur : null, ubah: !t};
      if(t) await kiraDraf(); else ctx.refresh();
    }catch(e){ st.draf = {nama: f.name, ralat: ralatTeks(e)}; ctx.refresh(); }
  }
  async function kiraDraf(){
    const d = st.draf; d.hasil = null; d.ralatLajur = '';
    if(!d.lajur || !B.lajurCukup(d.lajur)){ d.ralatLajur = 'Pilih sekurang-kurangnya lajur Tarikh dan satu lajur amaun.'; d.ubah = true; return ctx.refresh(); }
    const h = B.bacaTransaksi(d.baris, d.tajukBaris, d.lajur);
    if(!h.tx.length){ d.ralatLajur = 'Tiada transaksi dapat dibaca dengan susunan lajur ini.'; d.ralatBaris = h.ralat; d.ubah = true; return ctx.refresh(); }
    const bln = [...new Set(h.tx.map(x => x.tarikh.slice(0, 7)))].sort(), sedia = [];
    if(bln.length > 24){ d.ralatLajur = 'Fail merangkumi lebih 24 bulan. Muat turun tempoh yang lebih pendek.'; return ctx.refresh(); }
    for(let i = 0; i < bln.length; i += 10) (await fs.getDocs(fs.query(cTx(), fs.where('bulan', 'in', bln.slice(i, i + 10))))).docs.forEach(x => sedia.push({...x.data(), id: x.id}));
    const failLama = await fs.getDoc(fs.doc(cFail(), d.akaunId + '-' + d.hash));
    if(st.draf !== d) return;
    d.failLama = failLama.exists() ? failLama.data() : null;
    d.hasil = {...h, tx: B.tandaPendua(B.beriId(h.tx, d.akaunId), sedia, d.akaunId).map((x, i) => ({...x, susun: i, pilih: !x.pendua})), bln}; ctx.refresh();
  }
  async function simpanDraf(){
    const d = st.draf, L = d.hasil.tx.filter(x => x.pilih && x.pendua !== 'ada'); if(!L.length || st.sibuk) return;
    st.sibuk = true; ctx.refresh();
    try{
      for(let i = 0; i < L.length; i += 400){ const w = fs.writeBatch(store);
        L.slice(i, i + 400).forEach(x => w.set(fs.doc(cTx(), x.id), {akaunId: d.akaunId, bank: d.bank, tarikh: x.tarikh, bulan: x.tarikh.slice(0, 7), huraian: x.huraian.slice(0, 400), rujukan: x.rujukan.slice(0, 120), arah: x.arah, amaun: x.amaun, baki: x.baki,
          susun: x.susun, failId: d.akaunId + '-' + d.hash, status: 'baru', oleh: ctx.nama(), dicipta: fs.serverTimestamp()}));
        await w.commit(); }
      const T = L.map(x => x.tarikh).sort();
      await fs.setDoc(fs.doc(cFail(), d.akaunId + '-' + d.hash), {nama: d.nama.slice(0, 120), akaunId: d.akaunId, dari: T[0], hingga: T[T.length - 1], bil: d.hasil.tx.length, baharu: L.length, masuk: jum(L, 'masuk'), keluar: jum(L, 'keluar'), oleh: ctx.nama(), masa: Date.now()});
      st.sibuk = false; st.draf = null; st.tapis = 'belum'; toast(`✅ ${L.length} transaksi disimpan`);
      const akhir = T[T.length - 1].slice(0, 7); if(!d.hasil.bln.includes(ctx.bulan())) ctx.tukarBulan(akhir);
      await muat(true);
    }catch(e){ st.sibuk = false; toast('⚠ Gagal simpan: ' + ralatTeks(e)); ctx.refresh(); }
  }

  // ---------- 2. Tindakan pada transaksi ----------
  const semak = () => ({oleh: ctx.nama(), masa: Date.now()});
  async function kemas(x, d, w){ const isi = {rujuk: null, kelas: '', ...d, semak: semak()}; if(w) w.update(fs.doc(cTx(), x.id), isi); else await fs.updateDoc(fs.doc(cTx(), x.id), isi); return isi; }
  async function buat(f){ if(st.sibuk) return; st.sibuk = true; try{ await f(); }catch(e){ toast('⚠ ' + ralatTeks(e)); } st.sibuk = false; kiraCadangan(); ctx.refresh(); }
  const rujukDari = c => ({kunci: c.kunci, label: c.label.slice(0, 160), tarikh: c.tarikh});
  const padan = (x, c) => buat(async () => { if(diguna().has(c.kunci)) throw new Error('Rekod ini sudah dipadankan dengan transaksi lain'); Object.assign(x, await kemas(x, {status: 'padan', rujuk: rujukDari(c)})); });
  const terimaYakin = () => buat(async () => { const L = senaraiBulan().filter(x => x.status === 'baru' && st.cadang[x.id]?.yakin); if(!L.length) return;
    if(!confirm(`Terima ${L.length} padanan yang yakin?`)) return;
    for(let i = 0; i < L.length; i += 400){ const w = fs.writeBatch(store), G = L.slice(i, i + 400), isi = []; for(const x of G) isi.push(await kemas(x, {status: 'padan', rujuk: rujukDari(st.cadang[x.id])}, w)); await w.commit(); G.forEach((x, j) => Object.assign(x, isi[j])); }
    toast(`✅ ${L.length} transaksi dipadankan`); });
  const kelaskan = (x, k) => buat(async () => { Object.assign(x, await kemas(x, {status: 'kelas', kelas: k})); });
  const bukaSemula = x => buat(async () => {
    if(x.status === 'direkod'){
      if(!ctx.pemilik()) throw new Error('Hanya pemilik boleh membatalkan belanja yang direkod dari penyata');
      if(await ctx.semakKunci(x.tarikh)) return;
      if(!confirm(`Batalkan rekod belanja "${x.rujuk?.label}" (${RM(x.amaun)})? Rekod belanja itu akan dipadam dan transaksi bank dibuka semula.`)) return;
      const [, unit, id] = x.rujuk.kunci.split('|'), w = fs.writeBatch(store); w.delete(fs.doc(store, 'akaun', unit, 'entri', id));
      const isi = await kemas(x, {status: 'baru'}, w); await w.commit(); Object.assign(x, isi); st.calon = st.calon.filter(c => c.kunci !== `entri|${unit}|${id}`);
    }else Object.assign(x, await kemas(x, {status: 'baru'}));
  });
  function borangBelanja(x){
    const kat = B.tekaKategori(x.huraian), unit = ctx.unit(), $ = s => document.querySelector(s);
    ctx.bukaModal(`<h3 style="margin-top:0">➕ Rekod belanja dari penyata</h3>
      <p class="muted" style="margin-top:0">${fmtTarikh(x.tarikh)} ${x.tarikh.slice(0, 4)} · <b>${RM(x.amaun)}</b> · ${esc(labelA(x.bank))}<br>${esc(x.huraian)}</p>
      <div class="two"><div><label>Unit</label><select id="pbkUnit"><option value="">— pilih unit —</option>${unit.map(u => `<option value="${u.id}">${esc(u.nama)}</option>`).join('')}</select></div>
        <div><label>Kategori</label><select id="pbkKat"><option value="">— pilih kategori —</option>${ctx.kategori.map(k => `<option ${k === kat ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></div></div>
      <label>Perkara</label><input id="pbkPer" value="${esc(x.huraian.slice(0, 80))}">
      <div class="notice">Gaji dan bayaran balik pinjaman <b>jangan</b> direkod di sini, kerana ia sudah ada menu sendiri dan akan dikira dua kali.</div>
      <div class="row" style="margin-top:10px;gap:6px"><button class="primary" id="pbkSimpan">💾 Simpan belanja</button><button id="pbkBatal">Batal</button></div>`);
    $('#pbkBatal').onclick = ctx.tutupModal;
    $('#pbkSimpan').onclick = async () => {
      const u = $('#pbkUnit').value, k = $('#pbkKat').value, p = $('#pbkPer').value.trim(); if(!u || !k || !p) return toast('Pilih unit, kategori dan isi perkara');
      if(await ctx.semakKunci(x.tarikh)) return;
      $('#pbkSimpan').disabled = true;
      await buat(async () => { const id = 'bank-' + x.id, w = fs.writeBatch(store), kunci = `entri|${u}|${id}`;
        w.set(fs.doc(store, 'akaun', u, 'entri', id), {jenis: 'belanja', tarikh: x.tarikh, bulan: x.bulan, cawangan: u, kategori: k, perkara: p, amaun: x.amaun, bayar: 'Bank / Transfer', bankAkaun: {id: x.akaunId, ...x.bank}, rujukan: x.rujukan || '', catatan: 'Dari penyata bank: ' + x.huraian.slice(0, 200),
          sumber: 'bank', bankTx: x.id, guna_petty: false, petty_arah: null, hutang: false, assignedUid: ctx.uid(), oleh: ctx.nama(), dicipta: fs.serverTimestamp()});
        const isi = await kemas(x, {status: 'direkod', rujuk: {kunci, label: `${k}: ${p}`.slice(0, 160), tarikh: x.tarikh}}, w); await w.commit(); Object.assign(x, isi); ctx.tutupModal(); toast('✅ Belanja direkod & dipadankan'); });
      const b = $('#pbkSimpan'); if(b) b.disabled = false;
    };
  }
  function borangPadan(x){
    const L = B.calonUntuk(x, st.calon, diguna(), akhirIkut(x));
    ctx.bukaModal(`<h3 style="margin-top:0">🔗 Padankan dengan rekod</h3><p class="muted" style="margin-top:0">${fmtTarikh(x.tarikh)} · <b>${RM(x.amaun)}</b> ${x.arah === 'masuk' ? 'masuk' : 'keluar'}<br>${esc(x.huraian)}</p>
      <p class="muted">Rekod dengan amaun sama dalam ${B.HARI_PADAN} hari:</p>
      <table>${L.map((c, i) => `<tr><td>${fmtTarikh(c.tarikh)}</td><td>${esc(c.label)}<br><span class="muted">${esc(sumberC(c))}</span></td><td class="r"><button class="small primary" data-pbkc="${i}">Pilih</button></td></tr>`).join('')}</table>
      <div class="row" style="margin-top:10px"><button id="pbkBatal">Tutup</button></div>`);
    document.querySelector('#pbkBatal').onclick = ctx.tutupModal;
    document.querySelectorAll('[data-pbkc]').forEach(b => b.onclick = () => { ctx.tutupModal(); padan(x, L[+b.dataset.pbkc]); });
  }
  const sumberC = c => { const [j, u] = c.kunci.split('|'); return j === 'bankin' ? `Bank-in tunai${c.status === 'menunggu' ? ' · ⏳ belum disahkan' : ''}` : ctx.unit().find(k => k.id === u)?.nama || u; };

  // ---------- 3. Paparan ----------
  const NAMA_L = {tarikh: 'Tarikh', keluar: 'Wang keluar (debit)', masuk: 'Wang masuk (kredit)', amaun: 'Amaun (jika satu lajur)', arah: 'Tanda DR / CR', baki: 'Baki', rujukan: 'Rujukan'};
  function htmlDraf(){
    const d = st.draf; if(!d) return '';
    if(d.membaca) return `<div class="card">⏳ Membaca ${esc(d.nama)}…</div>`;
    if(d.ralat) return `<div class="card"><p class="neg">⚠ ${esc(d.ralat)}</p><button data-pbx="buang">Tutup</button></div>`;
    const lebar = Math.max(...d.baris.slice(0, 80).map(b => b.length)), T = d.baris[d.tajukBaris] || [], nm = i => `${i + 1}. ${String(T[i] ?? '').trim().slice(0, 28) || '(tiada tajuk)'}`;
    const pilihL = (k, multi) => `<div><label>${multi ? 'Huraian (boleh lebih satu)' : NAMA_L[k]}</label><select data-pbl="${k}" ${multi ? 'multiple size="4"' : ''}>${multi ? '' : '<option value="-1">— tiada —</option>'}${Array.from({length: lebar}, (_, i) => `<option value="${i}" ${(multi ? d.lajur?.huraian.includes(i) : d.lajur?.[k] === i) ? 'selected' : ''}>${esc(nm(i))}</option>`).join('')}</select></div>`;
    const h = d.hasil, baru = h ? h.tx.filter(x => x.pilih && x.pendua !== 'ada') : [], ada = h ? h.tx.filter(x => x.pendua === 'ada').length : 0, mungkin = h ? h.tx.filter(x => x.pendua === 'mungkin') : [];
    const ralat = h?.ralat || d.ralatBaris || [];
    return `<div class="card" style="border:2px solid #C9A646"><div class="section-title"><h3>🔎 Semak sebelum simpan</h3><span class="muted">${esc(d.nama)}</span></div>
      <p style="margin-top:0">Akaun: <b>${esc(labelA(d.bank))}</b>. Belum ada apa-apa disimpan.</p>
      ${d.failLama ? `<div class="notice">Fail yang sama pernah diimport oleh ${esc(d.failLama.oleh)} pada ${new Date(d.failLama.masa).toLocaleDateString('en-GB')}.</div>` : ''}
      ${d.ralatLajur ? `<div class="notice">⚠ ${esc(d.ralatLajur)}</div>` : ''}
      ${h ? `<div class="grid"><div><div class="muted">Transaksi dibaca</div><div class="metric">${h.tx.length}</div><div class="muted">${fmtTarikh(h.tx.map(x => x.tarikh).sort()[0])} – ${fmtTarikh(h.tx.map(x => x.tarikh).sort().at(-1))}</div></div>
        <div><div class="muted">Wang masuk</div><div class="metric pos">${RM(jum(h.tx, 'masuk'))}</div></div><div><div class="muted">Wang keluar</div><div class="metric neg">${RM(jum(h.tx, 'keluar'))}</div></div></div>
        <p>${h.semakBaki.ok ? '✅ Baki setiap baris sepadan dengan amaun.' : h.semakBaki.ada ? `<span class="neg">⚠ Baki tidak sepadan di ${h.semakBaki.salah.length} baris (${h.semakBaki.salah.slice(0, 8).join(', ')}${h.semakBaki.salah.length > 8 ? '…' : ''}). Mungkin ada baris tertinggal atau lajur tersilap.</span>` : 'ℹ Fail ini tiada lajur baki penuh, jadi jumlah tidak dapat disemak sendiri. Bandingkan dengan penyata bank.'}
        ${h.bulanDahulu ? '<br>ℹ Tarikh dalam fail ini dibaca sebagai bulan/hari/tahun.' : ''}${ada ? `<br>🛡 ${ada} transaksi sudah ada, akan dilangkau.` : ''}</p>
        ${mungkin.length ? `<div class="notice"><b>${mungkin.length} transaksi mungkin pendua</b> (tarikh dan amaun sama, huraian berbeza). Tidak ditanda; tanda jika ia memang transaksi lain.<table>${mungkin.slice(0, 40).map(x => `<tr><td><input type="checkbox" data-pbm="${x.id}" ${x.pilih ? 'checked' : ''} style="width:20px;height:20px;margin:0"></td><td>${fmtTarikh(x.tarikh)}</td><td>${esc(x.huraian)}</td><td class="r">${x.arah === 'masuk' ? '+' : '−'}${RM(x.amaun)}</td></tr>`).join('')}</table></div>` : ''}` : ''}
      ${ralat.length ? `<div class="notice"><b>${ralat.length} baris tidak dapat dibaca dan tidak akan disimpan:</b><br>${ralat.slice(0, 10).map(r => `Baris ${r.baris}: ${esc(r.sebab)}`).join('<br>')}${ralat.length > 10 ? `<br>…dan ${ralat.length - 10} lagi` : ''}</div>` : ''}
      <details ${d.ubah ? 'open' : ''}><summary class="muted" style="cursor:pointer">⚙️ Susunan lajur (ubah jika tersilap)</summary>
        <div class="two"><div><label>Baris tajuk</label><select data-pbt>${d.baris.slice(0, 60).map((b, i) => `<option value="${i}" ${i === d.tajukBaris ? 'selected' : ''}>${i + 1}: ${esc(b.map(x => String(x).trim()).filter(Boolean).join(' | ').slice(0, 60))}</option>`).join('')}</select></div>
        ${Object.keys(NAMA_L).map(k => pilihL(k)).join('')}${pilihL('huraian', true)}</div><button data-pbx="kira" style="margin-top:8px">🔄 Baca semula</button></details>
      ${h ? `<details><summary class="muted" style="cursor:pointer">Lihat ${Math.min(30, h.tx.length)} transaksi pertama</summary><div class="scroll"><table>${h.tx.slice(0, 30).map(x => `<tr><td>${fmtTarikh(x.tarikh)}</td><td>${esc(x.huraian)}</td><td class="r ${x.arah === 'masuk' ? 'pos' : 'neg'}">${x.arah === 'masuk' ? '+' : '−'}${RM(x.amaun)}</td></tr>`).join('')}</table></div></details>` : ''}
      <div class="row" style="margin-top:10px;gap:6px">${h ? `<button class="primary" data-pbx="simpan" ${baru.length && !st.sibuk ? '' : 'disabled'}>${st.sibuk ? 'Menyimpan…' : baru.length ? `💾 Simpan ${baru.length} transaksi` : 'Tiada transaksi baharu'}</button>` : ''}<button data-pbx="buang">Batal</button></div></div>`;
  }
  function barisTx(x){
    const c = x.status === 'baru' ? st.cadang[x.id] : null, banyak = x.status === 'baru' ? B.calonUntuk(x, st.calon, diguna(), akhirIkut(x)).length : 0, K = x.arah === 'masuk' ? B.KELAS_MASUK : B.KELAS_KELUAR, tk = B.tekaKelas(x);
    const hilang = ['padan', 'direkod'].includes(x.status) && x.rujuk && !st.calon.some(k => k.kunci === x.rujuk.kunci);
    const kanan = x.status === 'baru' ? `${c ? `<div>${c.yakin ? '✅ <b>Padanan yakin</b>' : '❓ <b>Mungkin</b>'}: ${esc(c.label)} <span class="muted">(${fmtTarikh(c.tarikh)} · ${esc(sumberC(c))})</span></div>` : ''}
        <div class="row noprint" style="gap:6px;flex-wrap:wrap;margin-top:4px">${c ? `<button class="small primary" data-pbp="${x.id}">✅ Padankan</button>` : ''}${banyak > 1 ? `<button class="small" data-pbpilihlain="${x.id}">🔗 ${banyak} pilihan</button>` : ''}${x.arah === 'keluar' ? `<button class="small" data-pbrekod="${x.id}">➕ Rekod belanja</button>` : ''}
        <select data-pbkelas="${x.id}" style="width:auto;max-width:230px;margin:0;padding:6px;font-size:12px"><option value="">🏷 Kelaskan sahaja…</option>${K.map(k => `<option value="${esc(k)}">${k === tk ? '★ ' : ''}${esc(k)}</option>`).join('')}</select></div>`
      : `<div>${x.status === 'kelas' ? `🏷 ${esc(x.kelas)}` : `${x.status === 'padan' ? '🔗 Dipadankan' : '➕ Direkod'}: ${esc(x.rujuk?.label || '')} <span class="muted">(${fmtTarikh(x.rujuk?.tarikh)})</span>`}${hilang ? '<br><span class="neg">⚠ Rekod asal tidak dijumpai dalam tempoh ini. Semak sama ada ia sudah dipadam atau diubah.</span>' : ''}</div>
        <div class="muted" style="font-size:12px">${esc(x.semak?.oleh || '')} <button class="small noprint" data-pbbuka="${x.id}">↩ Buka semula</button></div>`;
    return `<tr><td style="white-space:nowrap">${fmtTarikh(x.tarikh)}</td><td>${esc(x.huraian)}${x.rujukan ? `<br><span class="muted">${esc(x.rujukan)}</span>` : ''}<div style="margin-top:6px">${kanan}</div></td><td class="r" style="white-space:nowrap"><b class="${x.arah === 'masuk' ? 'pos' : 'neg'}">${x.arah === 'masuk' ? '+' : '−'}${RM(x.amaun)}</b></td></tr>`;
  }
  function html(){
    if(!ctx.boleh()) return '<div class="card muted">Untuk pemilik & pegawai kewangan sahaja.</div>';
    if(st.kunci !== ctx.bulan() && !st.muat) setTimeout(() => muat(), 0);
    if(ctx.akaunBank() === null) return '<div class="card muted">⏳ Memuatkan akaun bank…</div>';
    const a = akaunIni(); if(!a) return '<div class="card"><h3 style="margin-top:0">🏧 Penyata Bank</h3><div class="notice">Tambah akaun bank syarikat dahulu di <b>Bank-in tunai (CDM) → 🏦 Akaun bank syarikat</b>.</div></div>';
    const L = senaraiBulan(), belum = L.filter(x => x.status === 'baru'), siap = L.filter(x => x.status !== 'baru'), yakin = belum.filter(x => st.cadang[x.id]?.yakin), perlu = L.filter(x => x.status === 'kelas' && /perlu semakan/.test(x.kelas));
    const T = {belum: [`Belum selesai (${belum.length})`, belum], siap: [`Selesai (${siap.length})`, siap], semua: [`Semua (${L.length})`, L]}, P = T[st.tapis][1];
    return `<div class="card"><div class="section-title"><h3>🏧 Penyata Bank</h3><button class="small noprint" data-pbx="segar">🔄 Muat semula</button></div>
      <p class="muted" style="margin-top:0">Import penyata, padankan dengan rekod sedia ada, dan rekod belanja yang tertinggal. Wang masuk hanya dipadankan atau dikelaskan; ia tidak menambah jualan.</p>
      <div class="two noprint"><div><label>Akaun bank</label><select data-pbakaun ${st.draf ? 'disabled' : ''}>${akaun().map(k => `<option value="${esc(k.id)}" ${k.id === a.id ? 'selected' : ''}>${esc(labelA(k))}</option>`).join('')}</select></div>
        <div><label>Fail penyata (Excel atau CSV)</label><input type="file" data-pbfail accept=".xlsx,.xls,.csv,.txt" ${st.draf ? 'disabled' : ''}></div></div></div>
    ${htmlDraf()}
    ${st.ralat ? `<div class="card"><p class="neg">⚠ ${esc(st.ralat)}</p></div>` : ''}
    <div class="card"><div class="section-title"><h3>${esc(labelA(a))} · ${ctx.fmtBulan(ctx.bulan())}</h3></div>
      ${st.muat ? '<p class="muted">⏳ Memuatkan…</p>' : !L.length ? '<p class="muted">Tiada penyata diimport untuk bulan dan akaun ini.</p>' : `
      <div class="grid"><div><div class="muted">Wang masuk</div><div class="metric pos">${RM(jum(L, 'masuk'))}</div></div><div><div class="muted">Wang keluar</div><div class="metric neg">${RM(jum(L, 'keluar'))}</div></div>
        <div><div class="muted">Belum selesai</div><div class="metric">${belum.length}</div><div class="muted">daripada ${L.length} transaksi</div></div></div>
      ${perlu.length ? `<div class="notice" style="margin-top:8px">${perlu.length} transaksi dikelaskan sebagai "perlu semakan".</div>` : ''}
      <div class="row noprint" style="gap:6px;flex-wrap:wrap;margin:10px 0">${Object.entries(T).map(([k, [l]]) => `<button class="small ${st.tapis === k ? 'primary' : ''}" data-pbtapis="${k}">${l}</button>`).join('')}${yakin.length ? `<button class="small" data-pbx="yakin">✅ Terima ${yakin.length} padanan yakin</button>` : ''}</div>
      ${P.length ? `<div class="scroll"><table>${P.map(barisTx).join('')}</table></div>` : '<p class="muted">Tiada.</p>'}`}</div>
    ${st.fail.length ? `<details class="card noprint"><summary style="cursor:pointer">🗂 Import terkini</summary><table>${st.fail.map(f => `<tr><td>${esc(f.nama)}<br><span class="muted">${esc(labelA(akaun().find(k => k.id === f.akaunId)) || f.akaunId)} · ${fmtTarikh(f.dari)} – ${fmtTarikh(f.hingga)}</span></td><td class="r">${f.baharu} baharu<br><span class="muted">${esc(f.oleh)} · ${new Date(f.masa).toLocaleDateString('en-GB')}</span></td></tr>`).join('')}</table></details>` : ''}`;
  }
  function pasang(){
    const $$ = s => [...document.querySelectorAll('#dataBox ' + s)], cari = id => st.tx.find(x => x.id === id);
    $$('[data-pbakaun]').forEach(s => s.onchange = () => { st.akaunId = s.value; ctx.refresh(); });
    $$('[data-pbfail]').forEach(i => i.onchange = () => { if(i.files[0]) pilihFail(i.files[0]); });
    $$('[data-pbtapis]').forEach(b => b.onclick = () => { st.tapis = b.dataset.pbtapis; ctx.refresh(); });
    const X = {segar: () => muat(true), buang: () => { st.draf = null; ctx.refresh(); }, simpan: simpanDraf, yakin: terimaYakin,
      kira: () => { const d = st.draf, L = {huraian: []}; $$('[data-pbl]').forEach(s => { if(s.multiple) L.huraian = [...s.selectedOptions].map(o => +o.value); else L[s.dataset.pbl] = +s.value; }); d.lajur = L; d.tajukBaris = +$$('[data-pbt]')[0].value; kiraDraf().catch(e => { d.ralatLajur = ralatTeks(e); ctx.refresh(); }); }};
    $$('[data-pbx]').forEach(b => b.onclick = () => X[b.dataset.pbx]());
    $$('[data-pbm]').forEach(c => c.onchange = () => { st.draf.hasil.tx.find(x => x.id === c.dataset.pbm).pilih = c.checked; ctx.refresh(); });
    $$('[data-pbp]').forEach(b => b.onclick = () => padan(cari(b.dataset.pbp), st.cadang[b.dataset.pbp]));
    $$('[data-pbpilihlain]').forEach(b => b.onclick = () => borangPadan(cari(b.dataset.pbpilihlain)));
    $$('[data-pbrekod]').forEach(b => b.onclick = () => borangBelanja(cari(b.dataset.pbrekod)));
    $$('[data-pbkelas]').forEach(s => s.onchange = () => { if(s.value) kelaskan(cari(s.dataset.pbkelas), s.value); });
    $$('[data-pbbuka]').forEach(b => b.onclick = () => bukaSemula(cari(b.dataset.pbbuka)));
  }
  return {html, pasang, muat, henti: () => { Object.assign(st, {kunci: '', tx: [], calon: [], fail: [], cadang: {}, draf: null, ralat: ''}); }};
}
