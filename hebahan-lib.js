// =====================================================================
// hebahan-lib.js — 📲 Hebahan WhatsApp (promosi, hebahan & jemputan Safari Members)
// Kempen dicipta oleh Dato' / Datin di Apps Akaun → senarai penerima dijana sekali →
// pekerja berkuasa 📲 menghantar satu demi satu dari Apps Kaunter (WhatsApp kedai, "Hantar Berturut").
//
// Firestore (dalaman sahaja — tiada akses awam / Apps Pekerja):
//   hebahan/{id}                 {tajuk, jenis:'jemputan'|'promosi', cawangan, sasaran, hariLama, mesej, had, tamat,
//                                 status:'draf'|'aktif'|'jeda'|'selesai', jumlah, bilDihantar, bilLangkau, bilBerhenti,
//                                 hari:{'YYYY-MM-DD': n}, dicipta, oleh, dijana, ringkasJana}
//   hebahan/{id}/penerima/{tel}  {tel, nama, plat, no, status:'baru'|'dihantar'|'langkau'|'berhenti', masa, oleh}
//   hebahan_tel/{tel}            {henti:true, masaHenti, olehHenti} · {dijemput: masa} — senarai berhenti & sudah dijemput
// Tiada nombor telefon disimpan dalam repo — semua dalam Firestore.
// =====================================================================
import { normTelefon, telefonSah, paparTelefon, normPlat } from './safari-lib.js?v=2026.12.26-3';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hariMY = (t = Date.now()) => new Date(t + 8 * 3600e3).toISOString().slice(0, 10);   // tarikh waktu Malaysia
const HARI_MS = 864e5;
export const CAW_HB = {'mama-lion': 'Mama Lion', 'lion-king': 'Lion King'};
export const SASARAN_HB = {
  jemput: 'Pelanggan bukan ahli (nombor dari rekod order)',
  ahli: 'Semua ahli yang setuju terima promosi',
  'ahli-lama': 'Ahli setuju promosi yang lama tidak datang'
};
export const STATUS_HB = {draf: ['📝 Draf', '#64748b'], aktif: ['▶ Aktif', '#16a34a'], jeda: ['⏸ Dijeda', '#d97706'], selesai: ['✅ Selesai', '#1F3A68']};
const BERHENTI = '\n\nBalas *BERHENTI* jika tidak mahu terima mesej promosi.';
export const TEMPLAT_HB = {
  jemputan: {tajuk: 'Jemputan Safari Members', jenis: 'jemputan', sasaran: 'jemput',
    mesej: 'Salam {nama} 🦁\n\nTerima kasih kerana pernah menghantar kenderaan {plat} ke {kedai}.\n\nJom sertai *Lion Members* — kad cop digital PERCUMA:\n⭐ Setiap cucian yang layak = 1 cop\n🎁 Cop ke-5 = Free Wash 1, cop ke-10 = Free Wash 2\n\nDaftar di sini (1 minit): {pautan}' + BERHENTI},
  // 📇 Kad cop fizikal lama — kaunter terima sehingga KAD_LAMA_TAMAT (31 Dis 2026); keputusan Dato' 26 Dis
  kadlama: {tajuk: 'Kad cop lama tamat 31 Dis', jenis: 'promosi', sasaran: 'ahli', tamat: '2026-12-31',
    mesej: 'Salam {nama} 🦁\n\nMasih ada *kad cop fizikal lama* {kedai}? Bawa ke kaunter *sebelum 31 Disember 2026* untuk dipindah ke kad digital Lion Members anda.\n\n⭐ Baki cop disambung ke kad digital\n🎁 Free Wash kad lama yang belum dituntut terus dimasukkan\n\nSelepas 31 Disember, kad lama tidak lagi diterima di kaunter.\n\nInfo lanjut: {pautan}' + BERHENTI},
  akhirtahun: {tajuk: 'Cucian Akhir Tahun', jenis: 'promosi', sasaran: 'ahli', tamat: new Date().getFullYear() + '-12-31',
    mesej: 'Salam {nama} 🦁\n\n*CUCIAN AKHIR TAHUN* di {kedai}!\n✨ [isi tawaran — cth: Promo A RM45 sahaja]\n\nSambut tahun baru dengan kereta berkilat. Tawaran sah hingga 31 Dis.\n\nLihat promosi: {pautan}' + BERHENTI}
};
// Pautan Apps Pelanggan (relatif kepada folder apps: /akaun/ atau /lionsafari/)
export const pautanHB = k => new URL(`../pelanggan/?c=${k.cawangan}&buka=${k.jenis === 'jemputan' ? 'daftar' : 'promosi'}${k.promoId && k.jenis !== 'jemputan' ? '&p=' + encodeURIComponent(k.promoId) : ''}`, location.href).href;
export function isiMesej(k, p){
  const nama = (p.nama || '').trim();
  return String(k.mesej || '')
    .replace(/\{nama\}/g, nama || 'Tuan / Puan')
    .replace(/\{plat\}/g, p.plat || 'anda')
    .replace(/\{kedai\}/g, (CAW_HB[k.cawangan] || 'Mama Lion') + ' Premium Car Wash')
    .replace(/\{pautan\}/g, pautanHB(k));
}
const tutupTel = t => paparTelefon(t).replace(/\d(?=\d{3})/g, (d, i) => i > 2 ? '•' : d);
const baki = k => Math.max(0, (k.jumlah || 0) - (k.bilDihantar || 0) - (k.bilLangkau || 0) - (k.bilBerhenti || 0));
const hariIniN = k => (k.hari || {})[hariMY()] || 0;
const lencana = st => { const [t, w] = STATUS_HB[st] || STATUS_HB.draf; return `<span style="display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;background:${w}1a;color:${w};border:1px solid ${w}55">${t}</span>`; };
const bar = (a, b) => `<div style="height:8px;border-radius:99px;background:#e5e7eb;overflow:hidden;margin:6px 0"><div style="height:100%;width:${b ? Math.min(100, Math.round(a / b * 100)) : 0}%;background:#C9A646"></div></div>`;

// =====================================================================
// APPS AKAUN — cipta kempen, jana senarai, aktif / jeda, keputusan
// ctx = {store, fs:{collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, addDoc, query, where, onSnapshot, writeBatch},
//        buka(html), tutup(), toast, refresh(), pengguna()}
// =====================================================================
export function modulHebahanAkaun(ctx){
  const {store, fs} = ctx;
  let senarai = null, unsub = null, sibuk = '';
  const $m = s => document.querySelector('#modalBox ' + s);
  function mula(){
    if(unsub) return;
    unsub = fs.onSnapshot(fs.collection(store, 'hebahan'), s => {
      senarai = s.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => (b.dicipta || 0) - (a.dicipta || 0)); ctx.refresh();
    }, e => { senarai = []; ctx.toast('⚠ Hebahan: ' + (e.code === 'permission-denied' ? 'Firestore Rules belum dikemas kini' : e.message)); ctx.refresh(); });
  }
  function html(){
    mula();
    if(!senarai) return '<div class="card muted">Memuatkan hebahan…</div>';
    const kad = k => {
      const b = baki(k), siap = (k.jumlah || 0) - b;
      return `<div class="card" style="border-left:5px solid ${(STATUS_HB[k.status] || STATUS_HB.draf)[1]};border-radius:0 12px 12px 0">
        <div class="between" style="gap:8px;flex-wrap:wrap"><div><b style="font-size:16px">${k.jenis === 'jemputan' ? '💌' : '📣'} ${esc(k.tajuk)}</b> ${lencana(k.status)}<br>
          <span class="muted" style="font-size:13px">${esc(CAW_HB[k.cawangan] || k.cawangan)} · ${esc(SASARAN_HB[k.sasaran] || '')}${k.sasaran === 'ahli-lama' ? ` (≥ ${k.hariLama || 60} hari)` : ''} · had ${k.had || 50}/hari${k.tamat ? ` · hingga ${esc(k.tamat)}` : ''}</span></div></div>
        ${k.dijana ? `${bar(siap, k.jumlah)}<div style="display:flex;gap:14px;flex-wrap:wrap;font-size:14px">
            <span>👥 <b>${k.jumlah || 0}</b> penerima</span><span>✅ ${k.bilDihantar || 0} dihantar</span><span>⏭ ${k.bilLangkau || 0} langkau</span><span>⛔ ${k.bilBerhenti || 0} berhenti</span><span>⏳ <b>${b}</b> baki</span><span>📅 hari ini ${hariIniN(k)}/${k.had || 50}</span></div>
            ${k.ringkasJana ? `<div class="muted" style="font-size:12px;margin-top:4px">${esc(k.ringkasJana)}</div>` : ''}`
          : '<div class="muted" style="margin:6px 0">Senarai penerima belum dijana.</div>'}
        <div class="row" style="margin-top:10px;flex-wrap:wrap;gap:6px">
          ${k.status === 'draf' || k.status === 'jeda' ? `<button class="small" data-hbedit="${k.id}">✏️ Ubah</button>` : ''}
          ${k.status === 'draf' ? `<button class="small" data-hbjana="${k.id}">👥 ${k.dijana ? 'Jana semula' : 'Jana'} senarai</button>` : ''}
          <button class="small" data-hblihat="${k.id}">👁 Contoh mesej</button>
          ${(k.status === 'draf' || k.status === 'jeda') && k.dijana && b ? `<button class="primary small" data-hbstatus="${k.id}|aktif">▶ Aktifkan</button>` : ''}
          ${k.status === 'aktif' ? `<button class="small" data-hbstatus="${k.id}|jeda">⏸ Jeda</button>` : ''}
          ${k.status !== 'selesai' && k.dijana && (k.bilDihantar || 0) > 0 ? `<button class="small" data-hbstatus="${k.id}|selesai">✅ Tamatkan</button>` : ''}
          ${k.bilDihantar ? `<button class="small" data-hbhasil="${k.id}">📊 Keputusan</button>` : ''}
          ${k.status !== 'aktif' ? `<button class="small danger" data-hbpadam="${k.id}">🗑</button>` : ''}
        </div></div>`;
    };
    return `<div class="card"><div class="section-title"><h3>📲 Hebahan WhatsApp</h3></div>
        <p class="muted" style="margin-top:0">Cipta kempen di sini → <b>Jana senarai</b> → <b>Aktifkan</b>. Pekerja berkuasa 📲 menghantar dari <b>Kaunter → Safari Members → Hebahan</b> menggunakan WhatsApp kedai, satu demi satu (Hantar Berturut). Setiap mesej ada pilihan BERHENTI; nombor yang minta berhenti tidak akan dihantar lagi.</p>
        <div class="row" style="flex-wrap:wrap;gap:8px"><button class="primary" data-hbbaru="jemputan">💌 Jemputan Safari Members</button>${hariMY() <= '2026-12-31' ? '<button class="primary" data-hbbaru="kadlama">📇 Kad lama tamat 31 Dis</button>' : ''}<button class="primary" data-hbbaru="akhirtahun">✨ Cucian Akhir Tahun</button><button data-hbbaru="kosong">+ Kempen kosong</button></div>
        <div class="notice" style="margin-top:10px;font-size:13px">⚠ Nombor kedai boleh disekat WhatsApp jika ramai penerima tekan <i>Report / Block</i>. Mulakan dengan had <b>50 sehari</b>, mesej peribadi ({nama}, {plat}) & naikkan perlahan-lahan.</div></div>
      ${sibuk ? `<div class="card notice">⏳ ${esc(sibuk)}</div>` : ''}
      ${senarai.map(kad).join('') || '<div class="card muted">Belum ada kempen.</div>'}`;
  }
  function pasang(){
    document.querySelectorAll('[data-hbbaru]').forEach(b => b.onclick = () => borang(null, b.dataset.hbbaru));
    document.querySelectorAll('[data-hbedit]').forEach(b => b.onclick = () => borang(b.dataset.hbedit));
    document.querySelectorAll('[data-hbjana]').forEach(b => b.onclick = () => jana(b.dataset.hbjana));
    document.querySelectorAll('[data-hblihat]').forEach(b => b.onclick = () => contoh(senarai.find(k => k.id === b.dataset.hblihat)));
    document.querySelectorAll('[data-hbstatus]').forEach(b => b.onclick = () => { const [id, st] = b.dataset.hbstatus.split('|'); tukarStatus(id, st); });
    document.querySelectorAll('[data-hbhasil]').forEach(b => b.onclick = () => keputusan(senarai.find(k => k.id === b.dataset.hbhasil)));
    document.querySelectorAll('[data-hbpadam]').forEach(b => b.onclick = () => padam(b.dataset.hbpadam));
  }
  function borang(id, templat){
    const k = id ? senarai.find(x => x.id === id) : {cawangan: 'mama-lion', had: 50, hariLama: 60, ...(typeof templat === 'object' ? templat : TEMPLAT_HB[templat] || {tajuk: '', jenis: 'promosi', sasaran: 'ahli', mesej: 'Salam {nama} 🦁\n\n' + BERHENTI.trim()})};
    const dikunci = id && k.dijana;   // selepas jana: sasaran & cawangan tidak boleh diubah
    ctx.buka(`<div class="section-title"><h3>${id ? '✏️ Ubah kempen' : '📲 Kempen baru'}</h3><button class="small" id="hbTutup">✕</button></div>
      <label>Tajuk kempen</label><input id="hbTajuk" value="${esc(k.tajuk)}" placeholder="cth: Cucian Akhir Tahun 2026">
      <div class="two"><div><label>Jenis</label><select id="hbJenis" ${dikunci ? 'disabled' : ''}><option value="jemputan" ${k.jenis === 'jemputan' ? 'selected' : ''}>💌 Jemputan ahli</option><option value="promosi" ${k.jenis !== 'jemputan' ? 'selected' : ''}>📣 Promosi / hebahan</option></select></div>
        <div><label>Cawangan (kaunter yang menghantar)</label><select id="hbCaw" ${dikunci ? 'disabled' : ''}>${Object.entries(CAW_HB).map(([c, n]) => `<option value="${c}" ${k.cawangan === c ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>
      <label>Sasaran</label><select id="hbSasaran" ${dikunci ? 'disabled' : ''}>${Object.entries(SASARAN_HB).map(([s, n]) => `<option value="${s}" ${k.sasaran === s ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <div class="two"><div id="hbLamaBox"><label>Tidak datang sekurang-kurangnya (hari)</label><input id="hbLama" type="number" min="7" value="${k.hariLama || 60}" ${dikunci ? 'disabled' : ''}></div>
        <div><label>Had hantar sehari</label><input id="hbHad" type="number" min="5" max="250" value="${k.had || 50}"></div>
        <div><label>Tamat kempen (pilihan)</label><input id="hbTamat" type="date" value="${esc(k.tamat || '')}"></div></div>
      <label>Mesej WhatsApp</label><textarea id="hbMesej" rows="11" style="font-family:inherit">${esc(k.mesej)}</textarea>
      <p class="muted" style="font-size:12px;margin-top:0">Diisi automatik: <code>{nama}</code> <code>{plat}</code> <code>{kedai}</code> <code>{pautan}</code> (jemputan → borang daftar Safari Members; promosi → tab Promosi Apps Pelanggan). Gambar poster: letak dalam <b>⭐ Pelanggan → Promosi</b> — ia dipapar bila pelanggan buka pautan.</p>
      <div class="muted" style="font-size:12px;margin-bottom:4px">Contoh:</div><div id="hbPrev" style="white-space:pre-wrap;background:#e7f7e3;border-radius:10px;padding:10px 12px;font-size:14px"></div>
      ${dikunci ? '<p class="muted" style="font-size:12px">Senarai sudah dijana — jenis, cawangan & sasaran dikunci. Padam & cipta semula jika perlu tukar.</p>' : ''}
      <button class="primary" style="width:100%;padding:14px;margin-top:10px" id="hbSimpan">SIMPAN${id ? '' : ' DRAF'}</button>`);
    const prev = () => { const d = {mesej: $m('#hbMesej').value, cawangan: $m('#hbCaw').value, jenis: $m('#hbJenis').value, promoId: k.promoId};
      $m('#hbPrev').textContent = isiMesej(d, {nama: 'Ahmad', plat: 'WXY 1234'}); $m('#hbLamaBox').style.display = $m('#hbSasaran').value === 'ahli-lama' ? '' : 'none'; };
    ['#hbMesej', '#hbCaw', '#hbJenis', '#hbSasaran'].forEach(s => $m(s).addEventListener('input', prev)); prev();
    $m('#hbJenis').onchange = () => { if($m('#hbJenis').value === 'jemputan') $m('#hbSasaran').value = 'jemput'; else if($m('#hbSasaran').value === 'jemput') $m('#hbSasaran').value = 'ahli'; prev(); };
    $m('#hbTutup').onclick = ctx.tutup;
    $m('#hbSimpan').onclick = async () => {
      const d = {tajuk: $m('#hbTajuk').value.trim(), jenis: $m('#hbJenis').value, cawangan: $m('#hbCaw').value, sasaran: $m('#hbSasaran').value,
        hariLama: Math.max(7, parseInt($m('#hbLama').value) || 60), had: Math.min(250, Math.max(5, parseInt($m('#hbHad').value) || 50)),
        tamat: $m('#hbTamat').value, mesej: $m('#hbMesej').value.trim(), dikemaskini: Date.now(), dikemaskiniOleh: ctx.pengguna(), ...(k.promoId ? {promoId: k.promoId} : {})};
      if(!d.tajuk) return ctx.toast('Sila isi tajuk');
      if(d.mesej.length < 20) return ctx.toast('Mesej terlalu pendek');
      if(d.jenis === 'jemputan' && d.sasaran !== 'jemput') return ctx.toast('Jemputan ahli → sasaran mesti pelanggan bukan ahli');
      if(!/BERHENTI/i.test(d.mesej) && !confirm('Mesej tiada pilihan BERHENTI. Disyorkan ada supaya nombor kedai tidak dilapor spam. Simpan juga?')) return;
      try{
        if(id){ if(dikunci){ delete d.jenis; delete d.cawangan; delete d.sasaran; delete d.hariLama; } await fs.updateDoc(fs.doc(store, 'hebahan', id), d); }
        else await fs.addDoc(fs.collection(store, 'hebahan'), {...d, status: 'draf', jumlah: 0, bilDihantar: 0, bilLangkau: 0, bilBerhenti: 0, hari: {}, dicipta: Date.now(), oleh: ctx.pengguna()});
        ctx.tutup(); ctx.toast(id ? '✅ Kempen dikemas kini' : '✅ Draf disimpan — tekan 👥 Jana senarai');
      }catch(e){ ctx.toast('⚠ ' + (e.code || e.message)); }
    };
  }
  function contoh(k){
    ctx.buka(`<div class="section-title"><h3>👁 Contoh mesej</h3><button class="small" id="hbTutup">✕</button></div>
      <div style="white-space:pre-wrap;background:#e7f7e3;border-radius:10px;padding:12px;font-size:15px">${esc(isiMesej(k, {nama: 'Ahmad', plat: 'WXY 1234'}))}</div>
      <p class="muted" style="font-size:12px">Pautan: ${esc(pautanHB(k))}</p>`);
    $m('#hbTutup').onclick = ctx.tutup;
  }
  // ---- Jana senarai penerima (sekali; dibaca semula hanya bila Jana semula) ----
  async function bina(k){
    const dlm = new Map(), kecuali = {ahli: 0, henti: 0, jemput: 0, tidakSah: 0};
    const telS = await fs.getDocs(fs.collection(store, 'hebahan_tel'));
    const tel = new Map(telS.docs.map(d => [d.id, d.data()]));
    const ahliS = await fs.getDocs(fs.collection(store, 'ahli'));
    const ahli = ahliS.docs.map(d => ({id: d.id, ...d.data()}));
    const telAhli = new Set(ahli.map(a => normTelefon(a.telefon)));
    const tambah = (t, nama, plat, masa) => {
      t = normTelefon(t);
      if(!telefonSah(t)){ kecuali.tidakSah++; return; }
      if(tel.get(t)?.henti){ kecuali.henti++; return; }
      const ada = dlm.get(t);
      if(!ada || (masa || 0) > (ada.masa0 || 0)) dlm.set(t, {tel: t, nama: (nama || ada?.nama || '').trim().slice(0, 60), plat: plat || ada?.plat || '', masa0: masa || 0});
    };
    if(k.sasaran === 'jemput'){
      const s = await fs.getDocs(fs.query(fs.collection(store, 'lionsafari', k.cawangan, 'order'), fs.where('telefon', '>', '')));
      const dilihat = new Set();
      s.docs.forEach(d => { const o = d.data(); const t = normTelefon(o.telefon);
        if(o.batal || o.status === 'Batal') return;
        if(telAhli.has(t)){ if(!dilihat.has(t)){ dilihat.add(t); kecuali.ahli++; } return; }
        if(tel.get(t)?.dijemput){ if(!dilihat.has(t)){ dilihat.add(t); kecuali.jemput++; } return; }
        tambah(t, o.nama, o.plat, o.masaBayar || o.masaDibuat || 0); });
    } else {
      const had = Date.now() - (k.hariLama || 60) * HARI_MS;
      ahli.forEach(a => {
        if(!a.setujuPromosi) return;
        const akhir = Math.max(a.daftarMasa || 0, ...(a.lawatan || []).map(l => l.t || 0));
        if(k.sasaran === 'ahli-lama' && akhir > had) return;
        tambah(a.telefon, a.nama, (a.plat || [])[0] || '', akhir);
      });
      kecuali.tolakPromo = ahli.filter(a => !a.setujuPromosi).length;
    }
    return {senarai: [...dlm.values()].sort((a, b) => (b.masa0 || 0) - (a.masa0 || 0)), kecuali};
  }
  async function jana(id){
    const k = senarai.find(x => x.id === id); if(!k || sibuk) return;
    sibuk = 'Menjana senarai penerima…'; ctx.refresh();
    try{
      const {senarai: l, kecuali} = await bina(k);
      sibuk = ''; ctx.refresh();
      const ring = k.sasaran === 'jemput'
        ? `${kecuali.ahli} sudah ahli · ${kecuali.jemput} sudah dijemput · ${kecuali.henti} minta berhenti · ${kecuali.tidakSah} no. tidak sah — dikecualikan`
        : `${kecuali.tolakPromo || 0} ahli tidak setuju promosi · ${kecuali.henti} minta berhenti · ${kecuali.tidakSah} no. tidak sah — dikecualikan`;
      if(!l.length) return ctx.toast('Tiada penerima layak. ' + ring);
      if(!confirm(`Jana ${l.length} penerima untuk "${k.tajuk}"?\n\n${ring}.\n\nDengan had ${k.had || 50}/hari, mengambil masa ~${Math.ceil(l.length / (k.had || 50))} hari.`)) return;
      sibuk = `Menyimpan ${l.length} penerima…`; ctx.refresh();
      if(k.dijana){   // jana semula: buang senarai lama
        const lama = await fs.getDocs(fs.collection(store, 'hebahan', id, 'penerima'));
        for(let i = 0; i < lama.docs.length; i += 400){ const b = fs.writeBatch(store); lama.docs.slice(i, i + 400).forEach(d => b.delete(d.ref)); await b.commit(); }
      }
      for(let i = 0; i < l.length; i += 400){
        const b = fs.writeBatch(store);
        l.slice(i, i + 400).forEach((p, j) => b.set(fs.doc(store, 'hebahan', id, 'penerima', p.tel), {tel: p.tel, nama: p.nama, plat: p.plat, no: i + j + 1, status: 'baru'}));
        await b.commit();
      }
      await fs.updateDoc(fs.doc(store, 'hebahan', id), {jumlah: l.length, bilDihantar: 0, bilLangkau: 0, bilBerhenti: 0, hari: {}, dijana: Date.now(), ringkasJana: ring, dijanaOleh: ctx.pengguna()});
      ctx.toast(`✅ ${l.length} penerima sedia — tekan ▶ Aktifkan`);
    }catch(e){ ctx.toast('⚠ ' + (e.code === 'failed-precondition' ? 'Indeks Firestore diperlukan — cuba lagi sebentar' : (e.code || e.message))); }
    sibuk = ''; ctx.refresh();
  }
  async function tukarStatus(id, st){
    const k = senarai.find(x => x.id === id);
    if(st === 'aktif' && !confirm(`Aktifkan "${k.tajuk}"?\n\nKaunter ${CAW_HB[k.cawangan]} boleh mula menghantar (had ${k.had || 50} sehari).`)) return;
    if(st === 'selesai' && !confirm(`Tamatkan "${k.tajuk}"? Baki ${baki(k)} penerima tidak akan dihantar.`)) return;
    try{ await fs.updateDoc(fs.doc(store, 'hebahan', id), {status: st, [`masa_${st}`]: Date.now(), dikemaskiniOleh: ctx.pengguna()}); ctx.toast(STATUS_HB[st][0]); }
    catch(e){ ctx.toast('⚠ ' + (e.code || e.message)); }
  }
  async function padam(id){
    const k = senarai.find(x => x.id === id);
    if(!confirm(`Padam kempen "${k.tajuk}" & senarai penerimanya?${k.bilDihantar ? '\n\nRekod berhenti & sudah dijemput kekal.' : ''}`)) return;
    try{
      const l = await fs.getDocs(fs.collection(store, 'hebahan', id, 'penerima'));
      for(let i = 0; i < l.docs.length; i += 400){ const b = fs.writeBatch(store); l.docs.slice(i, i + 400).forEach(d => b.delete(d.ref)); await b.commit(); }
      await fs.deleteDoc(fs.doc(store, 'hebahan', id)); ctx.toast('🗑 Kempen dipadam');
    }catch(e){ ctx.toast('⚠ ' + (e.code || e.message)); }
  }
  async function keputusan(k){
    ctx.buka(`<div class="section-title"><h3>📊 ${esc(k.tajuk)}</h3><button class="small" id="hbTutup">✕</button></div><div id="hbHasil" class="muted">Mengira…</div>`);
    $m('#hbTutup').onclick = ctx.tutup;
    try{
      const s = await fs.getDocs(fs.query(fs.collection(store, 'hebahan', k.id, 'penerima'), fs.where('status', '==', 'dihantar')));
      const l = s.docs.map(d => d.data());
      let tukar = '';
      if(k.jenis === 'jemputan'){
        const a = await fs.getDocs(fs.collection(store, 'ahli'));
        const daftar = new Map(a.docs.map(d => d.data()).map(x => [normTelefon(x.telefon), x.daftarMasa || 0]));
        const jadi = l.filter(p => (daftar.get(p.tel) || 0) > (p.masa || 0));
        tukar = `<div class="card" style="text-align:center"><div class="muted">Daftar Safari Members selepas jemputan</div><div class="metric">${jadi.length}</div><div class="muted">${l.length ? Math.round(jadi.length / l.length * 100) : 0}% daripada ${l.length} dihantar</div></div>`;
      }
      const perHari = Object.entries(k.hari || {}).sort().reverse().slice(0, 14);
      const perStaf = {}; l.forEach(p => { perStaf[p.oleh || '—'] = (perStaf[p.oleh || '—'] || 0) + 1; });
      $m('#hbHasil').innerHTML = tukar + `<div class="two"><div><b>Ikut hari</b>${perHari.map(([h, n]) => `<div class="between"><span>${esc(h)}</span><b>${n}</b></div>`).join('') || '<div>—</div>'}</div>
        <div><b>Ikut penghantar</b>${Object.entries(perStaf).map(([o, n]) => `<div class="between"><span>${esc(o)}</span><b>${n}</b></div>`).join('')}</div></div>
        <p style="font-size:12px">Ukuran "datang ke kedai" untuk promosi: semak jualan dalam tempoh kempen di Laporan Harian.</p>`;
      $m('#hbHasil').classList.remove('muted');
    }catch(e){ $m('#hbHasil').textContent = '⚠ ' + (e.code || e.message); }
  }
  return {html, pasang, baru: t => borang(null, t), henti(){ if(unsub){ unsub(); unsub = null; } senarai = null; }};
}

// =====================================================================
// APPS KAUNTER — senarai kempen aktif cawangan & "Hantar Berturut"
// ctx = {store, fs:{collection, doc, getDocs, query, where, limit, runTransaction, setDoc, updateDoc, increment},
//        cawangan, buka(html), tutup(), toast, oleh(), log(tindakan, butiran)}
// =====================================================================
export function modulHebahanKaunter(ctx){
  const {store, fs} = ctx;
  const $m = s => document.querySelector('#modalBox ' + s);
  let kempen = [], el = null;
  async function muat(){
    if(!el) return;
    el.innerHTML = '<div class="card muted">📲 Memuatkan hebahan…</div>';
    try{
      const s = await fs.getDocs(fs.query(fs.collection(store, 'hebahan'), fs.where('cawangan', '==', ctx.cawangan), fs.where('status', '==', 'aktif')));
      const kini = hariMY();
      kempen = s.docs.map(d => ({id: d.id, ...d.data()})).filter(k => !k.tamat || k.tamat >= kini);
    }catch(e){ kempen = []; }
    lukis();
  }
  function lukis(){
    if(!el) return;
    el.innerHTML = `<div class="card"><div class="between" style="flex-wrap:wrap;gap:8px"><h3 style="margin:0">📲 Hebahan WhatsApp</h3>
        <div class="row"><button class="small" id="hbHenti">⛔ Rekod BERHENTI</button><button class="small" id="hbSegar">↻</button></div></div>
      ${kempen.length ? kempen.map(k => { const n = hariIniN(k), had = k.had || 50, b = baki(k);
        return `<div style="border-top:1px solid #e5e7eb;padding:10px 0"><b>${k.jenis === 'jemputan' ? '💌' : '📣'} ${esc(k.tajuk)}</b><br>
          <span class="muted" style="font-size:13px">Baki ${b} · hari ini ${n}/${had}</span>${bar(n, had)}
          <button class="btn-ok big" data-hbmula="${k.id}" ${n >= had || !b ? 'disabled' : ''} style="width:100%">${!b ? '✅ Semua sudah dihantar' : n >= had ? '⏸ Had hari ini cukup — sambung esok' : '▶ MULA HANTAR'}</button></div>`; }).join('')
        : '<p class="muted" style="margin-bottom:0">Tiada kempen aktif untuk cawangan ini. Kempen dicipta oleh Dato\' / Datin di Apps Akaun.</p>'}</div>`;
    el.querySelector('#hbSegar').onclick = muat;
    el.querySelector('#hbHenti').onclick = rekodHenti;
    el.querySelectorAll('[data-hbmula]').forEach(b => b.onclick = () => hantarBerturut(kempen.find(k => k.id === b.dataset.hbmula)));
  }
  function rekodHenti(){
    ctx.buka(`<div class="section-title"><h3>⛔ Pelanggan minta BERHENTI</h3><button class="small" id="hbTutup">✕</button></div>
      <p class="muted" style="margin-top:0">Pelanggan yang membalas BERHENTI di WhatsApp kedai — masukkan nombornya. Nombor ini tidak akan menerima hebahan lagi.</p>
      <label>No. telefon</label><input id="hbTelH" type="tel" inputmode="tel" placeholder="01x-xxxxxxx"><button class="btn-ok big" id="hbSimpanH" style="width:100%;margin-top:10px">SIMPAN</button>`);
    $m('#hbTutup').onclick = ctx.tutup;
    $m('#hbSimpanH').onclick = async () => {
      const t = normTelefon($m('#hbTelH').value); if(!telefonSah(t)) return ctx.toast('No. telefon tidak sah');
      try{ await fs.setDoc(fs.doc(store, 'hebahan_tel', t), {henti: true, masaHenti: Date.now(), olehHenti: ctx.oleh(), cawHenti: ctx.cawangan}, {merge: true});
        ctx.log('Hebahan: rekod BERHENTI', tutupTel(t)); ctx.tutup(); ctx.toast('⛔ Direkod — tidak akan dihantar lagi'); }
      catch(e){ ctx.toast('⚠ ' + (e.code || e.message)); }
    };
  }
  // ---- Hantar Berturut ----
  async function hantarBerturut(k){
    let barisan = [], semasa = null, dihantarSesi = 0, tunggu = false;
    const had = k.had || 50;
    const ambil = async () => {
      const s = await fs.getDocs(fs.query(fs.collection(store, 'hebahan', k.id, 'penerima'), fs.where('status', '==', 'baru'), fs.limit(20)));
      barisan = s.docs.map(d => d.data()).sort((a, b) => (a.no || 0) - (b.no || 0));
    };
    const tutup = () => { document.removeEventListener('visibilitychange', balik); ctx.tutup(); muat(); };
    const lukisM = async () => {
      if(hariIniN(k) >= had){ ctx.buka(`<div style="text-align:center"><h3>⏸ Had hari ini cukup</h3><p>${hariIniN(k)}/${had} mesej dihantar hari ini untuk "${esc(k.tajuk)}". Sambung esok — melindungi nombor kedai daripada disekat.</p><button class="btn-ok big" id="hbOk">OK</button></div>`); $m('#hbOk').onclick = tutup; return; }
      if(!barisan.length) await ambil();
      semasa = barisan.shift();
      if(!semasa){ ctx.buka(`<div style="text-align:center"><h3>✅ Selesai</h3><p>Semua penerima "${esc(k.tajuk)}" sudah diuruskan.</p><button class="btn-ok big" id="hbOk">OK</button></div>`);
        $m('#hbOk').onclick = tutup; try{ await fs.updateDoc(fs.doc(store, 'hebahan', k.id), {status: 'selesai', masa_selesai: Date.now()}); }catch(_){} return; }
      const teks = isiMesej(k, semasa);
      ctx.buka(`<div class="between"><h3 style="margin:0">📲 ${esc(k.tajuk)}</h3><button class="small" id="hbTutup">✕ Berhenti</button></div>
        <div class="muted" style="font-size:13px;margin:4px 0">Sesi ini: ${dihantarSesi} dihantar · hari ini ${hariIniN(k)}/${had} · baki ~${baki(k)}</div>${bar(hariIniN(k), had)}
        <div style="font-size:18px;margin:8px 0"><b>${esc(semasa.nama || 'Tanpa nama')}</b>${semasa.plat ? ` · ${esc(semasa.plat)}` : ''}<br><span class="muted" style="font-size:14px">${esc(tutupTel(semasa.tel))} · #${semasa.no || ''}</span></div>
        <div style="white-space:pre-wrap;background:#e7f7e3;border-radius:10px;padding:10px 12px;font-size:14px;max-height:38vh;overflow:auto">${esc(teks)}</div>
        <button class="btn-ok big" id="hbHantar" style="width:100%;margin-top:10px">💬 HANTAR DI WHATSAPP</button>
        <div class="row" style="margin-top:8px"><button class="big" id="hbLangkau" style="flex:1">⏭ Langkau</button><button class="big" id="hbHentiP" style="flex:1">⛔ Tak mahu</button></div>
        <p class="muted" style="font-size:12px;margin-bottom:0">Tekan HANTAR → WhatsApp kedai dibuka dengan mesej siap → tekan ➤ send → kembali ke apps ini; penerima seterusnya dipapar automatik.</p>`);
      $m('#hbTutup').onclick = tutup;
      $m('#hbHantar').onclick = () => {
        if(tunggu) return; tunggu = true;
        window.open(`https://wa.me/${semasa.tel}?text=${encodeURIComponent(teks)}`, '_blank');   // dibuka terus (gerak isyarat pengguna) — elak disekat popup
        tanda(semasa, 'dihantar').then(() => { dihantarSesi++; });
        $m('#hbHantar').textContent = '⏳ Kembali ke apps selepas send…';
        $m('#hbHantar').insertAdjacentHTML('afterend', '<button class="btn-gold big" id="hbSeterus" style="width:100%;margin-top:8px">▶ SETERUSNYA</button>');
        $m('#hbSeterus').onclick = () => { tunggu = false; lukisM(); };
      };
      $m('#hbLangkau').onclick = async () => { await tanda(semasa, 'langkau'); lukisM(); };
      $m('#hbHentiP').onclick = async () => { if(!confirm(`Tanda ${semasa.nama || tutupTel(semasa.tel)} tidak mahu terima hebahan?`)) return; await tanda(semasa, 'berhenti'); lukisM(); };
    };
    const balik = () => { if(document.visibilityState === 'visible' && tunggu){ tunggu = false; setTimeout(lukisM, 400); } };
    document.addEventListener('visibilitychange', balik);
    async function tanda(p, st){
      ctx.sentuh?.();
      const kini = Date.now(), hari = hariMY(kini), medan = {dihantar: 'bilDihantar', langkau: 'bilLangkau', berhenti: 'bilBerhenti'}[st];
      try{
        const ok = await fs.runTransaction(store, async tx => {
          const r = fs.doc(store, 'hebahan', k.id, 'penerima', p.tel), s = await tx.get(r);
          if(!s.exists() || s.data().status !== 'baru') return false;   // sudah diuruskan oleh peranti lain
          tx.update(r, {status: st, masa: kini, oleh: ctx.oleh()});
          tx.update(fs.doc(store, 'hebahan', k.id), {[medan]: fs.increment(1), ...(st === 'dihantar' ? {[`hari.${hari}`]: fs.increment(1)} : {}), akhirHantar: kini});
          if(st === 'berhenti') tx.set(fs.doc(store, 'hebahan_tel', p.tel), {henti: true, masaHenti: kini, olehHenti: ctx.oleh(), kempen: k.id}, {merge: true});
          if(st === 'dihantar' && k.jenis === 'jemputan') tx.set(fs.doc(store, 'hebahan_tel', p.tel), {dijemput: kini, kempen: k.id}, {merge: true});
          return true;
        });
        if(!ok){ ctx.toast('ℹ Penerima ini sudah diuruskan di peranti lain'); return; }
        k[medan] = (k[medan] || 0) + 1;
        if(st === 'dihantar'){ k.hari = {...(k.hari || {}), [hari]: ((k.hari || {})[hari] || 0) + 1}; }
        ctx.log(`Hebahan: ${st}`, `${k.tajuk} · ${p.nama || ''} · ${tutupTel(p.tel)}`);
      }catch(e){ ctx.toast('⚠ Gagal simpan status: ' + (e.code || e.message)); }
    }
    ctx.log('Hebahan: mula hantar', k.tajuk);
    await lukisM();
  }
  return {pasang(e){ el = e; muat(); }};
}
