// 🛡 Lion Parol & ✅ CHECKERS — dalaman Mama Lion (Issue #4 + keputusan Dato' 10 Dis 2026)
// Dipanggil oleh pekerja/app.js (Apps Pekerja, Lion Crew & Lion Parol berkongsi kod yang sama).
//
// Firestore:
//   parol/tetapan            {checkers:[stafId ≤2], versiCheckers, masa:['07:00','19:00'], versiMasa, logId, oleh, olehId, dikemaskini}
//   parol_log/{id}           {jenis, sebelum, selepas, sebab, oleh, olehId, idStaf, masa}   — tambah sahaja (audit)
//   parol_checkers/{id}      {tarikh, slot, masaJadual, versiMasa, cawangan, hadir:[stafId], tidakHadir:[stafId], jumlah, hash, pendua:[id], catatan, oleh, olehId, idStaf, masa}
//   parol_checkers_foto/{id} {data, hash, masa}
// Kuasa (Apps Akaun → Pekerja): 🛡 parol = masuk & pantau; 🎖 parolPenuh = pegawai Parol (lantik CHECKERS, ubah masa global).
import { collection, doc, query, where, onSnapshot, getDoc, getDocs, writeBatch, serverTimestamp, orderBy, limit } from 'https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js';

export const MASA_ASAL = ['07:00', '19:00'];
export const MAKS_CHECKERS = 2;
export const SEG_PAROL = ['Peserta', 'Kehadiran', 'CHECKERS', 'Log'];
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
  const { store, saya, peserta, esc, toast, sahkanPin, capGambar, hariIni, rerender, log, CAWANGAN, K, PUSAT } = ctx;
  const refTetapan = doc(store, 'parol', 'tetapan');
  let tetapan = {checkers: [], masa: MASA_ASAL, versiCheckers: 0, versiMasa: 0}, sedia = false;
  let seg = 'Peserta', cari = '', tarikhP = null, rekodCK = [], logP = [], hadirP = [];
  const unsub = [], unsubTarikh = [];
  const bolehPantau = () => !!(saya()?.kuasa?.parol || saya()?.kuasa?.parolPenuh);
  const penuh = () => !!saya()?.kuasa?.parolPenuh;
  const masa = () => masaSah(tetapan.masa) ? tetapan.masa : MASA_ASAL;
  const sayaChecker = () => !!saya() && (tetapan.checkers || []).includes(saya().id);
  const nama = id => peserta().find(p => p.id === id)?.nama || id;
  const idStaf = id => peserta().find(p => p.id === id)?.idStaf || '';
  const namaCaw = c => CAWANGAN.find(x => x.id === c)?.nama || c || '';
  const tarikh = () => tarikhP || hariIni();
  const stopT = () => { unsubTarikh.forEach(f => f && f()); unsubTarikh.length = 0; };

  function mula(){
    henti();
    unsub.push(onSnapshot(refTetapan, s => { tetapan = {...tetapan, ...(s.exists() ? s.data() : {})}; sedia = true; rerender(); }, () => { sedia = true; }));
  }
  function henti(){ unsub.forEach(f => f && f()); unsub.length = 0; stopT(); }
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
      ${ps.map(p => `<div class="item"><div><b>${esc(p.idStaf || '')} · ${esc(p.nama)}</b><small>${esc(p.obb || '')}${(tetapan.checkers || []).includes(p.id) ? ' · ✅ CHECKERS' : ''}</small></div>${status(p.id)}</div>`).join('') || '<p class="muted">Tiada peserta. Tanda Program OBB (PBSL / CSI) dalam Apps Akaun → Pekerja.</p>'}</div>`;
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
    langganTarikh();
    const html = `<div class="card" style="padding:10px"><div class="between"><b>🛡 Lion Parol</b><input id="pTarikh" type="date" value="${tarikh()}" style="width:auto;margin:0"></div></div>
      <div class="seg" style="grid-template-columns:repeat(4,1fr)">${SEG_PAROL.map(s => `<button class="${s === seg ? 'on' : ''}" data-pseg="${s}" style="font-size:12px">${s}</button>`).join('')}</div>
      ${({Peserta: htmlPeserta, Kehadiran: htmlKehadiran, CHECKERS: htmlCheckers, Log: htmlLog})[seg]()}`;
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

  return { mula, henti, viewParol, pasangParol, viewCheckers, pasangCheckers, bolehPantau, sayaChecker, get sedia(){ return sedia; }, get tetapan(){ return tetapan; } };
}
