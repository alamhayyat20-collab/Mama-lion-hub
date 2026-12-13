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
//   parol_laporan/{id}       {jenis 'laporan'|'aduan'|'kesihatan', kategori, stafId, idStaf, nama, tarikh, bulan, teks, tindakanAwal, status 'baru'|'disemak'|'selesai',
//                             oleh, olehId, idStafOleh, peranan, masa, tindakan, urusOleh, urusOlehId, masaUrus}
//   parol_kemasukan/{id}     {nama, program, noRujukan, tarikhMasuk, tarikhTamat, cawangan, waris:{nama, hubungan, telefon}, catatan, adaIC, status 'baru'|'didaftar'|'ditolak', stafId, urus, oleh, olehId, idStaf, masa}
//   parol_kemasukan_sulit/{id} {noIC}  — dibaca oleh Apps Pentadbiran sahaja
//   parol_batal/{id}         {stafId, idStaf, nama, program, tarikh, sebab, rujukanSurat, status 'menunggu'|'disahkan'|'ditolak', urus, oleh, olehId, idStafOleh, masa}
// Kuasa (Apps Pentadbiran → Pekerja, 11 Dis 2026): 🛡 parol = lihat & hantar mesej; 🤝 penghubung = markah (menunggu), laporan, aduan, kesihatan & paparan Crew (tab Crew Apps Pekerja);
// 🎖 parolPenuh = semua: sahkan markah, urus aduan, CHECKERS, kemasukan & pembatalan lesen OBB. Aduan juga boleh dibuat oleh CHECKERS aktif (Lion Crew).
// Ikon Lucide v1.89.0 (lucide.dev, lesen ISC) — dibenam supaya berfungsi luar talian
export const IKON_LP = {"layout-dashboard": "<rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\" /> <rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\" />", "users": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /> <path d=\"M16 3.128a4 4 0 0 1 0 7.744\" /> <path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" />", "shield-check": "<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" /> <path d=\"m9 12 2 2 4-4\" />", "camera": "<path d=\"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z\" /> <circle cx=\"12\" cy=\"13\" r=\"3\" />", "award": "<path d=\"m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526\" /> <circle cx=\"12\" cy=\"8\" r=\"6\" />", "id-card": "<path d=\"M13 19a4 4 0 0 0-8 0\" /> <path d=\"M16 10h2\" /> <path d=\"M16 14h2\" /> <circle cx=\"9\" cy=\"12\" r=\"3\" /> <rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\" />", "file-text": "<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /> <path d=\"M14 2v5a1 1 0 0 0 1 1h5\" /> <path d=\"M10 9H8\" /> <path d=\"M16 13H8\" /> <path d=\"M16 17H8\" />", "car-front": "<path d=\"m21 8-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8\" /> <path d=\"M7 14h.01\" /> <path d=\"M17 14h.01\" /> <rect width=\"18\" height=\"8\" x=\"3\" y=\"10\" rx=\"2\" /> <path d=\"M5 18v2\" /> <path d=\"M19 18v2\" />", "messages-square": "<path d=\"M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z\" /> <path d=\"M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1\" />", "printer": "<path d=\"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2\" /> <path d=\"M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6\" /> <rect x=\"6\" y=\"14\" width=\"12\" height=\"8\" rx=\"1\" />", "settings": "<path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" /> <circle cx=\"12\" cy=\"12\" r=\"3\" />", "circle-help": "<circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"M9 9.5a3 2.5 0 0 1 6 0c0 2-2 2-3 3.5\" /> <path d=\"M12 17h.01\" />", "bell": "<path d=\"M10.268 21a2 2 0 0 0 3.464 0\" /> <path d=\"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326\" />", "user": "<path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\" /> <circle cx=\"12\" cy=\"7\" r=\"4\" />", "calendar-days": "<path d=\"M8 2v3\" /> <path d=\"M16 2v3\" /> <rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /> <path d=\"M3 9h18\" /> <path d=\"M8 13h.01\" /> <path d=\"M12 13h.01\" /> <path d=\"M16 13h.01\" /> <path d=\"M8 17h.01\" /> <path d=\"M12 17h.01\" /> <path d=\"M16 17h.01\" />", "search": "<path d=\"m21 21-4.34-4.34\" /> <circle cx=\"11\" cy=\"11\" r=\"8\" />", "list-checks": "<path d=\"M13 5h8\" /> <path d=\"M13 12h8\" /> <path d=\"M13 19h8\" /> <path d=\"m3 17 2 2 4-4\" /> <path d=\"m3 7 2 2 4-4\" />", "arrow-left": "<path d=\"m12 19-7-7 7-7\" /> <path d=\"M19 12H5\" />", "chevron-left": "<path d=\"m15 18-6-6 6-6\" />", "chevron-right": "<path d=\"m9 18 6-6-6-6\" />", "wifi-off": "<path d=\"M12 20h.01\" /> <path d=\"M8.5 16.429a5 5 0 0 1 7 0\" /> <path d=\"M5 12.859a10 10 0 0 1 5.17-2.69\" /> <path d=\"M19 12.859a10 10 0 0 0-2.007-1.523\" /> <path d=\"M2 8.82a15 15 0 0 1 4.177-2.643\" /> <path d=\"M22 8.82a15 15 0 0 0-11.288-3.764\" /> <path d=\"m2 2 20 20\" />", "triangle-alert": "<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\" /> <path d=\"M12 9v4\" /> <path d=\"M12 17h.01\" />", "clock": "<circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"M12 6v6l4 2\" />", "user-plus": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" /> <path d=\"M19 8v6\" /> <path d=\"M22 11h-6\" />", "ban": "<circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"m4.9 4.9 14.2 14.2\" />", "heart-pulse": "<path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\" /> <path d=\"M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27\" />", "clipboard-list": "<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" /> <path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\" /> <path d=\"M12 11h4\" /> <path d=\"M12 16h4\" /> <path d=\"M8 11h.01\" /> <path d=\"M8 16h.01\" />"};
import { collection, doc, query, where, onSnapshot, getDoc, getDocs, setDoc, updateDoc, writeBatch, serverTimestamp, orderBy, limit } from 'https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js';
// 📱 Rekod peranti (12 Dis 2026) — kod telefon dari punch; tanda satu telefon digunakan oleh beberapa ID pada hari sama
const petaPerantiP = rekod => { const m = {}; rekod.forEach(r => { if(r.perantiId) (m[r.perantiId] ||= new Set()).add(r.stafId); }); return m; };
const tagPerantiP = (r, peta, merah) => { if(!r.perantiId) return ''; const lain = (peta[r.perantiId]?.size || 1) - 1;
  return ` · 📱 ${r.perantiId}${lain > 0 ? ` <b style="color:${merah}">⚠ telefon sama dengan ${lain} ID lain</b>` : ''}${r.perantiBaru ? ` <b style="color:${merah}">🆕 telefon baharu</b>` : ''}`; };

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
  const { store, saya, peserta, esc, toast, sahkanPin, capGambar, hariIni, rerender, log, CAWANGAN, K, PUSAT, mod = 'pekerja', akaunPantau = false, tambahHari, namaSyif = k => k, fTarikhPendek = t => t, hariOperasi = hariIni, LS, htmlSlipGaji, fBulanGaji, jumlahGaji, bahagianDapur = d => 0, idDapurSah = (a, b) => `${a}__${b}` } = ctx;
  const refTetapan = doc(store, 'parol', 'tetapan');
  // 🛡 Logo apps Lion Parol (ditukar di Apps Pentadbiran → Tetapan Apps → Lion Parol); disimpan dalam telefon untuk skrin log masuk
  const simpanan = k => { try{ return localStorage.getItem(k) || ''; }catch(_){ return ''; } };
  let logoP = simpanan('lp_logo') || 'logo-lionparol.png', logoKepala = simpanan('lp_logo_kepala') || 'logo-kepala.png';
  function terimaLogo(d){
    logoP = d?.data || d?.src || 'logo-lionparol.png';
    logoKepala = (!d?.aktif || d.aktif === 'bina-1') ? 'logo-kepala.png' : logoP;
    try{ localStorage.setItem('lp_logo', logoP); localStorage.setItem('lp_logo_kepala', logoKepala); }catch(_){}
    const h = document.getElementById('hLogo'); if(h && mod === 'parol' && !h.classList.contains('hidden')) h.src = logoKepala;
    document.querySelectorAll('img[data-lplogo]').forEach(i => i.src = logoP);
  }
  let tetapan = {checkers: [], masa: MASA_ASAL, versiCheckers: 0, versiMasa: 0}, sedia = false;
  let seg = 'Peserta', cari = '', tarikhP = null, rekodCK = [], logP = [], hadirP = [], petaP = {};
  const unsub = [], unsubTarikh = [];
  // Dari Apps Pentadbiran (pemilik / Admin Gaji, ID Admin): pantau sahaja — tiada tulisan
  const bolehPantau = () => akaunPantau || !!(saya()?.kuasa?.parol || saya()?.kuasa?.parolPenuh);
  const penuh = () => !akaunPantau && !!saya()?.kuasa?.parolPenuh;
  const bolehMesej = () => !akaunPantau && !!(saya()?.kuasa?.parol || saya()?.kuasa?.parolPenuh);
  const penghubung = () => !akaunPantau && !!saya()?.kuasa?.penghubung;
  const bolehMarkah = () => penghubung() || penuh();
  const bolehUrusLihat = () => penuh() || akaunPantau;   // Aduan, kesihatan, kemasukan & pembatalan: 🎖 / Akaun
  const masa = () => masaSah(tetapan.masa) ? tetapan.masa : MASA_ASAL;
  const sayaChecker = () => !!saya() && (tetapan.checkers || []).includes(saya().id);
  const nama = id => peserta().find(p => p.id === id)?.nama || id;
  const idStaf = id => peserta().find(p => p.id === id)?.idStaf || '';
  const namaCaw = c => CAWANGAN.find(x => x.id === c)?.nama || c || '';
  const tarikh = () => tarikhP || hariIni();
  const stopT = () => { unsubTarikh.forEach(f => f && f()); unsubTarikh.length = 0; };
  let markahL = [], mesejL = [], statusL = [], queueC = {}, slipL = [], slipBulan = '', bulanM = null, laporanL = [], kemasukanL = [], batalL = [];
  const unsubLap = [];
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
    langganLaporan();
  }
  // 📝 Laporan / aduan / kesihatan: Lion Crew (CHECKERS) — aduan sendiri; Parol & penghubung — 150 terkini (termasuk yang belum selesai dari bulan lepas)
  function langganLaporan(){
    const s0 = saya(); if(!s0 || unsubLap.length) return;
    const q = mod === 'crew' ? query(collection(store, 'parol_laporan'), where('olehId', '==', s0.id)) : query(collection(store, 'parol_laporan'), orderBy('masa', 'desc'), limit(150));
    unsubLap.push(onSnapshot(q, s => { laporanL = s.docs.map(d => ({id: d.id, ...d.data()})).sort((x, y) => ms(y.masa) - ms(x.masa)); rerender(); }, () => {}));
    if(mod === 'parol'){
      unsubLap.push(onSnapshot(query(collection(store, 'parol_kemasukan'), orderBy('masa', 'desc'), limit(60)), s => { kemasukanL = s.docs.map(d => ({id: d.id, ...d.data()})); rerender(); }, () => {}));
      unsubLap.push(onSnapshot(query(collection(store, 'parol_batal'), orderBy('masa', 'desc'), limit(60)), s => { batalL = s.docs.map(d => ({id: d.id, ...d.data()})); rerender(); }, () => {}));
    }
  }

  function mula(){
    henti();
    unsub.push(onSnapshot(refTetapan, s => { tetapan = {...tetapan, ...(s.exists() ? s.data() : {})}; sedia = true; rerender(); }, () => { sedia = true; }));
    if(mod === 'crew') langganBulan();
    if(mod === 'parol') unsub.push(onSnapshot(doc(store, 'parol', 'logo'), s => terimaLogo(s.exists() ? s.data() : null), () => {}));
  }
  function henti(){ unsub.forEach(f => f && f()); unsub.length = 0; stopT(); stopB(); stopQ(); unsubLap.forEach(f => f && f()); unsubLap.length = 0; }
  function langganTarikh(){
    if(unsubTarikh.t === tarikh() && unsubTarikh.length) return;
    stopT(); unsubTarikh.t = tarikh(); hadirSedia = !bolehPantau(); ckSedia = false;
    unsubTarikh.push(onSnapshot(query(collection(store, 'parol_checkers'), where('tarikh', '==', tarikh())), s => { rekodCK = s.docs.map(d => ({id: d.id, ...d.data()})); ckSedia = true; rerender(); }, () => {}));
    if(bolehPantau()){
      unsubTarikh.push(onSnapshot(query(K(PUSAT, 'kehadiran'), where('tarikh', '==', tarikh())), s => { const ids = new Set(peserta().map(p => p.id)); const semua = s.docs.map(d => ({id: d.id, ...d.data()})); petaP = petaPerantiP(semua); hadirP = semua.filter(r => ids.has(r.stafId)); hadirSedia = true; rerender(); }, () => {}));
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
      ${ps.map(p => `<div class="item" data-profil="${esc(p.id)}" style="cursor:pointer"><div><b>${esc(p.idStaf || '')} · ${esc(p.nama)}</b><small>${esc(p.obb || '')}${(tetapan.checkers || []).includes(p.id) ? ' · ✅ CHECKERS' : ''}${gredTerkini(p.id) ? ' · gred ' + gredTerkini(p.id) : ''}</small><div style="margin-top:4px">${htmlLesen(p)}</div></div>${status(p.id)}</div>`).join('') || '<p class="muted">Tiada peserta. Tanda Program OBB (PBSL / CSI) dalam Apps Pentadbiran → Pekerja.</p>'}</div>`;
  }
  function htmlKehadiran(){
    const rs = hadirP.slice().sort((a, b) => (b.masa?.seconds || 0) - (a.masa?.seconds || 0));
    return `<div class="card"><h3 style="margin-top:0">Kehadiran selfie peserta</h3>
      ${rs.map(r => `<div class="item"><div><b>${r.jenis === 'masuk' ? '🟢 MASUK' : '🔴 KELUAR'} ${r.masa?.seconds ? new Date(r.masa.seconds * 1000).toLocaleTimeString('en-GB').slice(0, 5) : ''} · ${esc(r.idStaf || '')} ${esc(r.nama || '')}</b>
        <small>${esc(namaCaw(r.cawangan))}${r.luarKawasan ? ' · <b style="color:#b91c1c">luar kawasan</b>' : ''}${r.gps ? '' : ' · tiada GPS'}${tagPerantiP(r, petaP, '#b91c1c')}</small></div>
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
  // ================= 🛡 Lion Parol V1.0 — Executive Command Dashboard (spesifikasi reka bentuk 10 Dis 2026) =================
  const ik = (n, s = 20) => `<svg class="lpi" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKON_LP[n] || ''}</svg>`;
  const MODUL = [
    ['Pekerja', 'users', 'Pekerja OBB/CSI'], ['CHECKERS', 'shield-check', 'CHECKERS'], ['Kehadiran', 'camera', 'Kehadiran Selfie'],
    ['Prestasi', 'award', 'Prestasi A/B/C/D'], ['Lesen', 'id-card', 'Lesen'], ['Slip', 'file-text', 'Slip Gaji'],
    ['Queue', 'car-front', 'Queue Cawangan'], ['Komunikasi', 'messages-square', 'Komunikasi'], ['Laporan', 'printer', 'Laporan A4/PDF'],
    ['Aduan', 'triangle-alert', 'Aduan & Laporan Crew'], ['OBB', 'user-plus', 'Kemasukan & Batal Lesen']];
  let halaman = 'Utama', tapis = {status: 'semua', program: 'semua', cawangan: 'semua'}, cariMsj = '', tapisHadir = '', hadirSedia = false, ckSedia = false;
  let bulanHadir = {b: '', L: [], muat: false}, lap = {jenis: 'Kehadiran', dari: '', hingga: '', cawangan: 'semua', L: null, muat: false};
  const bolehSlip = () => penuh() || akaunPantau;
  const lesenAmaran = () => peserta().filter(p => { const b = bakiLesen(p.obbTamat, hariIni()); return b != null && b <= 30; });
  const markahTunggu = () => markahL.filter(m => m.status !== 'disahkan').length;
  const statusHari = id => { const r = hadirP.filter(x => x.stafId === id).sort((a, b) => ms(a.masa) - ms(b.masa)); return r.at(-1) || null; };
  const hadirHariIni = () => peserta().filter(p => hadirP.some(x => x.stafId === p.id && x.jenis === 'masuk')).length;
  const cip = (kelas, teks) => `<span class="lp-cip ${kelas}">${teks}</span>`;
  const kosong = (ikon, teks) => `<div class="lp-kosong">${ik(ikon, 28)}<div>${teks}</div></div>`;
  const rangka = n => `<div class="lp-kad">${[...Array(n)].map(() => '<div class="lp-skel"></div>').join('')}</div>`;
  function pasangCssLP(){
    if(document.getElementById('cssLP')) return;
    const s = document.createElement('style'); s.id = 'cssLP';
    s.textContent = `:root{--lp-navy:#071B46;--lp-gold:#F4BD38;--lp-blue:#1767C4;--lp-bg:#E8EDF3;--lp-white:#FFFFFF;--lp-success:#168A42;--lp-warning:#E7A400;--lp-danger:#C83C42;--lp-text:#17243A;--lp-radius:14px;--lp-gap:12px}
.lp{color:var(--lp-text);max-width:1280px;margin:0 auto}.lp .lpi{vertical-align:-4px;flex:none}
.lp-bar{display:flex;align-items:center;gap:10px;background:var(--lp-navy);color:#fff;border-radius:var(--lp-radius);padding:12px 14px;margin-bottom:var(--lp-gap)}
.lp-bar h2{font-size:17px;margin:0;flex:1;display:flex;align-items:center;gap:8px}.lp-bar .lpi{color:var(--lp-gold)}
.lp-bar input[type=date]{width:auto;margin:0;background:#fff;border-radius:10px;padding:6px 8px;color:var(--lp-text)}
.lp-ikbtn{min-width:44px;min-height:44px;border:0;border-radius:12px;background:#ffffff14;color:#fff;display:inline-flex;align-items:center;justify-content:center;position:relative;cursor:pointer}
.lp-ikbtn i{position:absolute;top:4px;right:4px;background:var(--lp-danger);color:#fff;border-radius:999px;font-size:10px;font-style:normal;padding:1px 5px;font-weight:700}
.lp-kad{background:var(--lp-white);border-radius:var(--lp-radius);padding:16px;margin-bottom:var(--lp-gap);box-shadow:0 1px 2px #0710260f}
.lp-kad h3{margin:0 0 10px;font-size:16px;display:flex;align-items:center;gap:8px}.lp-kad h3 .lpi{color:var(--lp-blue)}
.lp-ring{display:grid;grid-template-columns:repeat(2,1fr);gap:var(--lp-gap);margin-bottom:var(--lp-gap)}
@media(min-width:600px){.lp-ring{grid-template-columns:repeat(4,1fr)}}
.lp-stat{background:var(--lp-navy);color:#fff;border-radius:var(--lp-radius);padding:14px;min-height:86px}.lp-stat small{display:block;color:#c9d3e6;font-size:12px}
.lp-stat b{display:block;font-size:26px;color:var(--lp-gold);margin-top:4px}.lp-stat.amaran b{color:#ffb4b8}
.lp-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:var(--lp-gap)}@media(min-width:400px){.lp-grid{grid-template-columns:repeat(3,1fr)}}
.lp-mod{background:var(--lp-white);border:0;border-radius:var(--lp-radius);padding:14px 8px;min-height:96px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:var(--lp-text);font-size:13px;font-weight:700;cursor:pointer;position:relative;text-align:center}
.lp-mod .lpi{color:var(--lp-navy);background:#F4BD3833;border-radius:12px;padding:8px;width:40px;height:40px}.lp-mod i{position:absolute;top:8px;right:8px;background:var(--lp-danger);color:#fff;border-radius:999px;font-size:11px;font-style:normal;padding:1px 6px}
.lp-cip{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700;background:var(--lp-bg);color:var(--lp-text);white-space:nowrap}
.lp-cip.ok{background:#168A421f;color:var(--lp-success)}.lp-cip.warn{background:#E7A40026;color:#8a6100}.lp-cip.bad{background:#C83C421f;color:var(--lp-danger)}.lp-cip.biru{background:#1767C41a;color:var(--lp-blue)}
.lp-chips{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px}.lp-chips button{min-height:36px;border:1px solid #cfd8e5;background:#fff;border-radius:999px;padding:6px 12px;font-size:13px;white-space:nowrap;cursor:pointer;color:var(--lp-text)}
.lp-chips button.on{background:var(--lp-navy);border-color:var(--lp-navy);color:var(--lp-gold);font-weight:700}
.lp-baris{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--lp-bg);min-height:44px}.lp-baris:last-child{border-bottom:0}
.lp-baris .isi{flex:1;min-width:0}.lp-baris b{display:block}.lp-baris small{color:#5b6b82;font-size:12px}.lp-baris[data-profil]{cursor:pointer}
.lp-av{width:40px;height:40px;border-radius:50%;background:var(--lp-navy);color:var(--lp-gold);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;flex:none}
.lp .btn{min-height:44px;border-radius:12px}.lp .btn.pri,.lp .btn.emas,.lp-dlg .btn.pri,.lp-dlg .btn.emas{background:var(--lp-gold);color:var(--lp-navy);font-weight:800}
.lp .btn.sek{background:var(--lp-blue);color:#fff;font-weight:700}.lp .btn.garis{background:#fff;border:1px solid var(--lp-blue);color:var(--lp-blue);font-weight:700}
.lp-balik{display:inline-flex;align-items:center;gap:6px;border:0;background:none;color:var(--lp-blue);font-weight:700;min-height:44px;cursor:pointer;padding:0}
.lp-kosong{text-align:center;color:#6b7a90;padding:24px 8px;display:flex;flex-direction:column;align-items:center;gap:8px}
.lp-skel{height:18px;border-radius:8px;margin:10px 0;background:linear-gradient(90deg,#e8edf3,#f5f7fa,#e8edf3);background-size:200% 100%;animation:lpskel 1.2s infinite}
@keyframes lpskel{from{background-position:200% 0}to{background-position:-200% 0}}
.lp-ralat{background:#C83C4214;color:var(--lp-danger);border-radius:12px;padding:10px 12px;margin-bottom:var(--lp-gap);display:flex;gap:8px;align-items:center;font-size:13px;font-weight:600}
.lp-info{background:#1767C414;color:var(--lp-blue);border-radius:12px;padding:10px 12px;margin-bottom:var(--lp-gap);font-size:13px}
.lp-kal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center}.lp-kal span{font-size:11px;color:#6b7a90;font-weight:700}
.lp-kal button{min-height:44px;border:0;border-radius:10px;background:var(--lp-bg);color:var(--lp-text);font-size:13px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1}
.lp-kal button small{font-size:10px;color:var(--lp-success);font-weight:800}.lp-kal button.on{background:var(--lp-navy);color:var(--lp-gold)}.lp-kal button.kini{outline:2px solid var(--lp-gold)}.lp-kal button:disabled{opacity:.35}
.lp-tab{display:flex;gap:4px;overflow-x:auto;border-bottom:1px solid var(--lp-bg);margin:8px 0}.lp-tab button{min-height:44px;border:0;background:none;padding:0 10px;font-size:13px;color:#5b6b82;white-space:nowrap;cursor:pointer;border-bottom:3px solid transparent}
.lp-tab button.on{color:var(--lp-navy);font-weight:800;border-bottom-color:var(--lp-gold)}
.lp-jadual{width:100%;border-collapse:collapse;font-size:12px}.lp-jadual th{background:var(--lp-navy);color:#fff;text-align:left;padding:6px}.lp-jadual td{border-bottom:1px solid var(--lp-bg);padding:6px}
.lp-dlg{position:fixed;inset:0;background:#07102699;z-index:90;display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow:auto}
.lp-dlg .lp-kad{width:100%;max-width:520px;margin:0}
.lp input,.lp select,.lp textarea{min-height:44px}`;
    document.head.appendChild(s);
  }
  const bar = (judul, ikon, kanan = '') => `<div class="lp-bar"><h2>${ik(ikon)}${judul}</h2>${kanan}</div>`;
  const bilNotis = () => (bolehMesej() ? balasanBaru() : 0) + (penuh() ? markahTunggu() + laporanBaru() : 0) + lesenAmaran().length;
  const butangNotis = () => `<button class="lp-ikbtn" id="lpNotis" aria-label="Pemberitahuan">${ik('bell')}${bilNotis() ? `<i>${bilNotis()}</i>` : ''}</button>`;
  const balik = () => halaman === 'Utama' ? '' : `<button class="lp-balik" data-lphal="Utama">${ik('arrow-left', 18)} Utama</button>`;
  const amaranTalian = () => navigator.onLine ? '' : `<div class="lp-ralat">${ik('wifi-off', 18)} Tiada sambungan internet — paparan mungkin bukan terkini.</div>`;

  function htmlUtama(){
    const ps = peserta(), [m1, m2] = masa(), sesi = slotHampir(masa());
    const ckHari = rekodCK.filter(r => r.tarikh === hariIni()), lA = lesenAmaran();
    const lencana = {Komunikasi: bolehMesej() ? balasanBaru() : 0, Prestasi: penuh() ? markahTunggu() : 0, Lesen: lA.length, Aduan: penuh() ? laporanBaru() : 0, OBB: penuh() ? batalL.filter(x => x.status === 'menunggu').length : 0};
    return `${mod === 'parol' ? '<div class="lp-kad" style="text-align:center;padding:12px"><img data-lplogo src="' + esc(logoP) + '" alt="Lion Parol — Apps Pengurusan Operasi" style="width:150px;height:150px;object-fit:contain"></div>' : ''}${bar('Lion Parol', 'shield-check', butangNotis())}
      <div class="lp-ring">
        <div class="lp-stat"><small>Peserta OBB/CSI</small><b>${ps.length}</b></div>
        <div class="lp-stat"><small>Hadir hari ini</small><b>${hadirSedia ? hadirHariIni() : '…'}</b></div>
        <div class="lp-stat"><small>Pemeriksaan ${m1} / ${m2}</small><b>${ckSedia ? new Set(ckHari.map(r => r.slot)).size : '…'}/2</b><small>seterusnya: sesi ${sesi + 1} (${masa()[sesi]})</small></div>
        <div class="lp-stat ${lA.length ? 'amaran' : ''}"><small>Amaran lesen (≤30 hari)</small><b>${lA.length}</b></div>
      </div>
      <div class="lp-grid">${MODUL.filter(([k]) => (k !== 'Slip' || bolehSlip()) && (!['Aduan', 'OBB'].includes(k) || bolehUrusLihat())).map(([k, i, l]) => `<button class="lp-mod" data-lphal="${k}">${ik(i, 24)}<span>${l}</span>${lencana[k] ? `<i>${lencana[k]}</i>` : ''}</button>`).join('')}</div>
      <div class="muted" style="margin-top:12px;font-size:12px">Tiada jumlah RM atau data peribadi pelanggan dipaparkan.</div>`;
  }
  function htmlSenarai(){
    const hari = hariIni();
    let ps = peserta().filter(p => !cari || `${p.idStaf} ${p.nama} ${p.obb}`.toLowerCase().includes(cari.toLowerCase()));
    if(tapis.program !== 'semua') ps = ps.filter(p => p.obb === tapis.program);
    if(tapis.status === 'hadir') ps = ps.filter(p => statusHari(p.id)?.jenis === 'masuk');
    if(tapis.status === 'belum') ps = ps.filter(p => !statusHari(p.id));
    if(tapis.status === 'lesen') ps = ps.filter(p => { const b = bakiLesen(p.obbTamat, hari); return b != null && b <= 30; });
    if(tapis.status === 'checkers') ps = ps.filter(p => (tetapan.checkers || []).includes(p.id));
    if(tapis.cawangan !== 'semua') ps = ps.filter(p => statusHari(p.id)?.cawangan === tapis.cawangan);
    const chips = (k, L) => `<div class="lp-chips">${L.map(([v, t]) => `<button class="${tapis[k] === v ? 'on' : ''}" data-tapis="${k}" data-v="${v}">${t}</button>`).join('')}</div>`;
    const stat = id => { const a = statusHari(id); return !a ? cip('bad', 'belum punch') : a.jenis === 'masuk' ? cip('ok', `masuk ${fMasa(a.masa).slice(-5)}`) : cip('', 'keluar'); };
    return `${balik()}${bar('Pekerja OBB/CSI', 'users', butangNotis())}
      <div class="lp-kad"><input id="pCari" placeholder="Cari ID / nama / program" value="${esc(cari)}">
        ${chips('status', [['semua', 'Semua'], ['hadir', 'Hadir'], ['belum', 'Belum punch'], ['lesen', 'Lesen ≤30 hari'], ['checkers', 'CHECKERS']])}
        ${chips('program', [['semua', 'Semua program'], ['PBSL', 'PBSL'], ['CSI', 'CSI']])}
        ${chips('cawangan', [['semua', 'Semua cawangan'], ...CAWANGAN.map(c => [c.id, c.nama])])}
        <div class="muted" style="font-size:12px">${ps.length} peserta · status & cawangan ikut punch hari ini</div></div>
      <div class="lp-kad">${!hadirSedia ? rangka(4) : ps.map(p => `<div class="lp-baris" data-profil="${esc(p.id)}"><div class="lp-av">${esc((p.nama || '?').split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase())}</div>
        <div class="isi"><b>${esc(p.nama)}</b><small>${esc(p.idStaf || '')} · ${esc(p.peranan || 'Pekerja')} · ${esc(p.obb || '')}${(tetapan.checkers || []).includes(p.id) ? ' · CHECKERS' : ''}${gredTerkini(p.id) ? ' · gred ' + gredTerkini(p.id) : ''}</small></div>${stat(p.id)}</div>`).join('') || kosong('users', 'Tiada peserta sepadan. Peserta = Program OBB PBSL / CSI di Apps Pentadbiran → Pekerja.')}</div>`;
  }
  function htmlLesenL(){
    const hari = hariIni(), L = peserta().map(p => ({p, b: bakiLesen(p.obbTamat, hari)})).sort((x, y) => (x.b ?? 1e9) - (y.b ?? 1e9));
    const st0 = b => b == null ? cip('', 'tarikh belum diisi') : b < 0 ? cip('bad', `tamat ${-b} hari lalu`) : b <= 30 ? cip('warn', `${b} hari lagi`) : cip('ok', `aktif · ${b} hari`);
    const tamat = L.filter(x => x.b != null && x.b < 0).length, hampir = L.filter(x => x.b != null && x.b >= 0 && x.b <= 30).length;
    return `${balik()}${bar('Lesen OBB', 'id-card', butangNotis())}
      ${tamat || hampir ? `<div class="lp-ralat">${ik('triangle-alert', 18)} Peringatan: ${tamat} tamat tempoh · ${hampir} tamat dalam 30 hari</div>` : ''}
      <div class="lp-kad">${L.map(({p, b}) => `<div class="lp-baris" data-profil="${esc(p.id)}"><div class="isi"><b>${esc(p.idStaf || '')} · ${esc(p.nama)}</b><small>Jenis: ${esc(p.obb || '-')} · Tarikh tamat: ${esc(p.obbTamat || '-')}</small></div>${st0(b)}</div>`).join('') || kosong('id-card', 'Tiada peserta.')}
      <div class="muted" style="font-size:12px;margin-top:8px">Tarikh tamat diisi di Apps Pentadbiran → Pekerja (Program OBB). Merah = tamat, jingga = ≤30 hari.</div></div>`;
  }
  // Kehadiran: kalendar bulan + senarai hari dipilih + penapis peserta
  async function muatBulanHadir(b){
    if(bulanHadir.b === b) return;   // sudah dimuat / sedang dimuat (elak gelung lukis semula)
    bulanHadir = {b, L: [], muat: true};
    try{ const s = await getDocs(query(K(PUSAT, 'kehadiran'), where('bulan', '==', b))); const ids = new Set(peserta().map(p => p.id));
      bulanHadir = {b, L: s.docs.map(d => d.data()).filter(r => ids.has(r.stafId)), muat: false}; }
    catch(e){ bulanHadir = {b, L: [], muat: false, ralat: e.code || e.message}; }
    rerender();
  }
  function htmlKalendar(){
    const t = tarikh(), b = t.slice(0, 7); muatBulanHadir(b);
    const [y, m] = b.split('-').map(Number), hari1 = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), bil = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const kira = {}; for(const r of bulanHadir.L) if(r.jenis === 'masuk' && (!tapisHadir || r.stafId === tapisHadir)) (kira[r.tarikh] ||= new Set()).add(r.stafId);
    const sel = [...Array((hari1 + 6) % 7)].map(() => '<i></i>').concat([...Array(bil)].map((_, i) => { const d = `${b}-${String(i + 1).padStart(2, '0')}`;
      return `<button data-lptarikh="${d}" class="${d === t ? 'on' : ''} ${d === hariIni() ? 'kini' : ''}" ${d > hariIni() ? 'disabled' : ''}>${i + 1}${kira[d] ? `<small>${kira[d].size}</small>` : ''}</button>`; }));
    return `<div class="lp-kad"><h3>${ik('calendar-days')} ${new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('ms-MY', {month: 'long', year: 'numeric'})}</h3>
      <div class="lp-kal">${['Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab', 'Ahd'].map(h => `<span>${h}</span>`).join('')}${sel.join('')}</div>
      <div class="muted" style="font-size:12px;margin-top:6px">${bulanHadir.muat ? 'Memuatkan…' : bulanHadir.ralat ? 'Gagal memuat: ' + esc(bulanHadir.ralat) : 'Angka hijau = bilangan peserta punch masuk. Tekan tarikh untuk butiran.'}</div></div>`;
  }
  function htmlHadirHari(){
    const rs = hadirP.filter(r => !tapisHadir || r.stafId === tapisHadir).sort((a, b) => ms(b.masa) - ms(a.masa));
    return `<div class="lp-kad"><h3>${ik('camera')} Punch In / Out · ${tarikh()}</h3>
      ${!hadirSedia ? rangka(3) : rs.map(r => `<div class="lp-baris"><div class="isi"><b>${r.jenis === 'masuk' ? 'MASUK' : 'KELUAR'} ${fMasa(r.masa).slice(-5)} · ${esc(r.idStaf || '')} ${esc(r.nama || '')}</b>
        <small>${esc(namaCaw(r.cawangan))}${r.luarKawasan ? ' · <b style="color:var(--lp-danger)">luar kawasan dibenarkan</b>' : r.gps ? ' · dalam kawasan' : ' · tiada GPS'}${tagPerantiP(r, petaP, 'var(--lp-danger)')}</small></div>
        ${r.jenis === 'masuk' ? cip('ok', 'masuk') : cip('', 'keluar')}<button class="lp-ikbtn" style="background:var(--lp-bg);color:var(--lp-navy)" data-selfie="${r.id}" aria-label="Lihat selfie">${ik('camera', 18)}</button></div>`).join('') || kosong('camera', 'Tiada rekod kehadiran peserta pada tarikh ini.')}</div>`;
  }
  let modHadir = 'Kalendar';
  function htmlKehadiranL(){
    return `${balik()}${bar('Kehadiran Selfie', 'camera', `<input id="pTarikh" type="date" value="${tarikh()}" max="${hariIni()}">`)}
      <div class="lp-kad" style="padding:10px 16px"><select id="lpTapisHadir"><option value="">Semua peserta</option>${peserta().map(p => `<option value="${esc(p.id)}" ${p.id === tapisHadir ? 'selected' : ''}>${esc(p.idStaf || '')} · ${esc(p.nama)}</option>`).join('')}</select>
        <div class="lp-tab">${['Kalendar', 'Jadual kerja'].map(x => `<button class="${x === modHadir ? 'on' : ''}" data-modhadir="${x}">${x}</button>`).join('')}</div></div>
      ${modHadir === 'Kalendar' ? htmlKalendar() + htmlHadirHari() : (langganJadual(), htmlJadual())}`;
  }
  // Laporan: penapis, pratonton, cetak A4 / PDF, log audit
  async function janaLaporan(){
    const dari = lap.dari || hariIni(), hingga = lap.hingga || dari;
    if(hingga < dari) return toast('Tarikh "hingga" mesti selepas "dari"');
    if((Date.parse(hingga) - Date.parse(dari)) / 864e5 > 31) return toast('Maksimum 31 hari setiap laporan');
    lap.muat = true; lap.L = null; rerender();
    const ids = new Set(peserta().map(p => p.id));
    try{
      if(lap.jenis === 'Kehadiran'){ const s = await getDocs(query(K(PUSAT, 'kehadiran'), where('tarikh', '>=', dari), where('tarikh', '<=', hingga)));
        lap.L = s.docs.map(d => d.data()).filter(r => ids.has(r.stafId) && (lap.cawangan === 'semua' || r.cawangan === lap.cawangan)).sort((a, b) => ms(a.masa) - ms(b.masa)); }
      else if(lap.jenis === 'CHECKERS'){ const s = await getDocs(query(collection(store, 'parol_checkers'), where('tarikh', '>=', dari), where('tarikh', '<=', hingga)));
        lap.L = s.docs.map(d => d.data()).filter(r => lap.cawangan === 'semua' || r.cawangan === lap.cawangan).sort((a, b) => ms(a.masa) - ms(b.masa)); }
      else if(lap.jenis === 'Prestasi'){ const s = await getDocs(query(collection(store, 'parol_markah'), where('bulan', '>=', dari.slice(0, 7)), where('bulan', '<=', hingga.slice(0, 7))));
        lap.L = s.docs.map(d => d.data()).sort((a, b) => String(a.idStaf).localeCompare(String(b.idStaf))); }
      else lap.L = peserta().map(p => ({...p, baki: bakiLesen(p.obbTamat, hariIni())}));
      log('Lion Parol: jana laporan', `${lap.jenis} · ${dari} hingga ${hingga} · ${lap.cawangan}`);
    }catch(e){ lap.L = []; lap.ralat = e.code || e.message; toast('⚠ Gagal jana laporan: ' + lap.ralat); }
    lap.muat = false; rerender();
  }
  function jadualLaporan(){
    const L = lap.L || [];
    if(lap.jenis === 'Kehadiran') return `<table class="lp-jadual"><tr><th>Tarikh</th><th>Masa</th><th>ID</th><th>Nama</th><th>Jenis</th><th>Cawangan</th></tr>${L.map(r => `<tr><td>${esc(r.tarikh)}</td><td>${fMasa(r.masa).slice(-5)}</td><td>${esc(r.idStaf || '')}</td><td>${esc(r.nama || '')}</td><td>${r.jenis === 'masuk' ? 'Masuk' : 'Keluar'}</td><td>${esc(namaCaw(r.cawangan))}</td></tr>`).join('')}</table>`;
    if(lap.jenis === 'CHECKERS') return `<table class="lp-jadual"><tr><th>Tarikh</th><th>Sesi</th><th>Cawangan</th><th>Hadir</th><th>Tidak hadir</th><th>Oleh</th></tr>${L.map(r => `<tr><td>${esc(r.tarikh)}</td><td>${r.slot + 1} (${esc(r.masaJadual || '')})</td><td>${esc(namaCaw(r.cawangan))}</td><td>${(r.hadir || []).length}/${r.jumlah || ''}</td><td>${(r.tidakHadir || []).map(id => esc(idStaf(id) || nama(id))).join(', ')}</td><td>${esc(r.idStaf || '')}${(r.pendua || []).length ? ' ⚠ pendua' : ''}</td></tr>`).join('')}</table>`;
    if(lap.jenis === 'Prestasi') return `<table class="lp-jadual"><tr><th>Bulan</th><th>ID</th><th>Nama</th><th>Markah</th><th>Gred</th><th>Status</th></tr>${L.map(r => `<tr><td>${esc(r.bulan)}</td><td>${esc(r.idStaf || '')}</td><td>${esc(r.nama || '')}</td><td>${r.markah}</td><td>${gred(r.markah).g}</td><td>${esc(r.status)}</td></tr>`).join('')}</table>`;
    return `<table class="lp-jadual"><tr><th>ID</th><th>Nama</th><th>Jenis</th><th>Tarikh tamat</th><th>Baki hari</th></tr>${L.map(r => `<tr><td>${esc(r.idStaf || '')}</td><td>${esc(r.nama)}</td><td>${esc(r.obb || '')}</td><td>${esc(r.obbTamat || '-')}</td><td>${r.baki ?? '-'}</td></tr>`).join('')}</table>`;
  }
  function cetakLaporan(){
    const w = window.open('', '_blank'); if(!w) return toast('Benarkan pop-up untuk cetak');
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Laporan ${esc(lap.jenis)} Lion Parol</title><style>@page{size:A4;margin:14mm}body{font-family:Arial,sans-serif;font-size:11px;color:#17243A}
      h1{font-size:16px;margin:0;color:#071B46}table{width:100%;border-collapse:collapse;margin-top:10px}th{background:#071B46;color:#fff;text-align:left;padding:5px}td{border-bottom:1px solid #ccd;padding:5px}
      .ttd{display:flex;gap:40px;margin-top:28px}.ttd div{flex:1;border-top:1px solid #17243A;padding-top:4px}</style></head><body>
      <h1>LION PAROL — Laporan ${esc(lap.jenis)} peserta OBB/CSI</h1><div>Mama Lion & Lion King · ${esc(lap.dari || hariIni())} hingga ${esc(lap.hingga || lap.dari || hariIni())} · Cawangan: ${esc(lap.cawangan === 'semua' ? 'Semua' : namaCaw(lap.cawangan))}<br>Dicetak ${new Date().toLocaleString('en-GB')} oleh ${esc(saya().nama)}</div>
      ${jadualLaporan()}<div class="ttd"><div>Disediakan oleh</div><div>Tandatangan pegawai</div></div><script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`);
    w.document.close(); log('Lion Parol: cetak laporan', `${lap.jenis} · ${(lap.L || []).length} baris`);
  }
  function htmlLaporan(){
    return `${balik()}${bar('Laporan A4 / PDF', 'printer', butangNotis())}
      <div class="lp-kad"><h3>${ik('list-checks')} Penapis</h3>
        <div class="lp-chips">${['Kehadiran', 'CHECKERS', 'Prestasi', 'Lesen'].map(j => `<button class="${lap.jenis === j ? 'on' : ''}" data-lapjenis="${j}">${j}</button>`).join('')}</div>
        <div class="grid2"><div><label>Dari</label><input id="lapDari" type="date" value="${lap.dari || hariIni()}" max="${hariIni()}"></div><div><label>Hingga</label><input id="lapHingga" type="date" value="${lap.hingga || lap.dari || hariIni()}" max="${hariIni()}"></div></div>
        <label>Cawangan</label><select id="lapCaw"><option value="semua">Semua cawangan</option>${CAWANGAN.map(c => `<option value="${c.id}" ${lap.cawangan === c.id ? 'selected' : ''}>${esc(c.nama)}</option>`).join('')}</select>
        <div class="grid2" style="margin-top:10px"><button class="btn sek" id="lapJana">Pratonton</button><button class="btn pri" id="lapCetak" ${lap.L?.length ? '' : 'disabled'}>${ik('printer', 18)} Cetak A4 / PDF</button></div>
        <div class="muted" style="font-size:12px;margin-top:6px">PDF: pilih "Simpan sebagai PDF" pada skrin cetak.</div></div>
      <div class="lp-kad"><h3>${ik('file-text')} Pratonton</h3>${lap.muat ? rangka(5) : lap.L == null ? kosong('file-text', 'Pilih penapis dan tekan Pratonton.') : lap.L.length ? `<div style="overflow-x:auto">${jadualLaporan()}</div>` : kosong('file-text', 'Tiada data untuk penapis ini.')}</div>
      <div class="lp-kad"><h3>${ik('printer')} Senarai CHECKERS harian</h3><button class="btn garis big" id="btnA4">Cetak A4 CHECKERS ${tarikh()} untuk tandatangan pegawai</button></div>
      ${htmlLog().replace('<div class="card">', '<div class="lp-kad">')}`;
  }
  // Notifikasi
  function bukaNotis(){
    const L = [];
    if(bolehMesej()) mesejL.filter(m => m.dari === 'peserta' && !statusL.some(x => x.mesejId === m.id && x.stafId === 'parol')).forEach(m => L.push(['messages-square', `Balasan ${m.idStaf || ''} ${m.oleh || ''}: ${m.teks.slice(0, 60)}`, 'Komunikasi']));
    if(penuh()) markahL.filter(m => m.status !== 'disahkan').forEach(m => L.push(['award', `Markah ${m.idStaf || ''} ${m.nama || ''} (${m.markah}) menunggu pengesahan`, 'Prestasi']));
    if(penuh()) laporanL.filter(x => x.status === 'baru').forEach(x => L.push([JENIS_LAP[x.jenis]?.[1] || 'triangle-alert', `${JENIS_LAP[x.jenis]?.[0] || x.jenis} baharu: ${x.idStaf || ''} ${x.nama || ''} — ${String(x.teks || '').slice(0, 50)}`, 'Aduan']));
    lesenAmaran().forEach(p => { const b = bakiLesen(p.obbTamat, hariIni()); L.push(['id-card', `Lesen ${p.idStaf || ''} ${p.nama}: ${b < 0 ? 'tamat ' + (-b) + ' hari lalu' : b + ' hari lagi'}`, 'Lesen']); });
    const w = document.createElement('div'); w.className = 'lp-dlg';
    w.innerHTML = `<div class="lp-kad lp"><div class="between"><h3 style="margin:0">${ik('bell')} Pemberitahuan</h3><button class="lp-balik" id="nTutup">Tutup</button></div>
      ${L.map(([i, t, h]) => `<div class="lp-baris" data-nh="${h}" style="cursor:pointer">${ik(i)}<div class="isi">${esc(t)}</div></div>`).join('') || kosong('bell', 'Tiada pemberitahuan.')}</div>`;
    document.body.appendChild(w);
    w.querySelector('#nTutup').onclick = () => w.remove(); w.onclick = e => { if(e.target === w) w.remove(); };
    w.querySelectorAll('[data-nh]').forEach(x => x.onclick = () => { w.remove(); halaman = x.dataset.nh; rerender(true); window.scrollTo(0, 0); });
  }
  function htmlKomunikasi(){
    let h = htmlMesejParol();
    return `${balik()}${bar('Komunikasi', 'messages-square', butangNotis())}<div class="lp-kad" style="padding:10px 16px"><input id="msCari" placeholder="Cari mesej / nama" value="${esc(cariMsj)}"></div>${h.replaceAll('<div class="card">', '<div class="lp-kad">')}`;
  }
  const bungkus = (judul, ikon, isi) => `${balik()}${bar(judul, ikon, butangNotis())}${isi.replaceAll('<div class="card">', '<div class="lp-kad">').replaceAll('<div class="card" ', '<div class="lp-kad" ')}`;
  function viewParol(nav){
    pasangCssLP();
    if(!bolehPantau()) return `<div class="lp"><div class="lp-ralat">${ik('triangle-alert', 18)} ID ini tiada kuasa Lion Parol. Hubungi Dato' / Datin.</div></div>`;
    if(nav) halaman = nav;
    if(halaman === 'Slip' && !bolehSlip()) halaman = 'Utama';
    if(['Aduan', 'OBB'].includes(halaman) && !bolehUrusLihat()) halaman = 'Utama';
    langganTarikh(); langganBulan(); if(halaman === 'Queue') langganQueue(); else stopQ();
    const isi = ({Utama: htmlUtama, Pekerja: htmlSenarai, Kehadiran: htmlKehadiranL, Lesen: htmlLesenL, Laporan: htmlLaporan, Komunikasi: htmlKomunikasi,
      CHECKERS: () => bungkus('CHECKERS', 'shield-check', `<div class="lp-kad" style="padding:10px 16px"><label>Tarikh rekod</label><input id="pTarikh" type="date" value="${tarikh()}" max="${hariIni()}"></div>` + htmlCheckers()),
      Prestasi: () => bungkus('Prestasi A/B/C/D', 'award', htmlMarkahParol()), Slip: () => bungkus('Slip Gaji', 'file-text', htmlSlip()), Aduan: () => bungkus('Aduan & Laporan Crew', 'triangle-alert', htmlLaporanParol()), OBB: () => bungkus('Kemasukan & Batal Lesen', 'user-plus', htmlObbUrus()), Queue: () => bungkus('Queue Cawangan', 'car-front', htmlQueue())})[halaman] || htmlUtama;
    return `<div class="lp">${amaranTalian()}${akaunPantau ? `<div class="lp-info">Dibuka dari Apps Pentadbiran — paparan pantau sahaja.</div>` : ''}${isi()}</div>`;
  }
  function pasangParol(){
    document.querySelectorAll('[data-lphal]').forEach(b => b.onclick = () => { halaman = b.dataset.lphal; rerender(true); window.scrollTo(0, 0); });
    const nb = document.getElementById('lpNotis'); if(nb) nb.onclick = bukaNotis;
    document.querySelectorAll('[data-tapis]').forEach(b => b.onclick = () => { tapis[b.dataset.tapis] = b.dataset.v; rerender(true); });
    document.querySelectorAll('[data-lptarikh]').forEach(b => b.onclick = () => { tarikhP = b.dataset.lptarikh; rerender(true); });
    document.querySelectorAll('[data-modhadir]').forEach(b => b.onclick = () => { modHadir = b.dataset.modhadir; rerender(true); });
    const th = document.getElementById('lpTapisHadir'); if(th) th.onchange = () => { tapisHadir = th.value; rerender(true); };
    const tg = document.getElementById('pTarikh'); if(tg) tg.onchange = () => { tarikhP = tg.value || null; rerender(true); };
    const fokus = (id, set) => { const c = document.getElementById(id); if(c) c.oninput = () => { set(c.value); const pos = c.selectionStart; rerender(true); const n = document.getElementById(id); if(n){ n.focus(); n.setSelectionRange(pos, pos); } }; };
    fokus('pCari', v => cari = v); fokus('msCari', v => cariMsj = v);
    document.querySelectorAll('[data-lapjenis]').forEach(b => b.onclick = () => { lap.jenis = b.dataset.lapjenis; lap.L = null; rerender(true); });
    const ld = document.getElementById('lapDari'); if(ld) ld.onchange = () => { lap.dari = ld.value; lap.L = null; };
    const lh = document.getElementById('lapHingga'); if(lh) lh.onchange = () => { lap.hingga = lh.value; lap.L = null; };
    const lc = document.getElementById('lapCaw'); if(lc) lc.onchange = () => { lap.cawangan = lc.value; lap.L = null; };
    const lj = document.getElementById('lapJana'); if(lj) lj.onclick = () => { lap.dari = document.getElementById('lapDari').value; lap.hingga = document.getElementById('lapHingga').value; janaLaporan(); };
    const lp = document.getElementById('lapCetak'); if(lp) lp.onclick = cetakLaporan;
    document.querySelectorAll('[data-selfie]').forEach(b => b.onclick = () => lihatFoto(['kakitangan', PUSAT, 'kehadiran_gambar'], b.dataset.selfie, 'Selfie kehadiran'));
    document.querySelectorAll('[data-ckfoto]').forEach(b => b.onclick = () => lihatFoto(['parol_checkers_foto'], b.dataset.ckfoto, 'Gambar CHECKERS'));
    const t1 = document.getElementById('btnTukarCK'); if(t1) t1.onclick = borangCheckers;
    const t2 = document.getElementById('btnMasa'); if(t2) t2.onclick = borangMasa;
    const a4 = document.getElementById('btnA4'); if(a4) a4.onclick = cetakA4;
    document.querySelectorAll('[data-profil]').forEach(b => b.onclick = () => profil(b.dataset.profil));
    pasangMarkahParol(); pasangMesej(); pasangSlip(); pasangLaporan(); pasangObbUrus();
  }

  // ---------- Lion Crew: tab CHECKERS (peserta yang dilantik sahaja) ----------
  let ckSlot = null, ckCaw = null, ckHadir = new Set(), ckFoto = '', ckFail = null, ckNota = '';
  function viewCheckers(){
    if(!sayaChecker()) return '<div class="card notice bad">Anda bukan CHECKERS aktif.</div>';
    langganTarikh(); langganLaporan();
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
        <button class="btn pri big" id="ckHantar" style="margin-top:10px" ${ckFoto ? '' : 'disabled'}>✅ HANTAR REKOD CHECKERS</button></div>
      <div class="card"><h3 style="margin-top:0">⚠️ Aduan kepada Lion Parol</h3><p class="muted" style="margin-top:0;font-size:13px">Aduan tentang peserta (disiplin, ponteng, pergaduhan, kerosakan). Dihantar kepada Pegawai Parol.</p>
        <button class="btn big" id="ckAduan">⚠️ + Buat aduan</button>
        ${laporanL.filter(x => x.jenis === 'aduan').slice(0, 10).map(x => htmlItemLaporan(x)).join('')}</div>`;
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
    const ad = document.getElementById('ckAduan'); if(ad) ad.onclick = () => borangLaporan('aduan', {kunciJenis: true, peranan: 'CHECKERS'});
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
    return `<div class="card"><div class="between"><h3 style="margin:0">📈 Markah prestasi · ${bulan()}</h3>${bolehMarkah() ? '<button class="btn emas" id="mkBaru" style="padding:8px 10px">+ Penilaian</button>' : ''}</div>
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

  // ================= 📝 Laporan · ⚠️ Aduan · 🩺 Kesihatan (11 Dis 2026) =================
  // Dibuat oleh 🤝 penghubung (tab Crew Apps Pekerja) & 🎖 pegawai; aduan juga oleh CHECKERS aktif (Lion Crew). Diurus oleh 🎖: Baru → Disemak → Selesai. Salinan dipapar di Apps Pentadbiran (Peti Lion Parol).
  const JENIS_LAP = {laporan: ['Laporan', 'clipboard-list', '📝'], aduan: ['Aduan', 'triangle-alert', '⚠️'], kesihatan: ['Laporan kesihatan', 'heart-pulse', '🩺']};
  const KATEGORI_LAP = {laporan: ['Harian', 'Insiden', 'Lain-lain'], aduan: ['Disiplin', 'Ponteng / lewat', 'Pergaduhan / salah laku', 'Kerosakan / kehilangan', 'Lain-lain'],
    kesihatan: ['Sakit / demam', 'Kecederaan', 'Rawatan klinik / hospital', 'Ubat / rawatan berterusan', 'Lain-lain']};
  const ST_LAP = {baru: ['warn', 'Baru'], disemak: ['biru', 'Disemak'], selesai: ['ok', 'Selesai']};
  const laporanBaru = () => laporanL.filter(x => x.status === 'baru').length;
  let tapisLap = {jenis: 'semua', status: 'aktif'};
  const dialog = html => { const w = document.createElement('div'); w.style.cssText = 'position:fixed;inset:0;background:#0008;z-index:90;display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow:auto';
    w.innerHTML = `<div class="card" style="width:100%;max-width:460px;margin:0">${html}</div>`; document.body.appendChild(w); return w; };
  const ralatTulis = e => toast('⚠ Gagal: ' + (e.code === 'permission-denied' ? 'akses ditolak (rules)' : e.message));
  function htmlItemLaporan(x, {urus = false} = {}){
    const j = JENIS_LAP[x.jenis] || ['?', 'triangle-alert', '•'], s0 = ST_LAP[x.status] || ['', x.status];
    return `<div class="item" style="display:block"><div class="between"><b>${j[2]} ${esc(j[0])} · ${esc(x.kategori || '')}</b><span class="tag ${s0[0] === 'biru' ? '' : s0[0]}">${esc(s0[1])}</span></div>
      <div><b>${esc(x.idStaf || '')} ${esc(x.nama || '')}</b> <small class="muted">· ${esc(x.tarikh || '')}</small></div>
      <div style="margin-top:4px">${esc(x.teks || '')}</div>${x.tindakanAwal ? `<div class="muted" style="font-size:12px">Tindakan awal: ${esc(x.tindakanAwal)}</div>` : ''}
      <div class="muted" style="font-size:12px;margin-top:4px">Oleh ${esc(x.idStafOleh || '')} ${esc(x.oleh || '')} (${esc(x.peranan || '')}) · ${fMasa(x.masa)}</div>
      ${x.tindakan || x.urusOleh ? `<div class="notice" style="margin-top:6px">🎖 ${esc(x.urusOleh || '')} · ${fMasa(x.masaUrus)}${x.tindakan ? ': ' + esc(x.tindakan) : ''}</div>` : ''}
      ${urus && penuh() && x.status !== 'selesai' ? `<div class="grid2" style="margin-top:6px">${x.status === 'baru' ? `<button class="btn sek" data-lapurus="${x.id}|disemak">👁 Tanda disemak</button>` : '<span></span>'}<button class="btn pri" data-lapurus="${x.id}|selesai">✅ Selesai</button></div>` : ''}</div>`;
  }
  function borangLaporan(jenis, {kunciJenis = false, peranan = ''} = {}){
    const ps = peserta(); if(!ps.length) return toast('Tiada peserta OBB aktif');
    const w = dialog(`<h3 style="margin-top:0">${JENIS_LAP[jenis][2]} ${JENIS_LAP[jenis][0]} peserta</h3>
      ${kunciJenis ? '' : `<label>Jenis</label><select id="lpJ">${Object.entries(JENIS_LAP).map(([k, v]) => `<option value="${k}" ${k === jenis ? 'selected' : ''}>${v[2]} ${v[0]}</option>`).join('')}</select>`}
      <label>Peserta</label><select id="lpP">${ps.map(p => `<option value="${esc(p.id)}">${esc(p.idStaf || '')} · ${esc(p.nama)}</option>`).join('')}</select>
      <div class="grid2"><div><label>Kategori</label><select id="lpK"></select></div><div><label>Tarikh</label><input id="lpT" type="date" value="${hariIni()}" max="${hariIni()}"></div></div>
      <label>Butiran (wajib)</label><textarea id="lpTeks" rows="3" maxlength="1000"></textarea>
      <div id="lpTA"><label>Tindakan awal yang diambil</label><input id="lpTindak" maxlength="300" placeholder="cth: dibawa ke Klinik Kesihatan, diberi rehat"></div>
      <div class="muted" style="font-size:12px;margin-top:6px">Dihantar kepada Pegawai Parol (🎖) untuk tindakan. Salinan dipapar di Apps Pentadbiran.</div>
      <div class="grid2" style="margin-top:10px"><button class="btn" id="lpBatal">Batal</button><button class="btn pri" id="lpOk">Hantar</button></div>`);
    const jn = () => kunciJenis ? jenis : w.querySelector('#lpJ').value;
    const isiKat = () => { w.querySelector('#lpK').innerHTML = KATEGORI_LAP[jn()].map(k => `<option>${esc(k)}</option>`).join(''); w.querySelector('#lpTA').style.display = jn() === 'kesihatan' ? '' : 'none'; };
    isiKat(); if(!kunciJenis) w.querySelector('#lpJ').onchange = isiKat;
    w.querySelector('#lpBatal').onclick = () => w.remove();
    w.querySelector('#lpOk').onclick = async () => {
      const j = jn(), p = st(w.querySelector('#lpP').value), teks = w.querySelector('#lpTeks').value.trim(), t = w.querySelector('#lpT').value || hariIni();
      if(!p) return toast('Pilih peserta'); if(teks.length < 5) return toast('Tulis butiran (sekurang-kurangnya 5 aksara)');
      const kat = w.querySelector('#lpK').value, tindak = j === 'kesihatan' ? w.querySelector('#lpTindak').value.trim().slice(0, 300) : '';
      w.remove();
      if(!await sahkanPin(`${JENIS_LAP[j][2]} Sahkan ${JENIS_LAP[j][0].toLowerCase()} — ${p.nama}`, {sebab: false})) return;
      const s0 = saya();
      try{ await setDoc(doc(collection(store, 'parol_laporan')), {jenis: j, kategori: kat, stafId: p.id, idStaf: p.idStaf || '', nama: p.nama, tarikh: t, bulan: t.slice(0, 7), teks: teks.slice(0, 1000), tindakanAwal: tindak,
          status: 'baru', oleh: s0.nama, olehId: s0.id, idStafOleh: s0.idStaf || '', peranan: peranan || (penuh() ? 'Pegawai Parol' : penghubung() ? 'Penghubung' : 'CHECKERS'), masa: serverTimestamp()});
        log(`${mod === 'crew' ? 'Lion Crew' : mod === 'parol' ? 'Lion Parol' : 'Penghubung Crew'}: ${JENIS_LAP[j][0].toLowerCase()}`, `${p.idStaf} ${p.nama} · ${kat} · ${teks.slice(0, 60)}`);
        toast(`✅ ${JENIS_LAP[j][0]} dihantar kepada Pegawai Parol`); }
      catch(e){ ralatTulis(e); }
    };
  }
  async function urusLaporan(id, status){
    const x = laporanL.find(y => y.id === id); if(!x || !penuh()) return;
    const t = prompt(status === 'selesai' ? `Tindakan / keputusan untuk ${JENIS_LAP[x.jenis]?.[0] || ''} ${x.nama} (wajib):` : 'Catatan semakan (pilihan):', x.tindakan || '');
    if(t === null) return; if(status === 'selesai' && t.trim().length < 5) return toast('Tulis tindakan / keputusan (sekurang-kurangnya 5 aksara)');
    if(!await sahkanPin(`🎖 ${status === 'selesai' ? 'Selesaikan' : 'Tanda disemak'} — ${x.nama}`, {sebab: false})) return;
    const s0 = saya();
    try{ await updateDoc(doc(store, 'parol_laporan', id), {status, tindakan: t.trim().slice(0, 500), urusOleh: s0.nama, urusOlehId: s0.id, masaUrus: serverTimestamp()});
      log('Lion Parol: urus ' + (JENIS_LAP[x.jenis]?.[0] || '').toLowerCase(), `${x.idStaf} ${x.nama} → ${status} · ${t.trim().slice(0, 60)}`); toast(status === 'selesai' ? '✅ Ditanda selesai' : '👁 Ditanda disemak'); }
    catch(e){ ralatTulis(e); }
  }
  function htmlLaporanParol(){
    let L = laporanL;
    if(tapisLap.jenis !== 'semua') L = L.filter(x => x.jenis === tapisLap.jenis);
    L = L.filter(x => tapisLap.status === 'semua' ? true : tapisLap.status === 'aktif' ? x.status !== 'selesai' : x.status === tapisLap.status);
    const chips = (k, A) => `<div class="lp-chips">${A.map(([v, t]) => `<button class="${tapisLap[k] === v ? 'on' : ''}" data-taplap="${k}" data-v="${v}">${t}</button>`).join('')}</div>`;
    return `<div class="card">${penuh() ? '<button class="btn emas" id="lapBaru" style="padding:8px 10px;float:right">+ Rekod</button>' : ''}<h3 style="margin-top:0">Peti aduan & laporan</h3>
        ${chips('jenis', [['semua', 'Semua'], ['aduan', '⚠️ Aduan'], ['laporan', '📝 Laporan'], ['kesihatan', '🩺 Kesihatan']])}
        ${chips('status', [['aktif', 'Belum selesai'], ['baru', 'Baru'], ['disemak', 'Disemak'], ['selesai', 'Selesai'], ['semua', 'Semua']])}
        <div class="muted" style="font-size:12px">Dihantar oleh 🤝 Penghubung Lion Crew, CHECKERS (aduan) & pegawai. ${penuh() ? 'Tanda disemak / selesai dengan PIN.' : 'Lihat sahaja.'} Laporan kesihatan ialah maklumat sulit — jangan dikongsi di luar.</div></div>
      <div class="card">${L.map(x => htmlItemLaporan(x, {urus: true})).join('') || '<p class="muted">Tiada rekod untuk penapis ini.</p>'}</div>`;
  }
  function pasangLaporan(){
    document.querySelectorAll('[data-taplap]').forEach(b => b.onclick = () => { tapisLap[b.dataset.taplap] = b.dataset.v; rerender(true); });
    document.querySelectorAll('[data-lapurus]').forEach(b => b.onclick = () => { const [id, st1] = b.dataset.lapurus.split('|'); urusLaporan(id, st1); });
    const n = document.getElementById('lapBaru'); if(n) n.onclick = () => borangLaporan('aduan', {peranan: 'Pegawai Parol'});
  }

  // ================= 📥 Kemasukan OBB & ⛔ Pembatalan lesen (🎖 → Apps Pentadbiran) =================
  const ST_MASUK = {baru: ['warn', 'Menunggu Pentadbiran'], didaftar: ['ok', 'ID didaftar'], ditolak: ['bad', 'Ditolak']};
  const ST_BATAL = {menunggu: ['warn', 'Menunggu pengesahan Pentadbiran'], disahkan: ['bad', 'Disahkan — akses ditutup'], ditolak: ['', 'Ditolak Pentadbiran']};
  function htmlObbUrus(){
    const urusan = x => x.urus ? `<div class="muted" style="font-size:12px">Pentadbiran: ${esc(x.urus.oleh || '')}${x.urus.catatan ? ' — ' + esc(x.urus.catatan) : ''}</div>` : '';
    return `<div class="card"><div class="between"><h3 style="margin:0">📥 Makluman kemasukan OBB</h3>${penuh() ? '<button class="btn emas" id="obbMasuk" style="padding:8px 10px">+ Kemasukan</button>' : ''}</div>
        <div class="muted" style="font-size:12px;margin-top:4px">Peserta baharu tiba → isi borang → Apps Pentadbiran menerima makluman & mendaftar ID / PIN. No. IC disimpan di Pentadbiran sahaja.</div>
        ${kemasukanL.map(x => `<div class="item" style="display:block"><div class="between"><b>${esc(x.nama)}</b><span class="tag ${ST_MASUK[x.status]?.[0] || ''}">${esc(ST_MASUK[x.status]?.[1] || x.status)}</span></div>
          <small class="muted">${esc(x.program)} · masuk ${esc(x.tarikhMasuk || '-')} · tamat ${esc(x.tarikhTamat || '-')} · ${esc(namaCaw(x.cawangan))}${x.noRujukan ? ' · ruj. ' + esc(x.noRujukan) : ''}</small>
          ${x.waris?.nama ? `<div style="font-size:13px">📞 Rujukan terdekat: ${esc(x.waris.nama)} (${esc(x.waris.hubungan || '')}) ${esc(x.waris.telefon || '')}</div>` : ''}
          <div class="muted" style="font-size:12px">Oleh ${esc(x.oleh || '')} · ${fMasa(x.masa)}</div>${urusan(x)}</div>`).join('') || '<p class="muted">Tiada makluman kemasukan.</p>'}</div>
      <div class="card"><div class="between"><h3 style="margin:0">⛔ Pembatalan lesen OBB</h3>${penuh() ? '<button class="btn" id="obbBatal" style="padding:8px 10px;background:#C83C42;color:#fff">+ Pembatalan</button>' : ''}</div>
        <div class="muted" style="font-size:12px;margin-top:4px">Akses Lion Crew peserta ditutup selepas Apps Pentadbiran mengesahkan.</div>
        ${batalL.map(x => `<div class="item" style="display:block"><div class="between"><b>${esc(x.idStaf || '')} ${esc(x.nama)}</b><span class="tag ${ST_BATAL[x.status]?.[0] || ''}">${esc(ST_BATAL[x.status]?.[1] || x.status)}</span></div>
          <small class="muted">${esc(x.program || '')} · batal ${esc(x.tarikh)}${x.rujukanSurat ? ' · surat ' + esc(x.rujukanSurat) : ''}</small><div>Sebab: ${esc(x.sebab)}</div>
          <div class="muted" style="font-size:12px">Oleh ${esc(x.oleh || '')} · ${fMasa(x.masa)}</div>${urusan(x)}</div>`).join('') || '<p class="muted">Tiada pembatalan.</p>'}</div>`;
  }
  function borangKemasukan(){
    const w = dialog(`<h3 style="margin-top:0">📥 Makluman kemasukan peserta OBB</h3>
      <label>Nama penuh (wajib)</label><input id="kmN" maxlength="100">
      <div class="grid2"><div><label>Program</label><select id="kmP"><option>PBSL</option><option>CSI</option></select></div><div><label>Cawangan</label><select id="kmC">${CAWANGAN.map(c => `<option value="${c.id}">${esc(c.nama)}</option>`).join('')}</select></div></div>
      <label>No. IC / pasport <span class="muted">(disimpan di Pentadbiran sahaja)</span></label><input id="kmIC" maxlength="20" inputmode="numeric" autocomplete="off">
      <label>No. rujukan OBB / penjara</label><input id="kmR" maxlength="80" placeholder="cth: no. surat / Penjara Bentong">
      <div class="grid2"><div><label>Tarikh masuk</label><input id="kmM" type="date" value="${hariIni()}"></div><div><label>Tarikh tamat program</label><input id="kmT" type="date"></div></div>
      <h4 style="margin:12px 0 0">📞 Maklumat rujukan terdekat</h4>
      <label>Nama</label><input id="kmWN" maxlength="80"><div class="grid2"><div><label>Hubungan</label><input id="kmWH" maxlength="40" placeholder="cth: ibu, isteri"></div><div><label>No. telefon</label><input id="kmWT" type="tel" maxlength="20"></div></div>
      <label>Catatan</label><input id="kmCat" maxlength="300">
      <div class="grid2" style="margin-top:10px"><button class="btn" id="kmBatal">Batal</button><button class="btn pri" id="kmOk">Hantar ke Pentadbiran</button></div>`);
    const v = id => w.querySelector(id).value.trim();
    w.querySelector('#kmBatal').onclick = () => w.remove();
    w.querySelector('#kmOk').onclick = async () => {
      const nama0 = v('#kmN'), ic = v('#kmIC').replace(/[^0-9A-Za-z-]/g, '').slice(0, 20), tamat = v('#kmT');
      if(nama0.length < 3) return toast('Isi nama penuh'); if(!tamat) return toast('Isi tarikh tamat program');
      if(!v('#kmWN') || !v('#kmWT')) return toast('Isi nama & no. telefon rujukan terdekat');
      const data = {nama: nama0.slice(0, 100), program: v('#kmP'), noRujukan: v('#kmR').slice(0, 80), tarikhMasuk: v('#kmM'), tarikhTamat: tamat, cawangan: v('#kmC'),
        waris: {nama: v('#kmWN').slice(0, 80), hubungan: v('#kmWH').slice(0, 40), telefon: v('#kmWT').slice(0, 20)}, catatan: v('#kmCat').slice(0, 300), adaIC: !!ic};
      w.remove();
      if(!await sahkanPin(`📥 Hantar makluman kemasukan ${data.nama}`, {sebab: false})) return;
      const s0 = saya(), ref = doc(collection(store, 'parol_kemasukan')), b = writeBatch(store);
      b.set(ref, {...data, status: 'baru', oleh: s0.nama, olehId: s0.id, idStaf: s0.idStaf || '', masa: serverTimestamp()});
      if(ic) b.set(doc(store, 'parol_kemasukan_sulit', ref.id), {noIC: ic});
      try{ await b.commit(); log('Lion Parol: makluman kemasukan OBB', `${data.nama} · ${data.program} · tamat ${tamat}`); toast('✅ Makluman dihantar ke Apps Pentadbiran'); }
      catch(e){ ralatTulis(e); }
    };
  }
  function borangBatal(){
    const ps = peserta(); if(!ps.length) return toast('Tiada peserta OBB aktif');
    const w = dialog(`<h3 style="margin-top:0">⛔ Pembatalan lesen OBB</h3>
      <label>Peserta</label><select id="btP">${ps.map(p => `<option value="${esc(p.id)}">${esc(p.idStaf || '')} · ${esc(p.nama)} (${esc(p.obb || '')})</option>`).join('')}</select>
      <div class="grid2"><div><label>Tarikh batal</label><input id="btT" type="date" value="${hariIni()}"></div><div><label>Rujukan surat</label><input id="btR" maxlength="80"></div></div>
      <label>Sebab (wajib)</label><textarea id="btS" rows="3" maxlength="500"></textarea>
      <div class="notice" style="margin-top:6px">Akses Lion Crew ditutup selepas Dato' / Datin mengesahkan di Apps Pentadbiran.</div>
      <div class="grid2" style="margin-top:10px"><button class="btn" id="btBatal">Batal</button><button class="btn pri" id="btOk">Hantar ke Pentadbiran</button></div>`);
    w.querySelector('#btBatal').onclick = () => w.remove();
    w.querySelector('#btOk').onclick = async () => {
      const p = st(w.querySelector('#btP').value), sebab = w.querySelector('#btS').value.trim(), t = w.querySelector('#btT').value, ruj = w.querySelector('#btR').value.trim().slice(0, 80);
      if(!p) return toast('Pilih peserta'); if(!sebabSah(sebab)) return toast('Tulis sebab (sekurang-kurangnya 5 aksara)'); if(!t) return toast('Isi tarikh');
      if(batalL.some(x => x.stafId === p.id && x.status === 'menunggu')) return toast('Pembatalan untuk peserta ini sedang menunggu Pentadbiran');
      w.remove();
      if(!await sahkanPin(`⛔ Sahkan pembatalan lesen ${p.nama}`, {sebab: false})) return;
      const s0 = saya();
      try{ await setDoc(doc(collection(store, 'parol_batal')), {stafId: p.id, idStaf: p.idStaf || '', nama: p.nama, program: p.obb || '', tarikh: t, sebab: sebab.slice(0, 500), rujukanSurat: ruj, status: 'menunggu',
          oleh: s0.nama, olehId: s0.id, idStafOleh: s0.idStaf || '', masa: serverTimestamp()});
        log('Lion Parol: pembatalan lesen OBB', `${p.idStaf} ${p.nama} · ${t} · ${sebab.slice(0, 60)}`); toast('✅ Pembatalan dihantar — menunggu pengesahan Pentadbiran'); }
      catch(e){ ralatTulis(e); }
    };
  }
  function pasangObbUrus(){
    const a = document.getElementById('obbMasuk'); if(a) a.onclick = borangKemasukan;
    const b = document.getElementById('obbBatal'); if(b) b.onclick = borangBatal;
  }

  // ================= 🤝 Tab Crew (Apps Pekerja) — Penghubung Lion Crew =================
  let segCrew = 'Markah', pilihCrew = '';
  const SEG_CREW = [['Markah', '📈'], ['Laporan', '📝'], ['Aduan', '⚠️'], ['Kesihatan', '🩺'], ['Paparan', '👁']];
  function viewCrew(){
    if(!penghubung()) return '<div class="card notice bad">ID ini tiada kuasa 🤝 Penghubung Lion Crew. Hubungi Dato\' / Datin.</div>';
    langganBulan();
    const s0 = saya(), jn = {Laporan: 'laporan', Aduan: 'aduan', Kesihatan: 'kesihatan'}[segCrew];
    const atas = `<div class="card"><h3 style="margin-top:0">🤝 Penghubung Lion Crew</h3><div class="seg" style="grid-template-columns:repeat(5,1fr)">${SEG_CREW.map(([k, i]) => `<button class="${k === segCrew ? 'on' : ''}" data-segcrew="${k}"><b>${i}</b>${k}</button>`).join('')}</div>
      <div class="muted" style="font-size:12px;margin-top:6px">Semua dihantar kepada Pegawai Parol (🎖) untuk pengesahan / tindakan. Salinan dipapar di Apps Pentadbiran.</div></div>`;
    if(segCrew === 'Markah'){
      const L = markahL.filter(m => m.olehId === s0.id);
      return atas + `<div class="card"><div class="between"><h3 style="margin:0">📈 Penilaian saya · ${bulan()}</h3><button class="btn emas" id="mkBaru" style="padding:8px 10px">+ Penilaian</button></div>
        <div class="muted" style="font-size:12px;margin-top:6px">Markah berstatus "menunggu" sehingga disahkan oleh Pegawai Parol.</div></div>
        <div class="card">${L.map(m => { const g = gred(m.markah); return `<div class="item"><div><b>${esc(m.idStaf || '')} · ${esc(m.nama || '')}</b><small>${esc(m.bulan)} · ${esc(m.sebab || '')}</small>${m.penjelasan ? `<small>💬 Penjelasan peserta: ${esc(m.penjelasan)}</small>` : ''}</div><span class="tag ${g.kelas}">${g.g} · ${m.markah}</span>${m.status === 'disahkan' ? '<span class="tag ok">✅ disahkan</span>' : '<span class="tag warn">menunggu</span>'}</div>`; }).join('') || '<p class="muted">Belum ada penilaian bulan ini.</p>'}</div>`;
    }
    if(jn){
      const L = laporanL.filter(x => x.jenis === jn && x.olehId === s0.id);
      return atas + `<div class="card"><button class="btn pri big" data-crewbaru="${jn}">${JENIS_LAP[jn][2]} + ${JENIS_LAP[jn][0]} baharu</button>
        ${jn === 'kesihatan' ? '<div class="muted" style="font-size:12px;margin-top:6px">Maklumat kesihatan adalah sulit — hanya Pegawai Parol & Dato\' / Datin melihat semua laporan.</div>' : ''}</div>
        <div class="card"><h3 style="margin-top:0">Hantaran saya</h3>${L.map(x => htmlItemLaporan(x)).join('') || '<p class="muted">Tiada hantaran.</p>'}</div>`;
    }
    // 👁 Paparan Crew: apa yang diterima peserta dari Lion Parol & Akaun (lihat sahaja)
    const ps = peserta(); if(!pilihCrew && ps.length) pilihCrew = ps[0].id;
    const p = st(pilihCrew);
    const M = p ? mesejL.filter(m => (m.dari === 'parol' && (m.kepada === 'semua' || m.kepada === p.id)) || (m.dari === 'peserta' && m.olehId === p.id)).slice().reverse() : [];
    const MK = p ? markahL.filter(m => m.stafId === p.id) : [];
    return atas + `<div class="card"><label>Peserta</label><select id="crewPilih">${ps.map(x => `<option value="${esc(x.id)}" ${x.id === pilihCrew ? 'selected' : ''}>${esc(x.idStaf || '')} · ${esc(x.nama)}</option>`).join('')}</select>
        ${p ? `<div style="margin-top:8px">${esc(p.obb || '')} ${htmlLesen(p)}${(tetapan.checkers || []).includes(p.id) ? ' <span class="tag ok">CHECKERS</span>' : ''}</div>` : '<p class="muted">Tiada peserta OBB aktif.</p>'}</div>
      ${p ? `<div class="card"><h3 style="margin-top:0">💬 Mesej & arahan Lion Parol (${bulan()})</h3>${M.map(m => { if(m.dari === 'peserta') return `<div class="item"><div><b>↩ ${esc(p.nama)}</b><small>${fMasa(m.masa)}</small><div>${esc(m.teks)}</div></div></div>`;
          const sx = statusDari(m.id, p.id); return `<div class="item"><div><b>${m.jenis === 'arahan' ? '📌 ARAHAN' : '💬 Mesej'} · ${esc(m.oleh || '')}</b><small>${fMasa(m.masa)}</small><div>${esc(m.teks)}</div></div>${m.perluAck ? (sx?.ack ? '<span class="tag ok">disahkan</span>' : '<span class="tag warn">belum sahkan</span>') : sx?.baca ? '<span class="tag">dibaca</span>' : '<span class="tag warn">belum baca</span>'}</div>`; }).join('') || '<p class="muted">Tiada mesej bulan ini.</p>'}</div>
      <div class="card"><h3 style="margin-top:0">📈 Markah peserta</h3>${MK.map(m => { const g = gred(m.markah); return `<div class="item"><div><b>${esc(m.bulan)} · ${m.markah}</b><small>${esc(m.sebab || '')}</small></div><span class="tag ${g.kelas}">${g.g}</span><span class="tag ${m.status === 'disahkan' ? 'ok' : 'warn'}">${esc(m.status)}</span></div>`; }).join('') || '<p class="muted">Belum ada penilaian.</p>'}</div>
      <div class="card muted" style="font-size:13px">📢 Memo, info & SOP dari Apps Pentadbiran dipapar sama kepada semua pekerja — lihat tab 📢 Info. Slip gaji peserta tidak dipaparkan di sini.</div>` : ''}`;
  }
  function pasangCrew(){
    document.querySelectorAll('[data-segcrew]').forEach(b => b.onclick = () => { segCrew = b.dataset.segcrew; rerender(true); });
    document.querySelectorAll('[data-crewbaru]').forEach(b => b.onclick = () => borangLaporan(b.dataset.crewbaru, {kunciJenis: true, peranan: 'Penghubung'}));
    const pc = document.getElementById('crewPilih'); if(pc) pc.onchange = () => { pilihCrew = pc.value; rerender(true); };
    const mb = document.getElementById('mkBaru'); if(mb) mb.onclick = borangMarkah;
  }

  // ---------- 👤 Profil peserta (bertab: Profil / Kehadiran / Prestasi / Lesen / Slip Gaji / Komunikasi; ikut ACL) ----------
  async function profil(id){
    const p = st(id); if(!p) return;
    pasangCssLP();
    const TAB = ['Profil', 'Kehadiran', 'Prestasi', 'Lesen', ...(bolehUrusLihat() ? ['Kesihatan & Aduan'] : []), ...(bolehSlip() ? ['Slip Gaji'] : []), 'Komunikasi'];
    let tabP = 'Profil', data = null, sahG = {};
    const w = document.createElement('div'); w.className = 'lp-dlg';
    document.body.appendChild(w);
    const tutup = () => w.remove();
    w.onclick = e => { if(e.target === w) tutup(); };
    const isiTab = () => {
      if(!data) return rangka(4);
      if(data.ralat) return `<div class="lp-ralat">${ik('triangle-alert', 18)} Gagal memuatkan: ${esc(data.ralat)}</div>`;
      const a = statusHari(id), b = bakiLesen(p.obbTamat, hariIni());
      if(tabP === 'Profil') return `<div class="lp-baris"><div class="isi"><small>ID</small><b>${esc(p.idStaf || '-')}</b></div><div class="isi"><small>Peranan</small><b>${esc(p.peranan || 'Pekerja')}</b></div></div>
        <div class="lp-baris"><div class="isi"><small>Program</small><b>${esc(p.obb || '-')}</b></div><div class="isi"><small>Status hari ini</small><b>${!a ? 'Belum punch' : a.jenis === 'masuk' ? 'Masuk ' + fMasa(a.masa).slice(-5) : 'Keluar'}</b></div></div>
        <div class="lp-baris"><div class="isi"><small>CHECKERS</small><b>${(tetapan.checkers || []).includes(id) ? 'Aktif' : 'Tidak'}</b></div><div class="isi"><small>Gred terkini</small><b>${gredTerkini(id) || '-'}</b></div></div>
        <div class="lp-baris"><div class="isi"><small>Hari hadir bulan ini</small><b>${data.hari.length}</b></div><div class="isi"><small>Lesen</small><b>${b == null ? '-' : b < 0 ? 'Tamat' : b + ' hari'}</b></div></div>`;
      if(tabP === 'Kehadiran') return data.hadir.length ? data.hadir.map(r => `<div class="lp-baris"><div class="isi"><b>${esc(r.tarikh)} · ${r.jenis === 'masuk' ? 'MASUK' : 'KELUAR'} ${fMasa(r.masa).slice(-5)}</b><small>${esc(namaCaw(r.cawangan))}${r.luarKawasan ? ' · luar kawasan' : ''}</small></div><button class="lp-ikbtn" style="background:var(--lp-bg);color:var(--lp-navy)" data-pselfie="${r.id}" aria-label="Selfie">${ik('camera', 18)}</button></div>`).join('') : kosong('camera', 'Tiada rekod bulan ini.');
      if(tabP === 'Prestasi') return data.markah.length ? data.markah.map(x => { const g = gred(x.markah); return `<div class="lp-baris"><div class="isi"><b>${esc(x.bulan)} · ${x.markah}</b><small>${esc(x.sebab || '')}${x.penjelasan ? ' · Penjelasan: ' + esc(x.penjelasan) : ''}</small></div>${cip(g.kelas, g.g)}${cip(x.status === 'disahkan' ? 'ok' : 'warn', x.status)}</div>`; }).join('') : kosong('award', 'Belum ada penilaian.');
      if(tabP === 'Lesen') return `<div class="lp-baris"><div class="isi"><small>Jenis</small><b>${esc(p.obb || '-')}</b></div><div class="isi"><small>Tarikh tamat</small><b>${esc(p.obbTamat || '-')}</b></div></div><div style="margin-top:8px">${htmlLesen(p)}</div>`;
      if(tabP === 'Kesihatan & Aduan'){
        const w0 = data.waris, LL = laporanL.filter(x => x.stafId === id);
        return `<div class="lp-baris"><div class="isi"><small>📞 Rujukan terdekat</small><b>${w0?.nama ? esc(w0.nama) + (w0.hubungan ? ' (' + esc(w0.hubungan) + ')' : '') : 'Tiada (peserta didaftar sebelum borang kemasukan)'}</b>${w0?.telefon ? `<a href="tel:${esc(w0.telefon)}">${esc(w0.telefon)}</a>` : ''}</div></div>`
          + (LL.length ? LL.map(x => htmlItemLaporan(x)).join('') : kosong('heart-pulse', 'Tiada laporan kesihatan / aduan.'));
      }
      if(tabP === 'Slip Gaji') return data.slip.length ? data.slip.map(x => { const z = sahG[x.id]; return `<div class="lp-baris"><div class="isi"><b>${esc(fBulanGaji ? fBulanGaji(x.bulan) : x.bulan)}</b><small>${esc(x.status)} · ${z ? (z.status === 'terima' ? '✅ diterima peserta' : '✍ dibantah: ' + esc(z.sebab || '')) : '⏳ belum disahkan peserta'}</small></div><button class="btn garis" data-pslip="${esc(x.id)}">${ik('printer', 18)} Slip</button><button class="btn pri" data-ppakej="${esc(x.id)}">📦 Pakej bukti</button></div>`; }).join('')
        + '<p class="muted" style="font-size:12px">📦 Pakej bukti = satu cetakan A4 untuk Pejabat Parol: kehadiran harian, slip gaji & pengesahan peserta, belanja dapur & pengesahan, prestasi, aduan/laporan dan arahan.</p>' : kosong('file-text', 'Tiada slip yang telah diluluskan.');
      const M = mesejL.filter(m => (m.dari === 'parol' && (m.kepada === id || m.kepada === 'semua')) || (m.dari === 'peserta' && m.olehId === id));
      return (M.length ? M.map(m => `<div class="lp-baris"><div class="isi"><b>${m.dari === 'peserta' ? '↩ ' + esc(p.nama) : (m.jenis === 'arahan' ? 'ARAHAN' : 'Mesej') + ' · ' + esc(m.oleh || '')}</b><small>${fMasa(m.masa)}</small><div>${esc(m.teks)}</div></div>${m.dari === 'parol' ? (statusDari(m.id, id)?.ack ? cip('ok', 'disahkan') : statusDari(m.id, id)?.baca ? cip('biru', 'dibaca') : cip('warn', 'belum baca')) : ''}</div>`).join('') : kosong('messages-square', 'Tiada mesej bulan ini.'))
        + (bolehMesej() ? `<textarea id="pmT" rows="2" placeholder="Mesej kepada ${esc(p.nama)}"></textarea><div class="grid2" style="margin-top:6px"><button class="btn sek" data-pmj="mesej">Hantar mesej</button><button class="btn pri" data-pmj="arahan">Hantar arahan</button></div>` : '');
    };
    const lukis = () => {
      w.innerHTML = `<div class="lp-kad lp"><div class="lp-baris" style="border:0"><div class="lp-av">${esc((p.nama || '?').split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase())}</div><div class="isi"><b>${esc(p.nama)}</b><small>${esc(p.idStaf || '')} · ${esc(p.obb || '')}</small></div><button class="lp-balik" id="prTutup">Tutup</button></div>
        <div class="lp-tab">${TAB.map(t => `<button class="${t === tabP ? 'on' : ''}" data-ptab="${t}">${t}</button>`).join('')}</div><div>${isiTab()}</div></div>`;
      w.querySelector('#prTutup').onclick = tutup;
      w.querySelectorAll('[data-ptab]').forEach(b => b.onclick = () => { tabP = b.dataset.ptab; lukis(); });
      w.querySelectorAll('[data-pselfie]').forEach(b => b.onclick = () => lihatFoto(['kakitangan', PUSAT, 'kehadiran_gambar'], b.dataset.pselfie, 'Selfie kehadiran'));
      w.querySelectorAll('[data-pslip]').forEach(b => b.onclick = () => { const s1 = data.slip.find(x => x.id === b.dataset.pslip); if(s1){ slipBulan = s1.bulan; cetakSlip([s1]); } });
      w.querySelectorAll('[data-ppakej]').forEach(b => b.onclick = () => { const s1 = data.slip.find(x => x.id === b.dataset.ppakej); if(s1) cetakPakejBukti(p, s1, data); });
      w.querySelectorAll('[data-pmj]').forEach(b => b.onclick = async () => { if(await hantarMesej('parol', id, w.querySelector('#pmT').value, b.dataset.pmj)) lukis(); });
    };
    lukis();
    try{
      const b = hariIni().slice(0, 7);
      const [h, mk, sl, km] = await Promise.all([getDocs(query(K(PUSAT, 'kehadiran'), where('stafId', '==', id), where('bulan', '==', b))), getDocs(query(collection(store, 'parol_markah'), where('stafId', '==', id))),
        bolehSlip() ? getDocs(query(collection(store, 'akaun', 'mama-lion', 'gaji'), where('stafId', '==', id), where('status', 'in', ['lulus', 'dibayar']))).catch(() => ({docs: []})) : Promise.resolve({docs: []}),
        bolehUrusLihat() ? getDocs(query(collection(store, 'parol_kemasukan'), where('stafId', '==', id))).catch(() => ({docs: []})) : Promise.resolve({docs: []}),
        bolehSlip() ? getDocs(query(collection(store, 'gaji_sah'), where('stafId', '==', id))).catch(() => ({docs: []})) : Promise.resolve({docs: []})]).then(([a1, a2, a3, a4, a5]) => { sahG = Object.fromEntries(a5.docs.map(d => [d.id, d.data()])); return [a1, a2, a3, a4]; });
      const hadir = h.docs.map(d => ({id: d.id, ...d.data()})).sort((x, y) => ms(y.masa) - ms(x.masa));
      data = {waris: km.docs.map(d => d.data()).find(x => x.waris)?.waris || null, hadir, hari: [...new Set(hadir.map(r => r.tarikh))], markah: mk.docs.map(d => d.data()).sort((x, y) => String(y.bulan).localeCompare(String(x.bulan))),
        slip: sl.docs.map(d => ({id: d.id, ...d.data()})).sort((x, y) => String(y.bulan).localeCompare(String(x.bulan)))};
      if(bolehSlip()) log('Lion Parol: buka profil peserta', `${p.idStaf} ${p.nama}`);
    }catch(e){ data = {ralat: e.code || e.message}; }
    if(document.body.contains(w)) lukis();
  }

  // ---------- 💬 Mesej & arahan (status baca / pengesahan) ----------
  const statusDari = (mid, sid) => statusL.find(x => x.mesejId === mid && x.stafId === sid);
  const penerima = m => m.kepada === 'semua' ? peserta().map(p => p.id) : [m.kepada];
  const balasanBaru = () => mesejL.filter(m => m.dari === 'peserta' && !statusL.some(x => x.mesejId === m.id && x.stafId === 'parol')).length;
  function htmlMesejParol(){
    const q = (cariMsj || '').toLowerCase().trim();
    const L = mesejL.slice().reverse().filter(m => !q || `${m.teks} ${m.oleh} ${m.idStaf} ${m.kepada === 'semua' ? 'semua' : nama(m.kepada) + ' ' + idStaf(m.kepada)}`.toLowerCase().includes(q));
    return `${bolehMesej() ? `<div class="card"><h3 style="margin-top:0">✉ Hantar kepada peserta</h3>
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
    if(mod !== 'crew' && halaman === 'Komunikasi' && bolehMesej()) mesejL.filter(m => m.dari === 'peserta' && !statusL.some(x => x.mesejId === m.id && x.stafId === 'parol')).forEach(m => tandaStatus(m, 'parol'));
  }

  // ---------- 🚗 Queue dua cawangan (tanpa RM / nama / telefon / keahlian) ----------
  function langganQueue(){
    const t = hariOperasi();
    if(unsubQ.t === t && unsubQ.length) return;
    stopQ(); unsubQ.t = t;
    for(const c of CAWANGAN) unsubQ.push(onSnapshot(query(LS(c.id, 'order'), where('tarikh', '==', t)), s => { queueC[c.id] = ringkasQueue(s.docs.map(d => d.data())); if(halaman === 'Queue') rerender(); }, () => {}));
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
    unsubR = onSnapshot(query(K(PUSAT, 'roster'), where('tarikh', '>=', t), where('tarikh', '<=', tambahHari(t, 6))), s => { rosterP = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); if(halaman === 'Kehadiran') rerender(); }, () => {});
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
      <p class="muted" style="font-size:12px">Slip rasmi yang telah diluluskan di Apps Pentadbiran. Lihat / cetak sahaja — tiada pengiraan atau pindaan di sini.</p>
      <button class="btn" id="slMuat">🔄 Muatkan slip ${b}</button></div>
      ${slipL.length ? `<div class="card">${slipL.map(x => `<div class="item" data-slip1="${esc(x.id)}" style="cursor:pointer"><div><b>${esc(x.idStaf || '')} · ${esc(x.nama || '')}</b><small>${esc(fBulanGaji ? fBulanGaji(x.bulan) : x.bulan)} · ${esc(x.status)}</small></div><span class="tag">lihat</span></div>`).join('')}
        <button class="btn pri big" id="slCetak" style="margin-top:8px">🖨 Cetak semua (${slipL.length})</button></div>` : slipBulan ? '<div class="card muted">Tiada slip diluluskan untuk peserta pada bulan ini.</div>' : ''}`;
  }
  // 📦 Pakej bukti bulanan untuk Pejabat Parol (13 Dis 2026) — satu dokumen A4 per peserta per bulan
  async function cetakPakejBukti(p, slip, data){
    const w = window.open('', '_blank'); if(!w) return toast('Benarkan pop-up untuk cetak');
    w.document.write('<p style="font-family:system-ui;padding:20px">Menyediakan pakej bukti…</p>');
    const b = slip.bulan, id = p.id;
    const tunggu = async f => { try{ return await f(); }catch(_){ return null; } };
    const [sahSn, dpSn, hdSn] = await Promise.all([
      tunggu(() => getDoc(doc(store, 'gaji_sah', slip.id))),
      tunggu(() => getDocs(query(collection(store, 'dapur'), where('bulan', '==', b)))),
      slip.harian?.length ? null : tunggu(() => getDocs(query(K(PUSAT, 'kehadiran'), where('stafId', '==', id), where('bulan', '==', b))))]);
    const sahS = sahSn?.exists() ? sahSn.data() : null;
    const dapur = (dpSn?.docs || []).map(d => ({id: d.id, ...d.data()})).filter(d => (d.peserta || []).includes(id)).sort((x, y) => String(x.tarikh).localeCompare(String(y.tarikh)));
    const sahD = {}; await Promise.all(dapur.map(async d => { const z = await tunggu(() => getDoc(doc(store, 'dapur_sah', idDapurSah(d.id, id)))); if(z?.exists()) sahD[d.id] = z.data(); }));
    const mk = (data?.markah || []).filter(x => x.bulan === b), lp = laporanL.filter(x => x.stafId === id && String(x.bulan || x.tarikh || '').slice(0, 7) === b);
    const arahan = mesejL.filter(m => m.dari === 'parol' && m.jenis === 'arahan' && (m.kepada === id || m.kepada === 'semua') && String(m.bulan || '') === b);
    const tMasa = t => t?.seconds ? new Date(t.seconds * 1000).toLocaleString('en-GB', {day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'}) : '';
    const RMx = n => 'RM' + (Number(n) || 0).toFixed(2);
    const jadual = (kepala, baris) => `<table><tr>${kepala.map(h => `<th>${h}</th>`).join('')}</tr>${baris.length ? baris.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${kepala.length}" class="m">Tiada rekod.</td></tr>`}</table>`;
    let hadirHtml = '';
    if(!slip.harian?.length){
      const H = (hdSn?.docs || []).map(d => d.data()).sort((x, y) => ms(x.masa) - ms(y.masa));
      hadirHtml = `<h2>1. Kehadiran (rekod punch)</h2>${jadual(['Tarikh', 'Jenis', 'Masa', 'Lokasi', 'Telefon'], H.map(r => [esc(r.tarikh), r.jenis === 'masuk' ? 'MASUK' : 'KELUAR', fMasa(r.masa).slice(-5), r.luarKawasan ? 'luar kawasan' : r.gps ? 'dalam kawasan' : 'tiada GPS', esc(r.perantiId || '-')]))}`;
    } else hadirHtml = '<h2>1. Kehadiran harian</h2><p class="m">Lihat lampiran kehadiran harian dalam slip gaji (Bahagian 2) — dijana dari rekod punch masa server, swafoto & pindaan jam yang direkod bersebab.</p>';
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Pakej bukti ${esc(p.idStaf || '')} ${esc(b)}</title><style>
      body{font-family:system-ui,sans-serif;color:#0f172a;max-width:800px;margin:0 auto;padding:16px;font-size:13px}h1{font-size:18px;margin:0}h2{font-size:15px;border-bottom:2px solid #1F3A68;padding-bottom:3px;margin-top:20px}
      table{width:100%;border-collapse:collapse;margin:6px 0}th,td{border:1px solid #cbd5e1;padding:4px 6px;text-align:left;vertical-align:top}th{background:#f1f5f9}.m{color:#64748b}.kp{background:#1F3A68;color:#fff;padding:12px 14px;border-bottom:3px solid #C9A646}
      .ttd{display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-top:40px}.ttd div{border-top:1px solid #0f172a;padding-top:4px}@media print{h2{break-after:avoid}.slip-gaji{break-inside:avoid}}</style></head><body>
      <div class="kp"><h1>PAKEJ BUKTI BULANAN — PESERTA OBB</h1><div style="color:#E5C97A">Petunjuk Pictures Sdn. Bhd. · Mama Lion / Lion King · ${esc(fBulanGaji ? fBulanGaji(b) : b)}</div></div>
      <table style="margin-top:10px"><tr><th>Nama</th><td>${esc(p.nama || '')}</td><th>ID</th><td>${esc(p.idStaf || '')}</td></tr><tr><th>Program</th><td>${esc(p.obb || '-')}</td><th>Tarikh tamat lesen</th><td>${esc(p.obbTamat || '-')}</td></tr></table>
      ${hadirHtml}
      <h2>2. Slip gaji (diluluskan) & pengesahan peserta</h2>${htmlSlipGaji(slip)}
      <p><b>Pengesahan peserta:</b> ${sahS ? (sahS.status === 'terima' ? `✅ DITERIMA oleh peserta dengan PIN pada ${esc(tMasa(sahS.masa))}${sahS.perantiId ? ' (telefon ' + esc(sahS.perantiId) + ')' : ''}` : `✍ DIBANTAH pada ${esc(tMasa(sahS.masa))} — sebab: "${esc(sahS.sebab || '')}"`) : '⏳ Belum disahkan oleh peserta.'}</p>
      <h2>3. Belanja dapur asrama (dikongsi sama rata)</h2>${jadual(['Tarikh', 'Perkara', 'Jumlah belian', 'Bil. peserta', 'Bahagian', 'Pengesahan peserta'], dapur.map(d => { const z = sahD[d.id]; return [esc(d.tarikh), esc(d.perkara || ''), RMx(d.amaun), (d.peserta || []).length, RMx(bahagianDapur(d)), z ? (z.status === 'sah' ? '✅ disahkan ' + esc(tMasa(z.masa)) : '✍ dibantah: ' + esc(z.sebab || '')) : '⏳ belum']; }))}
      ${dapur.length ? `<p class="m">Jumlah bahagian: <b>${RMx(dapur.reduce((t, d) => t + bahagianDapur(d), 0))}</b>. Resit asal disimpan dalam sistem dan boleh ditunjukkan.</p>` : ''}
      <h2>4. Prestasi</h2>${jadual(['Bulan', 'Markah', 'Status', 'Ulasan', 'Penjelasan peserta'], mk.map(x => [esc(x.bulan), x.markah ?? '', esc(x.status || ''), esc(x.sebab || ''), esc(x.penjelasan || '-')]))}
      <h2>5. Aduan / laporan</h2>${jadual(['Tarikh', 'Jenis', 'Perkara', 'Status / tindakan'], lp.map(x => [esc(x.tarikh || ''), esc(x.jenis || ''), esc(x.teks || ''), esc((x.status || '') + (x.tindakan ? ' — ' + x.tindakan : ''))]))}
      <h2>6. Arahan & pengesahan terima</h2>${jadual(['Masa', 'Arahan', 'Disahkan peserta'], arahan.map(m => [esc(fMasa(m.masa)), esc(m.teks || ''), statusDari(m.id, id)?.ack ? '✅' : '—']))}
      <p class="m" style="margin-top:14px">Semua masa direkod oleh pelayan (bukan jam telefon). Rekod punch disertai swafoto & lokasi. Pindaan jam & penyata gaji direkod bersama nama pegawai dan sebab. Dokumen dijana oleh Lion Parol pada ${new Date().toLocaleString('en-GB')} oleh ${esc(saya()?.nama || '')}.</p>
      <div class="ttd"><div>Disediakan oleh (Mama Lion)<br><br>Nama / Tarikh:</div><div>Disemak oleh (Pejabat Parol)<br><br>Nama / Tarikh:</div></div>
      <script>window.onload=()=>setTimeout(()=>window.print(),400)<\/script></body></html>`;
    w.document.open(); w.document.write(html); w.document.close();
    log('Lion Parol: cetak pakej bukti', `${p.idStaf} ${p.nama} · ${b}`);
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

  return { logo: () => logoP, logoKepala: () => logoKepala, ik, pasangCssLP, get halaman(){ return halaman; }, mula, henti, viewParol, pasangParol, viewCheckers, pasangCheckers, viewOBB, pasangOBB, viewCrew, pasangCrew, penghubung, ackBaru, langganBulan, bolehPantau, sayaChecker, get sedia(){ return sedia; }, get tetapan(){ return tetapan; } };
}
