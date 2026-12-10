// 🛡 Lion Parol & ✅ CHECKERS — dalaman Mama Lion (Issue #4 + keputusan Dato' 10 Dis 2026)
// Dipanggil oleh pekerja/app.js (Apps Pekerja, Lion Crew & Lion Parol berkongsi kod yang sama).
//
// Firestore:
//   parol/tetapan            {checkers:[stafId ≤2], versiCheckers, masa:['07:00','19:00'], versiMasa, logId, oleh, olehId, dikemaskini}
//   parol_log/{id}           {jenis, sebelum, selepas, sebab, oleh, olehId, idStaf, masa}   — tambah sahaja (audit)
//   parol_checkers/{id}      {tarikh, slot, masaJadual, versiMasa, cawangan, hadir:[stafId], tidakHadir:[stafId], jumlah, hash, pendua:[id], catatan, oleh, olehId, idStaf, masa}
//   parol_checkers_foto/{id} {data, hash, masa}
//   parol_markah/{id}        {stafId, idStaf, nama, bulan, kriteria:{…0–100}, markah, gred, positif, negatif, sebab, adaBukti, status 'menunggu'|'disahkan',
//                             oleh, olehId, masa, sahOleh, sahOlehId, masaSah, penjelasan, masaPenjelasan}
//   parol_markah_bukti/{id}  {data}
//   parol_mesej/{id}         {dari 'parol'|'peserta', kepada 'semua'|stafId|'parol', jenis 'mesej'|'arahan', perluAck, teks, bulan, oleh, olehId, idStaf, masa}
//   parol_mesej_status/{mesejId__stafId} {mesejId, stafId, bulan, baca, ack}
// Kuasa (Apps Akaun → Pekerja): 🛡 parol = masuk & pantau; 🎖 parolPenuh = pegawai Parol (lantik CHECKERS, ubah masa global).
import { collection, doc, query, where, onSnapshot, getDoc, getDocs, setDoc, updateDoc, writeBatch, serverTimestamp, orderBy, limit } from 'https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js';

export const MASA_ASAL = ['07:00', '19:00'];
export const MAKS_CHECKERS = 2;
export const SEG_PAROL = ['Peserta', 'Kehadiran', 'Jadual', 'CHECKERS', 'Markah', 'Mesej', 'Queue', 'Slip', 'Log'];
export const KRITERIA = [['disiplin', 'Disiplin'], ['kehadiran', 'Kehadiran'], ['masa', 'Ketepatan masa'], ['kerjasama', 'Kerjasama'], ['kebersihan', 'Kebersihan'], ['arahan', 'Patuh arahan'], ['sikap', 'Sikap']];
// Gred diluluskan pemilik (Issue #4): A 90–100 Cemerlang, B 75–89 Baik, C 60–74 Perlu penambahbaikan, D 0–59 Perlu tindakan susulan
export const gred = m => m >= 90 ? {g: 'A', label: 'Cemerlang', kelas: 'ok'} : m >= 75 ? {g: 'B', label: 'Baik', kelas: 'ok'} : m >= 60 ? {g: 'C', label: 'Perlu penambahbaikan', kelas: 'warn'} : {g: 'D', label: 'Perlu tindakan susulan', kelas: 'bad'};
export const purataMarkah = k => { const v = KRITERIA.map(([x]) => Number(k?.[x])); return v.every(n => Number.isFinite(n) && n >= 0 && n <= 100) ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
// Baki hari lesen OBB (tarikh tamat program, YYYY-MM-DD) berbanding hari ini
export const bakiLesen = (tamat, hari) => { if(!/^\d{4}-\d{2}-\d{2}$/.test(tamat || '')) return null; return Math.round((Date.parse(tamat + 'T00:00:00Z') - Date.parse(hari + 'T00:00:00Z')) / 864e5); };
// Ringkasan queue kaunter tanpa RM / nama / telefon / keahlian. Jumlah didaftarkan = rekod kaunter, bukan kiraan kenderaan fizikal.
export function ringkasQueue(order){
  const r = {menunggu: 0, diproses: 0, siapBelumBayar: 0, siapDibayar: 0, daftar: 0, plat: []};
  for(const o of order || []){
    if(!o || o.latihan || o.status === 'Batal') continue;
    r.daftar++;
    const k = o.status === 'Selesai' ? 'siapDibayar' : o.status === 'Siap' ? 'siapBelumBayar' : o.status === 'Menunggu' ? 'menunggu' : 'diproses';
    r[k]++;
    if(k !== 'siapDibayar') r.plat.push({plat: String(o.plat || '').toUpperCase().slice(0, 20), status: o.status || ''});
  }
  return r;
}
export const sebabSah = s => typeof s === 'string' && s.trim().length >= 5;
export const masaSah = m => Array.isArray(m) && m.length === 2 && new Set(m).size === 2 && m.every(t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t));
// Slot paling hampir dengan masa sekarang (0 = masa pertama, 1 = masa kedua)
export function slotHampir(masa, sekarang = new Date()){
  const min = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const n = sekarang.getHours() * 60 + sekarang.getMinutes();
  const jarak = t => { const d = Math.abs(min(t) - n); return Math.min(d, 1440 - d); };
  return jarak(masa[0]) <= jarak(masa[1]) ? 0 : 1;
}
export async function hashTeks(t){
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

export function modulParol(ctx){
  const { store, saya, peserta, esc, toast, sahkanPin, capGambar, hariIni, rerender, log, CAWANGAN, K, PUSAT, mod = 'pekerja', akaunPantau = false, tambahHari, namaSyif = k => k, fTarikhPendek = t => t, hariOperasi = hariIni, LS, htmlSlipGaji, fBulanGaji, jumlahGaji } = ctx;
  const refTetapan = doc(store, 'parol', 'tetapan');
  let tetapan = {checkers: [], masa: MASA_ASAL, versiCheckers: 0, versiMasa: 0}, sedia = false;
  let seg = 'Peserta', cari = '', tarikhP = null, rekodCK = [], logP = [], hadirP = [];
  const unsub = [], unsubTarikh = [];
  // Dari Apps Akaun (pemilik / Admin Gaji, ID Admin): pantau sahaja — tiada tulisan
  const bolehPantau = () => akaunPantau || !!(saya()?.kuasa?.parol || saya()?.kuasa?.parolPenuh);
  const penuh = () => !akaunPantau && !!saya()?.kuasa?.parolPenuh;
  const bolehTulis = () => !akaunPantau && !!(saya()?.kuasa?.parol || saya()?.kuasa?.parolPenuh);
  const masa = () => masaSah(tetapan.masa) ? tetapan.masa : MASA_ASAL;
  const sayaChecker = () => !!saya() && (tetapan.checkers || []).includes(saya().id);
  const nama = id => peserta().find(p => p.id === id)?.nama || id;
  const idStaf = id => peserta().find(p => p.id === id)?.idStaf || '';
  const namaCaw = c => CAWANGAN.find(x => x.id === c)?.nama || c || '';
  const tarikh = () => tarikhP || hariIni();
  const stopT = () => { unsubTarikh.forEach(f => f && f()); unsubTarikh.length = 0; };
  let markahL = [], mesejL = [], statusL = [], queueC = {}, slipL = [], slipBulan = '', bulanM = null;
  const bulan = () => bulanM || tarikh().slice(0, 7);
  const unsubBulan = [], unsubQ = [];
  const stopB = () => { unsubBulan.forEach(f => f && f()); unsubBulan.length = 0; };
  const stopQ = () => { unsubQ.forEach(f => f && f()); unsubQ.length = 0; };
  const ms = t => t?.seconds ? t.seconds * 1000 : typeof t === 'number' ? t : 0;
  const fMasa = t => ms(t) ? new Date(ms(t)).toLocaleString('en-GB', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'}) : '';
  const st = id => peserta().find(p => p.id === id);
  const htmlLesen = p => { const b = bakiLesen(p?.obbTamat, hariIni()); if(b == null) return '<span class="tag">lesen: tarikh belum diisi</span>';
    return `<span class="tag ${b < 0 ? 'bad' : b <= 30 ? 'warn' : 'ok'}">lesen ${esc(p.obbTamat)} · ${b < 0 ? 'tamat ' + (-b) + ' hari lalu' : b + ' hari lagi'}</span>`; };
  // Data bulanan: markah & mesej (Parol: semua; Lion Crew: diri sendiri)
  function langganBulan(){
    const b = mod === 'crew' ? hariIni().slice(0, 7) : bulan(), s0 = saya();
    if(!s0 || (unsubBulan.b === b && unsubBulan.length)) return;
    stopB(); unsubBulan.b = b;
    const qMarkah = mod === 'crew' ? query(collection(store, 'parol_markah'), where('stafId', '==', s0.id)) : query(collection(store, 'parol_markah'), where('bulan', '==', b));
    unsubBulan.push(onSnapshot(qMarkah, s => { markahL = s.docs.map(d => ({id: d.id, ...d.data()})).sort((x, y) => ms(y.masa) - ms(x.masa)); rerender(); }, () => {}));
    unsubBulan.push(onSnapshot(query(collection(store, 'parol_mesej'), where('bulan', '==', b)), s => { mesejL = s.docs.map(d => ({id: d.id, ...d.data()})).sort((x, y) => ms(x.masa) - ms(y.masa)); rerender(); }, () => {}));
    unsubBulan.push(onSnapshot(query(collection(store, 'parol_mesej_status'), where('bulan', '==', b)), s => { statusL = s.docs.map(d => ({id: d.id, ...d.data()})); rerender(); }, () => {}));
  }

  function mula(){
    henti();
    unsub.push(onSnapshot(refTetapan, s => { tetapan = {...tetapan, ...(s.exists() ? s.data() : {})}; sedia = true; rerender(); }, () => { sedia = true; }));
    if(mod === 'crew') langganBulan();
  }
  function henti(){ unsub.forEach(f => f && f()); unsub.length = 0; stopT(); stopB(); stopQ(); }
  function langganTarikh(){
    if(unsubTarikh.t === tarikh() && unsubTarikh.length) return;
    stopT(); unsubTarikh.t = tarikh();
    unsubTarikh.push(onSnapshot(query(collection(store, 'parol_checkers'), where('tarikh', '==', tarikh())), s => { rekodCK = s.docs.map(d => ({id: d.id, ...d.data()})); rerender(); }, () => {}));
    if(bolehPantau()){
      unsubTarikh.push(onSnapshot(query(K(PUSAT, 'kehadiran'), where('tarikh', '==', tarikh())), s => { const ids = new Set(peserta().map(p => p.id)); hadirP = s.docs.map(d => ({id: d.id, ...d.data()})).filter(r => ids.has(r.stafId)); rerender(); }, () => {}));
      unsubTarikh.push(onSnapshot(query(collection(store, 'parol_log'), orderBy('masa', 'desc'), limit(40)), s => { logP = s.docs.map(d => ({id: d.id, ...d.data()})); rerender(); }, () => {}));
    }
  }

  // ---------- Paparan foto (selfie / CHECKERS) ----------
  async function lihatFoto(koleksi, id, tajuk){
    try{
      const d = await getDoc(doc(store, ...koleksi, id));
      const data = d.exists() ? d.data().data : '';
      if(!data) return toast('Gambar tiada');
      const w = document.createElement('div'); w.style.cssText = 'position:fixed;inset:0;background:#000c;z-index:95;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:12px';
      w.innerHTML = `<div style="color:#fff;margin-bottom:8px;font-weight:700">${esc(tajuk || '')}</div><img src="${data}" style="max-width:100%;max-height:80vh;border-radius:12px"><button class="btn" style="margin-top:10px">Tutup</button>`;
      w.querySelector('button').onclick = () => w.remove(); w.onclick = e => { if(e.target === w) w.remove(); };
      document.body.appendChild(w);
    }catch(e){ toast('Gagal buka gambar: ' + (e.code || e.message)); }
  }

  // ---------- Tetapan global (pegawai Parol sahaja) — batch tetapan + log dalam satu transaksi ----------
  async function simpanTetapan(baru, jenis, sebelum, selepas, sebab){
    const s = saya(), b = writeBatch(store), logRef = doc(collection(store, 'parol_log'));
    b.set(logRef, {jenis, sebelum, selepas, sebab: sebab.trim(), oleh: s.nama, olehId: s.id, idStaf: s.idStaf || '', masa: serverTimestamp()});
    b.set(refTetapan, {checkers: tetapan.checkers || [], versiCheckers: tetapan.versiCheckers || 0, masa: masa(), versiMasa: tetapan.versiMasa || 0, ...baru, logId: logRef.id, oleh: s.nama, olehId: s.id, dikemaskini: serverTimestamp()});
    await b.commit();
    log(jenis === 'checkers' ? 'Lion Parol: tukar CHECKERS' : 'Lion Parol: ubah masa CHECKERS', `${JSON.stringify(sebelum)} → ${JSON.stringify(selepas)} · ${sebab.trim()}`);
  }
  function borangCheckers(){
    const kini = tetapan.checkers || [];
    const w = document.createElement('div'); w.style.cssText = 'position:fixed;inset:0;background:#0008;z-index:90;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto';
    w.innerHTML = `<div class="card" style="width:100%;max-width:420px;margin:0"><h3 style="margin-top:0">✅ Lantik / batal CHECKERS</h3>
      <p class="muted" style="margin-top:0">Pilih maksimum ${MAKS_CHECKERS} peserta. Kosongkan semua untuk membatalkan pelantikan.</p>
      <div style="max-height:40vh;overflow:auto">${peserta().map(p => `<label class="row" style="font-weight:400;margin:6px 0"><input type="checkbox" data-ck="${esc(p.id)}" ${kini.includes(p.id) ? 'checked' : ''}> <span><b>${esc(p.idStaf || '')}</b> ${esc(p.nama)} <small class="muted">${esc(p.obb || '')}</small></span></label>`).join('') || '<p class="muted">Tiada peserta OBB (PBSL / CSI) aktif.</p>'}</div>
      <label>Sebab (wajib)</label><input id="ckSebab" placeholder="cth: pertukaran giliran mingguan">
      <div class="grid2" style="margin-top:10px"><button class="btn" id="ckBatal">Batal</button><button class="btn pri" id="ckOk">Simpan</button></div></div>`;
    document.body.appendChild(w);
    w.querySelectorAll('[data-ck]').forEach(i => i.onchange = () => { if(w.querySelectorAll('[data-ck]:checked').length > MAKS_CHECKERS){ i.checked = false; toast(`Maksimum ${MAKS_CHECKERS} CHECKERS`); } });
    w.querySelector('#ckBatal').onclick = () => w.remove();
    w.querySelector('#ckOk').onclick = async () => {
      const pilih = [...w.querySelectorAll('[data-ck]:checked')].map(i => i.dataset.ck), sebab = w.querySelector('#ckSebab').value;
      if(pilih.length > MAKS_CHECKERS) return toast(`Maksimum ${MAKS_CHECKERS} CHECKERS`);
      if(!sebabSah(sebab)) return toast('Sila tulis sebab (sekurang-kurangnya 5 aksara)');
      if(pilih.slice().sort().join() === kini.slice().sort().join()) return toast('Tiada perubahan');
      w.remove();
      if(!await sahkanPin('🎖 Sahkan pelantikan CHECKERS', {sebab: false})) return;
      try{ await simpanTetapan({checkers: pilih, versiCheckers: (tetapan.versiCheckers || 0) + 1}, 'checkers', kini, pilih, sebab); toast('✅ CHECKERS dikemas kini'); }
      catch(e){ toast('⚠ Gagal: ' + (e.code === 'permission-denied' ? 'akses ditolak (rules)' : e.message)); }
    };
  }
  function borangMasa(){
    const [a, b] = masa();
    const w = document.createElement('div'); w.style.cssText = 'position:fixed;inset:0;background:#0008;z-index:90;display:flex;align-items:center;justify-content:center;padding:16px';
    w.innerHTML = `<div class="card" style="width:100%;max-width:380px;margin:0"><h3 style="margin-top:0">🕖 Masa checking global</h3>
      <p class="muted" style="margin-top:0">Satu masa untuk semua kumpulan & cawangan.</p>
      <div class="grid2"><div><label>Masa 1</label><input id="mA" type="time" value="${a}"></div><div><label>Masa 2</label><input id="mB" type="time" value="${b}"></div></div>
      <label>Sebab (wajib)</label><input id="mSebab" placeholder="cth: waktu operasi Ramadan">
      <div class="grid2" style="margin-top:10px"><button class="btn" id="mBatal">Batal</button><button class="btn pri" id="mOk">Simpan</button></div></div>`;
    document.body.appendChild(w);
    w.querySelector('#mBatal').onclick = () => w.remove();
    w.querySelector('#mOk').onclick = async () => {
      const baru = [w.querySelector('#mA').value, w.querySelector('#mB').value].sort(), sebab = w.querySelector('#mSebab').value;
      if(!masaSah(baru)) return toast('Dua masa berbeza diperlukan');
      if(!sebabSah(sebab)) return toast('Sila tulis sebab (sekurang-kurangnya 5 aksara)');
      if(baru.join() === masa().join()) return toast('Tiada perubahan');
      w.remove();
      if(!await sahkanPin('🎖 Sahkan ubah masa CHECKERS', {sebab: false})) return;
      try{ await simpanTetapan({masa: baru, versiMasa: (tetapan.versiMasa || 0) + 1}, 'masa', masa(), baru, sebab); toast('✅ Masa checking dikemas kini'); }
      catch(e){ toast('⚠ Gagal: ' + (e.code === 'permission-denied' ? 'akses ditolak (rules)' : e.message)); }
    };
  }

  // ---------- Cetak A4 (untuk tandatangan pegawai) ----------
  async function cetakA4(){
    const ps = peserta(), t = tarikh(), [m1, m2] = masa();
    const fotos = {};
    for(const r of rekodCK){ try{ const d = await getDoc(doc(store, 'parol_checkers_foto', r.id)); if(d.exists()) fotos[r.id] = d.data().data; }catch(_){} }
    const blok = (slot, mj) => {
      const rs = rekodCK.filter(r => r.slot === slot).sort((a, b) => (a.masa?.seconds || 0) - (b.masa?.seconds || 0));
      const hadir = new Set(rs.flatMap(r => r.hadir || []));
      return `<h2>Sesi ${slot + 1} · ${mj}</h2>
        ${rs.length ? rs.map(r => `<p>Direkod oleh <b>${esc(r.idStaf || '')} ${esc(nama(r.olehId))}</b> · ${esc(namaCaw(r.cawangan))} · ${r.masa?.seconds ? new Date(r.masa.seconds * 1000).toLocaleTimeString('en-GB') : ''}${(r.pendua || []).length ? ' · <b>⚠ gambar pendua</b>' : ''}</p>${fotos[r.id] ? `<img src="${fotos[r.id]}">` : ''}`).join('') : '<p><i>Tiada rekod CHECKERS untuk sesi ini.</i></p>'}
        <table><tr><th>#</th><th>ID</th><th>Nama</th><th>Program</th><th>Hadir</th></tr>${ps.map((p, i) => `<tr><td>${i + 1}</td><td>${esc(p.idStaf || '')}</td><td>${esc(p.nama)}</td><td>${esc(p.obb || '')}</td><td>${rs.length ? (hadir.has(p.id) ? '✔' : '✘') : ''}</td></tr>`).join('')}</table>`;
    };
    const w = window.open('', '_blank');
    if(!w) return toast('Benarkan pop-up untuk cetak');
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>CHECKERS ${t}</title><style>
      @page{size:A4;margin:14mm}body{font-family:Arial,sans-serif;font-size:12px;color:#111}h1{font-size:18px;margin:0}h2{font-size:14px;margin:16px 0 6px;border-bottom:1px solid #999}
      table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:4px 6px;text-align:left}img{max-width:60%;max-height:70mm;display:block;margin:6px 0}
      .ttd{display:flex;gap:40px;margin-top:28px}.ttd div{flex:1;border-top:1px solid #111;padding-top:4px}</style></head><body>
      <h1>Senarai CHECKERS Peserta OBB — Mama Lion & Lion King</h1><div>Tarikh: <b>${t}</b> · Masa checking: ${m1} & ${m2} · Dicetak: ${new Date().toLocaleString('en-GB')} oleh ${esc(saya().nama)}</div>
      ${blok(0, m1)}${blok(1, m2)}
      <div class="ttd"><div>Tandatangan pegawai<br><br>Nama:<br>Tarikh:</div><div>Cop / pengesahan</div></div>
      <script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`);
    w.document.close();
  }

  // ---------- Dashboard Lion Parol ----------
  function htmlPeserta(){
    const ps = peserta().filter(p => !cari || `${p.idStaf} ${p.nama} ${p.obb}`.toLowerCase().includes(cari.toLowerCase()));
    const status = id => { const r = hadirP.filter(x => x.stafId === id).sort((a, b) => (a.masa?.seconds || 0) - (b.masa?.seconds || 0)); const akhir = r.at(-1);
      return !akhir ? '<span class="tag bad">belum punch</span>' : akhir.jenis === 'masuk' ? `<span class="tag ok">🟢 masuk ${akhir.masa?.seconds ? new Date(akhir.masa.seconds * 1000).toLocaleTimeString('en-GB').slice(0, 5) : ''}</span>` : '<span class="tag">🔴 keluar</span>'; };
    return `<div class="card"><input id="pCari" placeholder="🔎 Cari ID / nama / program" value="${esc(cari)}">
      <div class="muted" style="margin:8px 0">${ps.length} peserta · status ${tarikh() === hariIni() ? 'hari ini' : tarikh()}</div>
      ${ps.map(p => `<div class="item" data-profil="${esc(p.id)}" style="cursor:pointer"><div><b>${esc(p.idStaf || '')} · ${esc(p.nama)}</b><small>${esc(p.obb || '')}${(tetapan.checkers || []).includes(p.id) ? ' · ✅ CHECKERS' : ''}${gredTerkini(p.id) ? ' · gred ' + gredTerkini(p.id) : ''}</small><div style="margin-top:4px">${htmlLesen(p)}</div></div>${status(p.id)}</div>`).join('') || '<p class="muted">Tiada peserta. Tanda Program OBB (PBSL / CSI) dalam Apps Akaun → Pekerja.</p>'}</div>`;
  }
  function htmlKehadiran(){
    const rs = hadirP.slice().sort((a, b) => (b.masa?.seconds || 0) - (a.masa?.seconds || 0));
    return `<div class="card"><h3 style="margin-top:0">Kehadiran selfie peserta</h3>
      ${rs.map(r => `<div class="item"><div><b>${r.jenis === 'masuk' ? '🟢 MASUK' : '🔴 KELUAR'} ${r.masa?.seconds ? new Date(r.masa.seconds * 1000).toLocaleTimeString('en-GB').slice(0, 5) : ''} · ${esc(r.idStaf || '')} ${esc(r.nama || '')}</b>
        <small>${esc(namaCaw(r.cawangan))}${r.luarKawasan ? ' · <b style="color:#b91c1c">luar kawasan</b>' : ''}${r.gps ? '' : ' · tiada GPS'}</small></div>
        <button class="btn" data-selfie="${r.id}" style="padding:8px 10px">📷</button></div>`).join('') || '<p class="muted">Tiada rekod kehadiran peserta pada tarikh ini.</p>'}</div>`;
  }
  function htmlRekodCK(){
    const [m1, m2] = masa();
    return [0, 1].map(slot => { const rs = rekodCK.filter(r => r.slot === slot);
      return `<div class="card"><h3 style="margin-top:0">Sesi ${slot + 1} · ${slot ? m2 : m1}</h3>
        ${rs.map(r => `<div class="item"><div><b>${esc(namaCaw(r.cawangan))} · ${(r.hadir || []).length}/${r.jumlah || '?'} hadir</b>
          <small>${esc(r.idStaf || '')} ${esc(nama(r.olehId))} · ${r.masa?.seconds ? new Date(r.masa.seconds * 1000).toLocaleTimeString('en-GB') : ''}${(r.pendua || []).length ? ' · <b style="color:#b91c1c">⚠ gambar pendua</b>' : ''}${r.catatan ? ' · ' + esc(r.catatan) : ''}</small>
          ${(r.tidakHadir || []).length ? `<br><small>Tidak hadir: ${(r.tidakHadir || []).map(id => esc(idStaf(id) || nama(id))).join(', ')}</small>` : ''}</div>
          <button class="btn" data-ckfoto="${r.id}" style="padding:8px 10px">📷</button></div>`).join('') || '<p class="muted">Belum ada rekod.</p>'}</div>`; }).join('');
  }
  function htmlCheckers(){
    const ck = tetapan.checkers || [], [m1, m2] = masa();
    return `<div class="card"><div class="between"><h3 style="margin:0">✅ CHECKERS aktif</h3>${penuh() ? '<button class="btn emas" id="btnTukarCK" style="padding:8px 10px">Lantik / batal</button>' : ''}</div>
        ${ck.length ? ck.map(id => `<div class="item"><div><b>${esc(idStaf(id))} · ${esc(nama(id))}</b></div><span class="tag ok">aktif</span></div>`).join('') : '<p class="muted">Belum ada CHECKERS dilantik.</p>'}
        <div class="between" style="margin-top:8px"><div>🕖 Masa global: <b>${m1}</b> & <b>${m2}</b></div>${penuh() ? '<button class="btn" id="btnMasa" style="padding:8px 10px">Ubah</button>' : ''}</div>
        ${penuh() ? '' : '<p class="muted" style="margin-bottom:0">Pelantikan & masa hanya boleh diubah oleh pegawai Parol (kuasa 🎖).</p>'}</div>
      ${htmlRekodCK()}
      <button class="btn pri big" id="btnA4">🖨 Cetak A4 untuk tandatangan pegawai</button>`;
  }
  function htmlLog(){
    return `<div class="card"><h3 style="margin-top:0">📜 Log Lion Parol</h3>${logP.map(l => `<div class="item"><div><b>${l.jenis === 'checkers' ? '✅ CHECKERS' : '🕖 Masa'} · ${esc(l.idStaf || '')} ${esc(l.oleh || '')}</b>
      <small>${l.masa?.seconds ? new Date(l.masa.seconds * 1000).toLocaleString('en-GB') : ''} · ${esc(JSON.stringify(l.jenis === 'checkers' ? (l.sebelum || []).map(nama) : l.sebelum))} → ${esc(JSON.stringify(l.jenis === 'checkers' ? (l.selepas || []).map(nama) : l.selepas))}</small><small>Sebab: ${esc(l.sebab || '')}</small></div></div>`).join('') || '<p class="muted">Tiada log.</p>'}</div>`;
  }
  function viewParol(){
    if(!bolehPantau()) return '<div class="card notice bad">ID ini tiada kuasa Lion Parol. Hubungi Dato\' / Datin.</div>';
    if(seg === 'Slip' && !penuh() && !akaunPantau) seg = 'Peserta';
    langganTarikh(); langganBulan(); if(seg === 'Queue') langganQueue(); else stopQ(); if(seg === 'Jadual') langganJadual();
    const html = `<div class="card" style="padding:10px"><div class="between"><b>🛡 Lion Parol</b><input id="pTarikh" type="date" value="${tarikh()}" style="width:auto;margin:0"></div></div>
      <div class="seg" style="grid-template-columns:repeat(4,1fr)">${SEG_PAROL.filter(x => x !== 'Slip' || penuh() || akaunPantau).map(s => `<button class="${s === seg ? 'on' : ''}" data-pseg="${s}" style="font-size:12px">${s}${s === 'Mesej' && balasanBaru() ? ` (${balasanBaru()})` : ''}</button>`).join('')}</div>
      ${akaunPantau ? '<div class="notice" style="margin-bottom:10px">👁 Dibuka dari Apps Akaun — paparan pantau sahaja.</div>' : ''}
      ${({Peserta: htmlPeserta, Kehadiran: htmlKehadiran, CHECKERS: htmlCheckers, Jadual: htmlJadual, Markah: htmlMarkahParol, Mesej: htmlMesejParol, Queue: htmlQueue, Slip: htmlSlip, Log: htmlLog})[seg]()}`;
    return html;
  }
  function pasangParol(){
    document.querySelectorAll('[data-pseg]').forEach(b => b.onclick = () => { seg = b.dataset.pseg; rerender(true); });
    const tg = document.getElementById('pTarikh'); if(tg) tg.onchange = () => { tarikhP = tg.value || null; rerender(true); };
    const c = document.getElementById('pCari'); if(c){ c.oninput = () => { cari = c.value; const pos = c.selectionStart; rerender(true); const n = document.getElementById('pCari'); if(n){ n.focus(); n.setSelectionRange(pos, pos); } }; }
    document.querySelectorAll('[data-selfie]').forEach(b => b.onclick = () => lihatFoto(['kakitangan', PUSAT, 'kehadiran_gambar'], b.dataset.selfie, 'Selfie kehadiran'));
    document.querySelectorAll('[data-ckfoto]').forEach(b => b.onclick = () => lihatFoto(['parol_checkers_foto'], b.dataset.ckfoto, 'Gambar CHECKERS'));
    const t1 = document.getElementById('btnTukarCK'); if(t1) t1.onclick = borangCheckers;
    const t2 = document.getElementById('btnMasa'); if(t2) t2.onclick = borangMasa;
    const a4 = document.getElementById('btnA4'); if(a4) a4.onclick = cetakA4;
    document.querySelectorAll('[data-profil]').forEach(b => b.onclick = () => profil(b.dataset.profil));
    pasangMarkahParol(); pasangMesej(); pasangSlip();
  }

  // ---------- Lion Crew: tab CHECKERS (peserta yang dilantik sahaja) ----------
  let ckSlot = null, ckCaw = null, ckHadir = new Set(), ckFoto = '', ckFail = null, ckNota = '';
  function viewCheckers(){
    if(!sayaChecker()) return '<div class="card notice bad">Anda bukan CHECKERS aktif.</div>';
    langganTarikh();
    const [m1, m2] = masa(); if(ckSlot == null) ckSlot = slotHampir(masa()); if(!ckCaw) ckCaw = CAWANGAN[0].id;
    const ps = peserta(), sudah = rekodCK.filter(r => r.slot === ckSlot && r.cawangan === ckCaw && r.tarikh === hariIni());
    return `<div class="card"><h3 style="margin-top:0">✅ CHECKERS · ${hariIni()}</h3>
        <div class="seg" style="grid-template-columns:1fr 1fr">${[m1, m2].map((m, i) => `<button class="${i === ckSlot ? 'on' : ''}" data-ckslot="${i}"><b>Sesi ${i + 1}</b>${m}</button>`).join('')}</div>
        <div class="seg" style="grid-template-columns:1fr 1fr">${CAWANGAN.map(c => `<button class="${c.id === ckCaw ? 'on' : ''}" data-ckcaw="${c.id}">${esc(c.nama)}</button>`).join('')}</div>
        ${sudah.length ? `<div class="notice">Sesi ini sudah direkod ${sudah.length} kali di ${esc(namaCaw(ckCaw))}. Rekod baharu akan ditambah (rekod lama kekal).</div>` : ''}</div>
      <div class="card"><div class="between"><h3 style="margin:0">Semakan nama</h3><span class="tag">${ckHadir.size}/${ps.length} hadir</span></div>
        ${ps.map(p => `<label class="item" style="cursor:pointer"><div><b>${esc(p.idStaf || '')} · ${esc(p.nama)}</b><small>${esc(p.obb || '')}</small></div><input type="checkbox" data-ckh="${esc(p.id)}" ${ckHadir.has(p.id) ? 'checked' : ''} style="width:26px;height:26px"></label>`).join('')}</div>
      <div class="card"><h3 style="margin-top:0">📷 Gambar kumpulan</h3>
        ${ckFoto ? `<img class="prev" src="${ckFoto}">` : '<p class="muted">Ambil gambar sekarang dengan kamera telefon (bukan dari galeri).</p>'}
        <button class="btn big" id="ckKamera">${ckFoto ? '🔄 Ambil semula' : '📷 Buka kamera'}</button>
        <input id="ckFail" type="file" accept="image/*" capture="environment" class="hidden">
        <label>Catatan (pilihan)</label><input id="ckNota" placeholder="cth: 2 orang di tandas" value="${esc(ckNota)}">
        <button class="btn pri big" id="ckHantar" style="margin-top:10px" ${ckFoto ? '' : 'disabled'}>✅ HANTAR REKOD CHECKERS</button></div>`;
  }
  function pasangCheckers(){
    document.querySelectorAll('[data-ckslot]').forEach(b => b.onclick = () => { ckSlot = +b.dataset.ckslot; rerender(true); });
    document.querySelectorAll('[data-ckcaw]').forEach(b => b.onclick = () => { ckCaw = b.dataset.ckcaw; rerender(true); });
    document.querySelectorAll('[data-ckh]').forEach(i => i.onchange = () => { i.checked ? ckHadir.add(i.dataset.ckh) : ckHadir.delete(i.dataset.ckh); rerender(true); });
    const inp = document.getElementById('ckFail'), btn = document.getElementById('ckKamera');
    if(btn) btn.onclick = () => { inp.value = ''; inp.click(); };
    if(inp) inp.onchange = async () => {
      const f = inp.files[0]; if(!f) return;
      if(f.lastModified && Date.now() - f.lastModified > 3 * 60 * 1000) return toast('⚠ Gambar mesti diambil sekarang dengan kamera, bukan dari galeri.');
      try{
        const s = saya(), kini = new Date();
        const baris = [`CHECKERS ${kini.toLocaleDateString('en-GB')} ${kini.toLocaleTimeString('en-GB')}`, `Sesi ${ckSlot + 1} (${masa()[ckSlot]}) · ${namaCaw(ckCaw)}`, `${s.idStaf || ''} ${s.nama}`];
        ckFoto = await capGambar(f, baris, 1600, 0.8);
        if(ckFoto.length > 950000) ckFoto = await capGambar(f, baris, 1280, 0.7);
        ckFail = f; rerender(true);
      }catch(_){ toast('Gagal baca gambar'); }
    };
    const n = document.getElementById('ckNota'); if(n) n.oninput = () => { ckNota = n.value; };
    const h = document.getElementById('ckHantar'); if(h) h.onclick = hantarCheckers;
  }
  async function hantarCheckers(){
    if(!ckFoto) return toast('Ambil gambar kumpulan dahulu');
    if(!navigator.onLine) return toast('⚠ Tiada internet. Rekod perlu online supaya masa server direkod.');
    if(!sayaChecker()) return toast('Anda bukan CHECKERS aktif');
    if(!await sahkanPin('✅ Sahkan rekod CHECKERS', {sebab: false})) return;
    const s = saya(), ps = peserta();
    try{
      const hash = await hashTeks(ckFoto);
      let pendua = [];
      try{ const q = await getDocs(query(collection(store, 'parol_checkers'), where('hash', '==', hash))); pendua = q.docs.map(d => d.id); }catch(_){}
      const ref = doc(collection(store, 'parol_checkers')), b = writeBatch(store), t = hariIni();
      b.set(ref, {tarikh: t, bulan: t.slice(0, 7), slot: ckSlot, masaJadual: masa()[ckSlot], versiMasa: tetapan.versiMasa || 0, cawangan: ckCaw,
        hadir: [...ckHadir], tidakHadir: ps.filter(p => !ckHadir.has(p.id)).map(p => p.id), jumlah: ps.length, hash, pendua,
        catatan: ckNota.trim().slice(0, 200), oleh: s.nama, olehId: s.id, idStaf: s.idStaf || '', masa: serverTimestamp()});
      b.set(doc(store, 'parol_checkers_foto', ref.id), {data: ckFoto, hash, olehId: s.id, masa: serverTimestamp()});
      await b.commit();
      log('Lion Crew: rekod CHECKERS', `Sesi ${ckSlot + 1} ${masa()[ckSlot]} · ${namaCaw(ckCaw)} · ${ckHadir.size}/${ps.length} hadir${pendua.length ? ' · ⚠ gambar pendua' : ''}`);
      toast(pendua.length ? '⚠ Disimpan — gambar sama pernah dihantar (ditanda pendua)' : '✅ Rekod CHECKERS disimpan');
      ckFoto = ''; ckFail = null; ckNota = ''; ckHadir = new Set(); rerender(true);
    }catch(e){ toast('⚠ Gagal: ' + (e.code === 'permission-denied' ? 'akses ditolak (rules)' : e.message)); }
  }

  // ---------- 📈 Markah prestasi (A–D) ----------
  const gredTerkini = id => { const m = markahL.filter(x => x.stafId === id && x.status === 'disahkan')[0]; return m ? gred(m.markah).g : ''; };
  function htmlMarkahParol(){
    const L = markahL;
    return `<div class="card"><div class="between"><h3 style="margin:0">📈 Markah prestasi · ${bulan()}</h3>${bolehTulis() ? '<button class="btn emas" id="mkBaru" style="padding:8px 10px">+ Penilaian</button>' : ''}</div>
      <div class="muted" style="font-size:12px;margin-top:6px">A 90–100 Cemerlang · B 75–89 Baik · C 60–74 Perlu penambahbaikan · D 0–59 Perlu tindakan susulan. Pengesahan akhir oleh pegawai Parol (🎖).</div></div>
      ${L.map(m => { const g = gred(m.markah); return `<div class="card"><div class="between"><b>${esc(m.idStaf || '')} · ${esc(m.nama || '')}</b><span class="tag ${g.kelas}">${g.g} · ${m.markah}</span></div>
        <small class="muted">${KRITERIA.map(([k, l]) => `${l} ${m.kriteria?.[k] ?? '-'}`).join(' · ')}</small>
        ${m.positif ? `<div style="margin-top:6px">➕ ${esc(m.positif)}</div>` : ''}${m.negatif ? `<div>➖ ${esc(m.negatif)}</div>` : ''}
        <div class="muted" style="font-size:12px;margin-top:4px">Sebab: ${esc(m.sebab || '')} · penilai ${esc(m.oleh || '')} · ${fMasa(m.masa)}${m.adaBukti ? ` · <a href="#" data-mkbukti="${m.id}" onclick="return false">📎 bukti</a>` : ''}</div>
        ${m.penjelasan ? `<div class="notice" style="margin-top:6px">💬 Penjelasan peserta (${fMasa(m.masaPenjelasan)}): ${esc(m.penjelasan)}</div>` : ''}
        <div class="between" style="margin-top:6px">${m.status === 'disahkan' ? `<span class="tag ok">✅ disahkan · ${esc(m.sahOleh || '')} ${fMasa(m.masaSah)}</span>` : '<span class="tag warn">menunggu pengesahan</span>'}
        ${m.status !== 'disahkan' && penuh() ? `<button class="btn pri" data-mksah="${m.id}" style="padding:8px 10px">✅ Sahkan</button>` : ''}</div></div>`; }).join('') || '<div class="card muted">Tiada penilaian bulan ini.</div>'}`;
  }
  function borangMarkah(){
    const w = document.createElement('div'); w.style.cssText = 'position:fixed;inset:0;background:#0008;z-index:90;display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow:auto';
    let bukti = '';
    w.innerHTML = `<div class="card" style="width:100%;max-width:440px;margin:0"><h3 style="margin-top:0">📈 Penilaian prestasi</h3>
      <label>Peserta</label><select id="mkP">${peserta().map(p => `<option value="${esc(p.id)}">${esc(p.idStaf || '')} · ${esc(p.nama)}</option>`).join('')}</select>
      <label>Bulan</label><input id="mkB" type="month" value="${hariIni().slice(0, 7)}">
      <div class="grid2">${KRITERIA.map(([k, l]) => `<div><label>${l} (0–100)</label><input data-mkk="${k}" type="number" inputmode="numeric" min="0" max="100"></div>`).join('')}</div>
      <div class="tag" id="mkHasil" style="margin-top:8px">Markah: -</div>
      <label>➕ Penilaian positif</label><input id="mkPos" placeholder="cth: membantu rakan, datang awal">
      <label>➖ Penilaian negatif</label><input id="mkNeg" placeholder="cth: lewat 2 kali minggu ini">
      <label>Sebab / ringkasan (wajib)</label><input id="mkSebab">
      <label>Bukti (pilihan)</label><input id="mkBukti" type="file" accept="image/*"><img id="mkPrev" class="prev hidden">
      <div class="grid2" style="margin-top:10px"><button class="btn" id="mkBatal">Batal</button><button class="btn pri" id="mkOk">Simpan</button></div></div>`;
    document.body.appendChild(w);
    const kriteria = () => Object.fromEntries([...w.querySelectorAll('[data-mkk]')].map(i => [i.dataset.mkk, i.value === '' ? NaN : Math.round(Number(i.value))]));
    w.querySelectorAll('[data-mkk]').forEach(i => i.oninput = () => { const m = purataMarkah(kriteria()); w.querySelector('#mkHasil').textContent = m == null ? 'Markah: -' : `Markah: ${m} · Gred ${gred(m).g} (${gred(m).label})`; });
    w.querySelector('#mkBukti').onchange = async e => { const f = e.target.files[0]; if(!f) return; try{ bukti = await capGambar(f, null, 900, 0.6); const im = w.querySelector('#mkPrev'); im.src = bukti; im.classList.remove('hidden'); }catch(_){ toast('Gagal baca gambar'); } };
    w.querySelector('#mkBatal').onclick = () => w.remove();
    w.querySelector('#mkOk').onclick = async () => {
      const k = kriteria(), m = purataMarkah(k), p = st(w.querySelector('#mkP').value), b = w.querySelector('#mkB').value, sebab = w.querySelector('#mkSebab').value;
      if(!p) return toast('Pilih peserta'); if(!/^\d{4}-\d{2}$/.test(b)) return toast('Pilih bulan');
      if(m == null) return toast('Isi semua 7 kriteria (0–100)'); if(!sebabSah(sebab)) return toast('Sila tulis sebab (sekurang-kurangnya 5 aksara)');
      w.remove();
      if(!await sahkanPin(`📈 Sahkan penilaian ${p.nama}`, {sebab: false})) return;
      const s0 = saya(), ref = doc(collection(store, 'parol_markah')), bt = writeBatch(store);
      bt.set(ref, {stafId: p.id, idStaf: p.idStaf || '', nama: p.nama, bulan: b, kriteria: k, markah: m, gred: gred(m).g, positif: w.querySelector('#mkPos').value.trim().slice(0, 300), negatif: w.querySelector('#mkNeg').value.trim().slice(0, 300),
        sebab: sebab.trim().slice(0, 500), adaBukti: !!bukti, status: 'menunggu', oleh: s0.nama, olehId: s0.id, masa: serverTimestamp()});
      if(bukti) bt.set(doc(store, 'parol_markah_bukti', ref.id), {data: bukti, olehId: s0.id, masa: serverTimestamp()});
      try{ await bt.commit(); log('Lion Parol: penilaian prestasi', `${p.idStaf} ${p.nama} · ${b} · ${m} (${gred(m).g})`); toast('✅ Penilaian disimpan — menunggu pengesahan'); }
      catch(e){ toast('⚠ Gagal: ' + (e.code === 'permission-denied' ? 'akses ditolak (rules)' : e.message)); }
    };
  }
  async function sahkanMarkah(id){
    const m = markahL.find(x => x.id === id); if(!m) return;
    if(!await sahkanPin(`✅ Sahkan markah ${m.nama} (${m.markah}, gred ${gred(m.markah).g})`, {sebab: false})) return;
    const s0 = saya();
    try{ await updateDoc(doc(store, 'parol_markah', id), {status: 'disahkan', sahOleh: s0.nama, sahOlehId: s0.id, masaSah: serverTimestamp()}); log('Lion Parol: sahkan markah', `${m.idStaf} ${m.nama} · ${m.bulan} · ${m.markah}`); toast('✅ Markah disahkan'); }
    catch(e){ toast('⚠ Gagal: ' + (e.code === 'permission-denied' ? 'akses ditolak (rules)' : e.message)); }
  }
  function pasangMarkahParol(){
    const b = document.getElementById('mkBaru'); if(b) b.onclick = borangMarkah;
    document.querySelectorAll('[data-mksah]').forEach(x => x.onclick = () => sahkanMarkah(x.dataset.mksah));
    document.querySelectorAll('[data-mkbukti]').forEach(x => x.onclick = () => lihatFoto(['parol_markah_bukti'], x.dataset.mkbukti, 'Bukti penilaian'));
  }

  // ---------- 👤 Profil peserta ----------
  async function profil(id){
    const p = st(id); if(!p) return;
    const w = document.createElement('div'); w.style.cssText = 'position:fixed;inset:0;background:#0008;z-index:90;display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow:auto';
    w.innerHTML = `<div class="card" style="width:100%;max-width:440px;margin:0"><div class="between"><h3 style="margin:0">👤 ${esc(p.idStaf || '')} · ${esc(p.nama)}</h3><button class="btn" id="prTutup" style="padding:6px 10px">✕</button></div>
      <div style="margin:8px 0">${esc(p.obb || '')} ${htmlLesen(p)}${(tetapan.checkers || []).includes(p.id) ? ' <span class="tag ok">✅ CHECKERS</span>' : ''}</div><div id="prIsi" class="muted">Memuatkan…</div></div>`;
    document.body.appendChild(w);
    w.querySelector('#prTutup').onclick = () => w.remove(); w.onclick = e => { if(e.target === w) w.remove(); };
    try{
      const b = hariIni().slice(0, 7);
      const [h, mk] = await Promise.all([getDocs(query(K(PUSAT, 'kehadiran'), where('stafId', '==', id), where('bulan', '==', b))), getDocs(query(collection(store, 'parol_markah'), where('stafId', '==', id)))]);
      const hari = [...new Set(h.docs.map(d => d.data().tarikh))].sort().reverse();
      const M = mk.docs.map(d => d.data()).sort((x, y) => String(y.bulan).localeCompare(String(x.bulan)));
      w.querySelector('#prIsi').innerHTML = `<div class="grid2"><div class="card" style="margin:0"><div class="muted">Hari hadir ${b}</div><div class="metric">${hari.length}</div></div><div class="card" style="margin:0"><div class="muted">Gred terkini</div><div class="metric">${M.find(x => x.status === 'disahkan') ? gred(M.find(x => x.status === 'disahkan').markah).g : '-'}</div></div></div>
        <h4>Sejarah markah</h4>${M.map(x => `<div class="item"><div><b>${esc(x.bulan)} · ${x.markah} (${gred(x.markah).g})</b><small>${esc(x.sebab || '')}${x.penjelasan ? ' · 💬 ' + esc(x.penjelasan) : ''}</small></div><span class="tag ${x.status === 'disahkan' ? 'ok' : 'warn'}">${x.status}</span></div>`).join('') || '<p class="muted">Tiada.</p>'}
        <h4>Hari hadir bulan ini</h4><div class="muted">${hari.join(', ') || 'Tiada rekod.'}</div>`;
    }catch(e){ w.querySelector('#prIsi').textContent = 'Gagal memuatkan: ' + (e.code || e.message); }
  }

  // ---------- 💬 Mesej & arahan (status baca / pengesahan) ----------
  const statusDari = (mid, sid) => statusL.find(x => x.mesejId === mid && x.stafId === sid);
  const penerima = m => m.kepada === 'semua' ? peserta().map(p => p.id) : [m.kepada];
  const balasanBaru = () => mesejL.filter(m => m.dari === 'peserta' && !statusL.some(x => x.mesejId === m.id && x.stafId === 'parol')).length;
  function htmlMesejParol(){
    const L = mesejL.slice().reverse();
    return `${bolehTulis() ? `<div class="card"><h3 style="margin-top:0">✉ Hantar kepada peserta</h3>
        <label>Kepada</label><select id="msK"><option value="semua">Semua peserta OBB</option>${peserta().map(p => `<option value="${esc(p.id)}">${esc(p.idStaf || '')} · ${esc(p.nama)}</option>`).join('')}</select>
        <div class="seg" style="grid-template-columns:1fr 1fr;margin-top:8px"><button class="on" data-msj="mesej">💬 Mesej</button><button data-msj="arahan">📌 Arahan (wajib sahkan)</button></div>
        <textarea id="msT" rows="3" placeholder="Tulis mesej / arahan"></textarea>
        <button class="btn pri big" id="msHantar" style="margin-top:8px">Hantar</button></div>` : ''}
      <div class="card"><h3 style="margin-top:0">Mesej ${bulan()}</h3>${L.map(m => {
        if(m.dari === 'peserta') return `<div class="item"><div><b>↩ ${esc(m.idStaf || '')} ${esc(m.oleh || '')}</b><small>${fMasa(m.masa)}</small><div>${esc(m.teks)}</div></div>${statusL.some(x => x.mesejId === m.id && x.stafId === 'parol') ? '<span class="tag">dibaca</span>' : '<span class="tag warn">baru</span>'}</div>`;
        const R = penerima(m), baca = R.filter(id => statusDari(m.id, id)?.baca).length, ack = R.filter(id => statusDari(m.id, id)?.ack).length;
        return `<div class="item"><div><b>${m.jenis === 'arahan' ? '📌 ARAHAN' : '💬'} → ${m.kepada === 'semua' ? 'semua' : esc(idStaf(m.kepada) || nama(m.kepada))}</b><small>${esc(m.oleh || '')} · ${fMasa(m.masa)}</small><div>${esc(m.teks)}</div>
          <small>👁 dibaca ${baca}/${R.length}${m.perluAck ? ` · ✅ disahkan ${ack}/${R.length}` : ''}${R.length && baca < R.length ? ' · belum baca: ' + R.filter(id => !statusDari(m.id, id)?.baca).map(id => esc(idStaf(id) || nama(id))).join(', ') : ''}</small></div></div>`; }).join('') || '<p class="muted">Tiada mesej.</p>'}</div>`;
  }
  let msJenis = 'mesej';
  async function hantarMesej(dari, kepada, teks, jenis){
    const s0 = saya(); teks = (teks || '').trim();
    if(teks.length < 2) return toast('Tulis mesej dahulu');
    const b = hariIni().slice(0, 7);
    try{ await setDoc(doc(collection(store, 'parol_mesej')), {dari, kepada, jenis, perluAck: jenis === 'arahan', teks: teks.slice(0, 1000), bulan: b, oleh: s0.nama, olehId: s0.id, idStaf: s0.idStaf || '', masa: serverTimestamp()});
      log(dari === 'parol' ? 'Lion Parol: hantar ' + jenis : 'Lion Crew: balas mesej Parol', `${kepada === 'semua' ? 'semua peserta' : kepada === 'parol' ? 'Lion Parol' : idStaf(kepada) || kepada} · ${teks.slice(0, 80)}`); toast('✅ Dihantar'); return true; }
    catch(e){ toast('⚠ Gagal: ' + (e.code === 'permission-denied' ? 'akses ditolak (rules)' : e.message)); return false; }
  }
  const statusDihantar = new Set();
  async function tandaStatus(m, sid, {ack = false} = {}){
    const ada = statusDari(m.id, sid), ref = doc(store, 'parol_mesej_status', `${m.id}__${sid}`), kunci = `${m.id}__${sid}__${ack ? 'ack' : 'baca'}`;
    if(ada?.baca && (!ack || ada.ack)) return;
    if(statusDihantar.has(kunci)) return; statusDihantar.add(kunci);
    try{ await setDoc(ref, {mesejId: m.id, stafId: sid, bulan: m.bulan, baca: ada?.baca || serverTimestamp(), ack: ack ? serverTimestamp() : (ada?.ack || null), olehId: saya().id}); }catch(e){ console.warn('status mesej', e); }
  }
  function pasangMesej(){
    document.querySelectorAll('[data-msj]').forEach(b => b.onclick = () => { msJenis = b.dataset.msj; document.querySelectorAll('[data-msj]').forEach(x => x.classList.toggle('on', x === b)); });
    const h = document.getElementById('msHantar');
    if(h) h.onclick = async () => { const ok = await hantarMesej(mod === 'crew' ? 'peserta' : 'parol', mod === 'crew' ? 'parol' : document.getElementById('msK').value, document.getElementById('msT').value, mod === 'crew' ? 'mesej' : msJenis); if(ok){ document.getElementById('msT').value = ''; msJenis = 'mesej'; } };
    // Parol: balasan peserta ditanda dibaca bila tab Mesej dibuka
    if(mod !== 'crew' && seg === 'Mesej' && bolehTulis()) mesejL.filter(m => m.dari === 'peserta' && !statusL.some(x => x.mesejId === m.id && x.stafId === 'parol')).forEach(m => tandaStatus(m, 'parol'));
  }

  // ---------- 🚗 Queue dua cawangan (tanpa RM / nama / telefon / keahlian) ----------
  function langganQueue(){
    const t = hariOperasi();
    if(unsubQ.t === t && unsubQ.length) return;
    stopQ(); unsubQ.t = t;
    for(const c of CAWANGAN) unsubQ.push(onSnapshot(query(LS(c.id, 'order'), where('tarikh', '==', t)), s => { queueC[c.id] = ringkasQueue(s.docs.map(d => d.data())); if(seg === 'Queue') rerender(); }, () => {}));
  }
  function htmlQueue(){
    return CAWANGAN.map(c => { const q = queueC[c.id] || ringkasQueue([]);
      return `<div class="card"><h3 style="margin-top:0">🚗 ${esc(c.nama)} · ${hariOperasi()}</h3>
        <div class="grid2"><div class="card" style="margin:0"><div class="muted">Menunggu</div><div class="metric">${q.menunggu}</div></div><div class="card" style="margin:0"><div class="muted">Sedang diproses</div><div class="metric">${q.diproses}</div></div>
        <div class="card" style="margin:0"><div class="muted">Siap belum bayar</div><div class="metric">${q.siapBelumBayar}</div></div><div class="card" style="margin:0"><div class="muted">Siap dibayar</div><div class="metric">${q.siapDibayar}</div></div></div>
        <div class="muted" style="margin-top:8px">Jumlah didaftarkan hari ini: <b>${q.daftar}</b> (rekod kaunter, bukan kiraan kenderaan fizikal)</div>
        ${penuh() && q.plat.length ? `<div style="margin-top:6px">${q.plat.map(x => `<span class="tag" style="margin:2px">${esc(x.plat)} · ${esc(x.status)}</span>`).join('')}</div>` : ''}</div>`; }).join('');
  }

  // ---------- 📅 Jadual kerja peserta (roster 7 hari dari tarikh dipilih) ----------
  let rosterP = {}, unsubR = null, rosterDari = '';
  function langganJadual(){
    const t = tarikh(); if(unsubR && rosterDari === t) return;
    if(unsubR) unsubR(); rosterDari = t;
    unsubR = onSnapshot(query(K(PUSAT, 'roster'), where('tarikh', '>=', t), where('tarikh', '<=', tambahHari(t, 6))), s => { rosterP = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); if(seg === 'Jadual') rerender(); }, () => {});
    unsub.push(() => { if(unsubR){ unsubR(); unsubR = null; } });
  }
  function htmlJadual(){
    const t = tarikh(), hari = [...Array(7)].map((_, i) => tambahHari(t, i));
    return `<div class="card"><h3 style="margin-top:0">📅 Jadual kerja peserta</h3><div class="muted" style="font-size:12px">7 hari dari ${t} · daripada roster Apps Pekerja</div></div>
      ${hari.map(h => { const r = rosterP[h] || {}; const L = peserta().map(p => ({p, k: r.syif?.[p.id] || '', tp: r.tempat?.[p.id]}));
        return `<div class="card"><b>${esc(fTarikhPendek(h))}</b>${L.map(x => `<div class="item"><div><b>${esc(x.p.idStaf || '')} · ${esc(x.p.nama)}</b>${x.tp?.c ? `<small>${esc(namaCaw(x.tp.c))}</small>` : ''}</div><span class="tag ${x.k ? 'ok' : ''}">${x.k ? esc(namaSyif(x.k)) : 'tiada'}</span></div>`).join('') || '<p class="muted">Tiada peserta.</p>'}</div>`; }).join('')}`;
  }

  // ---------- 🧾 Slip gaji pukal (baca / cetak sahaja — pegawai Parol 🎖) ----------
  function htmlSlip(){
    const b = slipBulan || hariIni().slice(0, 7);
    return `<div class="card"><div class="between"><h3 style="margin:0">🧾 Slip gaji peserta</h3><input id="slB" type="month" value="${b}" style="width:auto;margin:0"></div>
      <p class="muted" style="font-size:12px">Slip rasmi yang telah diluluskan di Apps Akaun. Lihat / cetak sahaja — tiada pengiraan atau pindaan di sini.</p>
      <button class="btn" id="slMuat">🔄 Muatkan slip ${b}</button></div>
      ${slipL.length ? `<div class="card">${slipL.map(x => `<div class="item" data-slip1="${esc(x.id)}" style="cursor:pointer"><div><b>${esc(x.idStaf || '')} · ${esc(x.nama || '')}</b><small>${esc(fBulanGaji ? fBulanGaji(x.bulan) : x.bulan)} · ${esc(x.status)}</small></div><span class="tag">lihat</span></div>`).join('')}
        <button class="btn pri big" id="slCetak" style="margin-top:8px">🖨 Cetak semua (${slipL.length})</button></div>` : slipBulan ? '<div class="card muted">Tiada slip diluluskan untuk peserta pada bulan ini.</div>' : ''}`;
  }
  function cetakSlip(L){
    const w = window.open('', '_blank'); if(!w) return toast('Benarkan pop-up untuk cetak');
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Slip gaji peserta ${esc(slipBulan)}</title><style>@media print{.slip-gaji{page-break-after:always}}body{padding:12px}</style></head><body>${L.map(x => htmlSlipGaji(x) + '<div style="height:16px"></div>').join('')}<script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`);
    w.document.close();
    log('Lion Parol: cetak slip gaji', `${slipBulan} · ${L.length} slip`);
  }
  function pasangSlip(){
    const m = document.getElementById('slMuat');
    if(m) m.onclick = async () => {
      if(!penuh() && !akaunPantau) return;
      slipBulan = document.getElementById('slB').value || hariIni().slice(0, 7);
      try{ const ids = new Set(peserta().map(p => p.id));
        const r = await getDocs(query(collection(store, 'akaun', 'mama-lion', 'gaji'), where('bulan', '==', slipBulan), where('status', 'in', ['lulus', 'dibayar'])));
        slipL = r.docs.map(d => ({id: d.id, ...d.data()})).filter(x => ids.has(x.stafId)).sort((a, b) => String(a.idStaf).localeCompare(String(b.idStaf)));
        log('Lion Parol: lihat slip gaji', `${slipBulan} · ${slipL.length} slip`); rerender();
      }catch(e){ toast('⚠ Gagal muat slip: ' + (e.code || e.message)); }
    };
    document.querySelectorAll('[data-slip1]').forEach(x => x.onclick = () => { const s1 = slipL.find(y => y.id === x.dataset.slip1); if(s1) cetakSlip([s1]); });
    const c = document.getElementById('slCetak'); if(c) c.onclick = () => cetakSlip(slipL);
  }

  // ---------- 📋 Lion Crew: tab OBB (lesen, markah saya, mesej Parol) ----------
  function viewOBB(){
    langganBulan();
    const s0 = saya(), M = markahL.filter(m => m.stafId === s0.id);
    const L = mesejL.filter(m => (m.dari === 'parol' && (m.kepada === 'semua' || m.kepada === s0.id)) || (m.dari === 'peserta' && m.olehId === s0.id)).slice().reverse();
    return `<div class="card"><h3 style="margin-top:0">📋 Program OBB saya</h3><div>${esc(s0.obb || '')} ${htmlLesen(s0)}</div></div>
      <div class="card"><h3 style="margin-top:0">💬 Mesej & arahan Lion Parol</h3>
        ${L.map(m => { if(m.dari === 'peserta') return `<div class="item"><div><b>↩ Saya</b><small>${fMasa(m.masa)}</small><div>${esc(m.teks)}</div></div></div>`;
          const sx = statusDari(m.id, s0.id);
          return `<div class="item"><div><b>${m.jenis === 'arahan' ? '📌 ARAHAN' : '💬 Mesej'} · ${esc(m.oleh || '')}</b><small>${fMasa(m.masa)}</small><div>${esc(m.teks)}</div></div>
            ${m.perluAck ? (sx?.ack ? '<span class="tag ok">✅ disahkan</span>' : `<button class="btn pri" data-ack="${m.id}" style="padding:8px 10px">✅ Sahkan terima</button>`) : '<span class="tag">dibaca</span>'}</div>`; }).join('') || '<p class="muted">Tiada mesej.</p>'}
        <textarea id="msT" rows="2" placeholder="Balas kepada Lion Parol"></textarea><button class="btn pri" id="msHantar" style="margin-top:6px">Hantar</button></div>
      <div class="card"><h3 style="margin-top:0">📈 Markah prestasi saya</h3>${M.map(m => { const g = gred(m.markah); return `<div class="item" style="display:block"><div class="between"><b>${esc(m.bulan)} · ${m.markah}</b><span class="tag ${g.kelas}">${g.g} · ${g.label}</span></div>
          <small class="muted">${KRITERIA.map(([k, l]) => `${l} ${m.kriteria?.[k] ?? '-'}`).join(' · ')}</small>${m.positif ? `<div>➕ ${esc(m.positif)}</div>` : ''}${m.negatif ? `<div>➖ ${esc(m.negatif)}</div>` : ''}
          <div class="muted" style="font-size:12px">Sebab: ${esc(m.sebab || '')} · ${m.status === 'disahkan' ? '✅ disahkan' : 'menunggu pengesahan'}</div>
          ${m.penjelasan ? `<div class="notice">💬 Penjelasan saya: ${esc(m.penjelasan)}</div>` : `<button class="btn" data-jelas="${m.id}" style="margin-top:6px;padding:8px 10px">✍ Beri penjelasan</button>`}</div>`; }).join('') || '<p class="muted">Belum ada penilaian.</p>'}</div>`;
  }
  function pasangOBB(){
    const s0 = saya();
    mesejL.filter(m => m.dari === 'parol' && (m.kepada === 'semua' || m.kepada === s0.id) && !statusDari(m.id, s0.id)?.baca).forEach(m => tandaStatus(m, s0.id));
    document.querySelectorAll('[data-ack]').forEach(b => b.onclick = async () => { const m = mesejL.find(x => x.id === b.dataset.ack); if(!m) return;
      if(!await sahkanPin('✅ Sahkan terima arahan', {sebab: false})) return; await tandaStatus(m, s0.id, {ack: true}); log('Lion Crew: sahkan arahan', m.teks.slice(0, 80)); toast('✅ Arahan disahkan diterima'); });
    document.querySelectorAll('[data-jelas]').forEach(b => b.onclick = async () => { const m = markahL.find(x => x.id === b.dataset.jelas); if(!m) return;
      const t = prompt('Penjelasan anda tentang penilaian ini:'); if(!t || t.trim().length < 3) return;
      try{ await updateDoc(doc(store, 'parol_markah', m.id), {penjelasan: t.trim().slice(0, 500), masaPenjelasan: serverTimestamp(), penjelasanOlehId: s0.id}); log('Lion Crew: penjelasan markah', `${m.bulan} · ${t.trim().slice(0, 60)}`); toast('✅ Penjelasan dihantar'); }
      catch(e){ toast('⚠ Gagal: ' + (e.code === 'permission-denied' ? 'akses ditolak (rules)' : e.message)); } });
    pasangMesej();
  }
  const ackBaru = () => { const s0 = saya(); if(!s0) return 0; return mesejL.filter(m => m.dari === 'parol' && (m.kepada === 'semua' || m.kepada === s0.id) && (m.perluAck ? !statusDari(m.id, s0.id)?.ack : !statusDari(m.id, s0.id)?.baca)).length; };

  return { mula, henti, viewParol, pasangParol, viewCheckers, pasangCheckers, viewOBB, pasangOBB, ackBaru, langganBulan, bolehPantau, sayaChecker, get sedia(){ return sedia; }, get tetapan(){ return tetapan; } };
}
