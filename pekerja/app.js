// Apps Pekerja & Lion Crew — kod apps dikongsi (dipindah dari pekerja/index.html, 10 Dis 2026).
// Lion Crew (lioncrew/index.html) memuatkan fail yang sama; mod ditentukan oleh laluan URL.
import { panduanPasang, bannerPelayarDalaman } from '../pasang-lib.js?v=2026.12.31-2';
bannerPelayarDalaman({nama: /\/lioncrew\//.test(location.pathname) ? 'Lion Crew' : /\/lionparol\//.test(location.pathname) ? 'Lion Parol' : 'Geng Lion'});
import { firebaseConfig } from '../firebase-config.js?v=2026.12.08-1';
import { pasangLogoApps } from '../logo-lib.js?v=2026.12.11-1';   // 🎨 logo boleh ditukar dari Apps Pentadbiran
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, updateCurrentUser } from 'https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js';
import { getFirestore, collection, doc, query, where, onSnapshot, setDoc, getDoc, getDocs, updateDoc, deleteDoc, runTransaction, arrayUnion, writeBatch, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js';
import { JENIS_PEKERJA, perantiSaya, bahagianDapur, idDapurSah, JENIS_MOHON, STATUS_MOHON, hariIni, tambahHari, fTarikhPendek, fJam, fMinit, masaMs, syifDari, jarakMeter, jamKerja, bolehTamatSyif, otAutomatik, NAMA_STAF, minitLewat, capGambar, avatar, kadID, CSS_AVATAR, JENIS_INFO, idBaca, teksKeHtml, CSS_DOK, KUASA, MOHON_BUKAN_WANG, adaKuasa, HAD_ADVANCE_BULAN, HARI_PINDA, idPinda, ikonKuasa, pengelola, modulPengurusan, CSS_MODUL, PUSAT, CAW, namaCaw, tempatStaf, labelTempat, bacaQRStesen, JENIS_PJ, SUB_PJ, UNIT_PJ, kiraPJ, STATUS_PJ , STATUS_GAJI, jumlahGaji, htmlSlipGaji, fBulanGaji, KAT_BELANJA_OPS } from '../pekerja-lib.js?v=2026.12.31-1';
import { bacaGambarPromo } from '../promo-kad.js?v=2026.12.08-1';
import { bukaPaparan, htmlSenaraiLampiran, pasangSenaraiLampiran } from '../paparan-lib.js?v=2026.12.08-1';
import { cariRekodLama, htmlRekodLama, hariOperasi, lepasTengahMalam, normPlat, paparPlat, normTelefon, telefonSah, paparTelefon, buatToken, ahliBaru, keadaanKad, KAD, hargaPakejK, hargaAddonK, gambarAsal, htmlTerimaBayar, pasangTerimaBayar, DISKAUN_KUASA, kunciMasuk, terapTetapanKad, BIKE_JENIS, BIKE_ASAL, hargaBikeK, htmlNotisSetuju, htmlAkuan, htmlTerimaBaik, rekodAkuan } from '../safari-lib.js?v=2026.12.27-1';
import { bukaGaleri, bukaSejarah } from '../rekod-lib.js?v=2026.12.31-2';
import { kaunter, KAEDAH_BAYAR } from '../kaunter-lib.js?v=2026.12.27-1';
import { modulTutup, CSS_TUTUP, STATUS_TUTUP, modulDuty } from '../laporan-lib.js?v=2026.12.31-1';
import { pasangSync } from '../sync-lib.js?v=2026.12.31-2';
import { modulParol } from '../parol-lib.js?v=2026.12.13-1';
import { ikB, pasangCssIkon } from '../ikon.js?v=2026.12.11-2';
pasangCssIkon();
import { pasangBahasa } from '../i18n-lib.js?v=2026.12.08-1';
import { modulPelanggan, terapKadWa } from '../pelanggan-lib.js?v=2026.12.27-1';   // ⭐ Pindah kad lama & +1 Cop dari Queue (kuasa 🎁)
import { KAMUS_UMUM, KAMUS_PEKERJA } from '../kamus-en.js?v=2026.12.08-1';
pasangBahasa({kamus: [KAMUS_UMUM, KAMUS_PEKERJA], kunci: 'bahasa', tempat: '#bahasaBox', ringkas: true});

// Akaun Firebase khas untuk telefon pekerja (dicipta oleh pemilik di Firebase Console)
const EMAIL_PEKERJA = 'alamhayyat20+pekerja@gmail.com';
// Laluan pengurusan datang dari Apps Pentadbiran; pautan sahaja tidak memberi kuasa.
const EMAIL_STAF = [EMAIL_PEKERJA, 'pekerja@mamalion.app'];
const emailTelefonSah = emel => EMAIL_STAF.includes(String(emel || '').trim().toLowerCase());
// 🦁 Lion Crew: apps berasingan (lioncrew/) yang guna kod ini untuk peserta OBB (PBSL / CSI).
// Program peserta ditanda di Apps Pentadbiran (staf.obb). ID & PIN sama seperti Apps Pekerja.
const CREW = /\/lioncrew\//.test(location.pathname);
// 🛡 Lion Parol (lionparol/): dashboard staf dalaman berkuasa 🛡 parol / 🎖 parolPenuh — memantau Lion Crew.
const PAROL = /\/lionparol\//.test(location.pathname);
const PROGRAM_CREW = ['PBSL', 'CSI'];
const pesertaCrew = st => PROGRAM_CREW.includes(String(st?.obb || '').toUpperCase());
const kuasaParol = st => !!(st?.kuasa?.parol || st?.kuasa?.parolPenuh);
const NAMA_APPS = CREW ? 'Lion Crew' : PAROL ? 'Lion Parol' : 'Geng Lion';   // Apps Pekerja = "Geng Lion" (logo baharu 12 Dis 2026)
const SUB_APPS = CREW ? 'Lion Crew · Mama Lion & Lion King' : PAROL ? 'Lion Parol · Mama Lion & Lion King' : 'Mama Lion & Lion King';
const parameterMasuk = new URLSearchParams(location.search);
const dariAkaun = parameterMasuk.get('dari') === 'akaun' || parameterMasuk.get('admin') === '1';
const kunciSesi = () => `${CREW ? 'lc_' : PAROL ? 'lp_' : ''}${dariAkaun ? 'pk_sesi_akaun' : 'pk_sesi_pekerja'}:${dev?.uid || ''}`;
const idDibenarkan = st => !!st && st.aktif !== false && (dariAkaun ? st.peranan === 'Admin' : CREW ? pesertaCrew(st) : PAROL ? kuasaParol(st) : true);
const dalamAkaun = (() => { try{ return window.top !== window; }catch(_){ return true; } })();
const keAkaun = () => { if(dalamAkaun) window.parent.postMessage('tutupLiveAk', location.origin); else location.href = '../akaun/'; };
const btnKeAkaun = () => dariAkaun ? `<button class="btn" id="btnKeAkaun" style="padding:8px 10px;font-size:12px;background:#d7b25a;color:#14532d;font-weight:800">← Pentadbiran</button>` : '';
const CAWANGAN = [
  {id:'mama-lion', nama:'Mama Lion', logo:'logo-mamalion.jpg'},
  {id:'lion-king', nama:'Lion King', logo:'logo-lionking.jpg'}
];
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RM = n => 'RM ' + (Number(n)||0).toLocaleString('en-MY',{minimumFractionDigits:2,maximumFractionDigits:2});
const num = id => { const v = parseFloat(String($(id)?.value||'').replace(',','.')); return isNaN(v) ? 0 : Math.round(v*100)/100; };
const val = id => String($(id)?.value || '').trim();
function toast(m){ const t = $('#toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(() => t.style.display = 'none', 3200); }
const simpanLS = (k, v) => { try{ v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); }catch(_){} };
const bacaLS = k => { try{ return JSON.parse(localStorage.getItem(k) || 'null'); }catch(_){ return null; } };
async function hashPin(id, pin){
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`lionsafari:${id}:${pin}`));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2,'0')).join('');
}

// Apps Pentadbiran kekal pada app default. Telefon pekerja menggunakan sesi berasingan.
const fbAsal = initializeApp(firebaseConfig);
const fbApp = dariAkaun ? fbAsal : initializeApp(firebaseConfig, 'apps-pekerja');
const auth = getAuth(fbApp);
const store = getFirestore(fbApp)
pasangLogoApps(store, /\/lioncrew\//.test(location.pathname) ? 'lioncrew' : /\/lionparol\//.test(location.pathname) ? 'lionparol' : 'pekerja');;
const K = (c, n) => collection(store, 'kakitangan', c, n);

let dev = null, stafSemua = {}, sesi = null, saya = null, tab = 'Kehadiran', pindaSaya = {};
let unsubAsas = [], unsubSaya = [];
let rosterBulan = {}, hadirHariIni = [], tetapan = {}, roster = {}, mohonSaya = [], pjSaya = [], pjTuntutId = '', hadirBulan = [], bulanRekod = hariIni().slice(0,7), mohonJenis = 'advance';
const stopAll = l => { l.forEach(f => f && f()); l.length = 0; };
// Cawangan tempat bertugas hari ini: punch masuk terakhir → roster → pusat
const cawKini = () => { const m = [...hadirHariIni].filter(r => r.jenis === 'masuk' && r.cawangan).sort((a,b) => masaMs(b) - masaMs(a))[0];
  return m?.cawangan || tempatStaf(roster[hariIni()], saya?.id)?.c || PUSAT; };
const infoCaw = () => CAWANGAN.find(c => c.id === cawKini()) || CAWANGAN[0];
document.head.insertAdjacentHTML('beforeend', `<style>${CSS_AVATAR}${CSS_DOK}${CSS_MODUL}</style>`);
// Gambar profil staf (ditetapkan oleh pengurusan): lionsafari/{cawangan}/staf_foto/{id}
let fotoSaya = '';
const fotoRef = st => doc(store, 'lionsafari', st.c, 'staf_foto', st.id);
// Kaunter (Lion Safari V2): harga, pakej, gambar & order — untuk tab Harga & Order (MO)
const LS = (c, n) => collection(store, 'lionsafari', c, n);
let TK = {}, GBR = null, KOM = {}, orderHari = [], orderSayaBulan = [], infoList = [], bacaSaya = new Set();
// Kaunter berasingan: harga, komisen & order ikut cawangan yang dipilih (cawO)
let cawO = null; const TKall = {}, KOMall = {}, OHall = {}, OSBall = {};
// Kuasa 💳 Kaunter: queue, tempahan & bayaran (cawangan ikut cawO)
let aktifQ = [], tempahanQ = [], unsubQ = [], OGq = {}, fotoKQ = [];
const setCawO = c => { const ubah = c !== cawO; cawO = c; TK = TKall[c] || {}; KOM = KOMall[c] || {}; orderHari = OHall[c] || []; orderSayaBulan = Object.values(OSBall).flat(); GBR = null; if(ubah) langganQ(); };
const pilihCawHtml = () => `<div class="seg" style="grid-template-columns:repeat(${CAW.length},1fr)">${CAW.map(c => `<button class="${c.id===cawO?'on':''}" data-cawo="${c.id}"><b>${c.kod}</b>${c.nama}</button>`).join('')}</div>`;
let cawODipilih = false;
const pasangPilihCaw = () => $$('[data-cawo]').forEach(b => b.onclick = () => { cawODipilih = true; setCawO(b.dataset.cawo); render(); });
let unsubMO = [], unsubChat = [];
let tugasSaya = [], mesejSaya = [], chatAwal = true, arahanSeg = 'Tugas', pgSeg = null, infoSemua = [], promoSemua = null, unsubPromo = null;
const itemTK = j => (TK[j] || []).map((x,i) => ({...x, id: x.id || `${j}-${i}`, harga: Number(x.harga)||0})).filter(x => x.aktif !== false);
// 🏍️ Servis Bike Wash (tetapan admin di Akaun; jika kosong guna senarai asal)
const senaraiBike = () => (TK.bike && TK.bike.length) ? itemTK('bike') : BIKE_ASAL.filter(x => x.aktif !== false);
const r2 = n => Math.round((Number(n)||0)*100)/100;
const pad = (n,l=2) => String(n).padStart(l,'0');

// ---------------- Log masuk telefon (sekali sahaja, oleh pemilik) ----------------
async function aksesPengurusan(u){
  if(!u?.email || emailTelefonSah(u.email)) return false;
  const bacaAkses = async ref => { try{ return await getDoc(ref); }catch(_){ return null; } };
  const [pemilik, hr] = await Promise.all([
    bacaAkses(doc(store, 'akaun', PUSAT, 'pemilik', u.uid)),
    bacaAkses(doc(store, 'akaun', PUSAT, 'hr_admin', String(u.email || '').toLowerCase()))
  ]);
  return !!(pemilik?.exists() || (hr?.exists() && hr.data().aktif !== false));
}
function skrinAksesAkaun(msg){
  $('#nav').classList.add('hidden'); $('#hLogo').classList.add('hidden');
  $('#hSub').textContent = SUB_APPS; $('#hKanan').innerHTML = '';
  $('#app').innerHTML = `<div class="card"><h3>Akses melalui Apps Pentadbiran</h3><p class="notice bad">${esc(msg)}</p><button class="btn pri big" id="btnKembaliAkaun">Kembali ke Apps Pentadbiran</button><p><a href="./">Pasang / buka Apps Pekerja pada telefon pekerja</a></p></div>`;
  $('#btnKembaliAkaun').onclick = keAkaun;
}
let giliranAuth = 0;
async function mulaPengesahan(){
  if(!dariAkaun){
    // Pindahkan sesi telefon lama sahaja; jangan salin sesi pemilik atau log keluar Apps Pentadbiran.
    const authLama = getAuth(fbAsal);
    try{
      await Promise.all([authLama.authStateReady(), auth.authStateReady()]);
      if(!auth.currentUser && emailTelefonSah(authLama.currentUser?.email)) await updateCurrentUser(auth, authLama.currentUser);
    }catch(_){ /* Jika sesi lama tamat, pengurus boleh sediakan telefon semula. */ }
  }
  onAuthStateChanged(auth, async u => {
  const giliran = ++giliranAuth;
  if(saya) keluar();
  stopAll(unsubAsas); stopAll(unsubSaya); dev = u; saya = null; stafSemua = {};
  if(dariAkaun){
    if(!u) return skrinAksesAkaun('Sila log masuk Apps Pentadbiran dahulu, kemudian buka Apps Pekerja dari sana.');
    const dibenarkan = await aksesPengurusan(u);
    if(giliran !== giliranAuth) return;
    if(!dibenarkan) return skrinAksesAkaun('Akses ini memerlukan kuasa pemilik atau Admin Gaji yang diaktifkan dalam Apps Pentadbiran.');
  } else {
    if(!u) return skrinDaftarTelefon();
    if(!emailTelefonSah(u.email)) return skrinDaftarTelefon('Gunakan akaun telefon pekerja yang dibekalkan oleh pengurusan.');
  }
  stafSemua = {};
  for(const c of CAWANGAN.filter(x => x.id === PUSAT)) unsubAsas.push(onSnapshot(collection(store, 'lionsafari', c.id, 'staf'), s => {
    stafSemua[c.id] = s.docs.map(d => ({id:d.id, c:c.id, ...d.data()}));
    const ss = bacaLS(kunciSesi());
    if(!saya && ss && Date.now() - ss.t < 30*864e5){ const st = (stafSemua[ss.c]||[]).find(x => x.id === ss.id && idDibenarkan(x)); if(st){ masuk(st); return; } }
    if(saya){ const baru = (stafSemua[saya.c]||[]).find(x => x.id === saya.id); if(!baru || !idDibenarkan(baru)){ keluar(); toast('ID anda tidak aktif atau tiada kuasa untuk akses ini'); } else { const moLama = !!saya.mo, kuasaLama = JSON.stringify(saya.kuasa||{}); saya = baru; if(moLama !== !!baru.mo) langganMO(); if(kuasaLama !== JSON.stringify(baru.kuasa||{})){ langganChat(); langganQ(); langganTutup(); } if(moLama !== !!baru.mo || kuasaLama !== JSON.stringify(baru.kuasa||{})){ if(!TABS().some(([t]) => t === tab)) tab = 'Kehadiran'; kepala(); renderNav(); render(); } } }
    else skrinLogin();
    if(saya && tab === 'Pekerja' && !$('#app').dataset.sibuk) render();
  }, e => { $('#app').innerHTML = `<div class="card notice bad">⚠ ${esc(e.code === 'permission-denied' ? 'Akses ditolak. Firestore Rules untuk Apps Pekerja belum dikemas kini.' : e.message)}</div>`; }));
  skrinLogin();
  });
}

function skrinDaftarTelefon(ralat=''){
  $('#nav').classList.add('hidden'); $('#hKanan').innerHTML = '';
  $('#hLogo').classList.add('hidden'); $('#hSub').textContent = SUB_APPS;
  $('#app').innerHTML = `${kadPasang()}<div class="card"><h3>📱 Aktifkan telefon pekerja</h3>
    <p class="muted">Apps boleh dipasang dahulu. Pengurus menyediakan akaun telefon <b>sekali sahaja</b>; selepas itu masuk dengan <b>ID + PIN</b> yang diaktifkan dalam Apps Pentadbiran.</p>
    <label>Email akaun Apps Pekerja</label><input id="em" type="email" value="${EMAIL_PEKERJA}" autocomplete="username">
    <label>Kata laluan</label><input id="pw" type="password" autocomplete="current-password">
    <div class="notice bad ${ralat?'':'hidden'}">${esc(ralat)}</div>
    <button class="btn pri big" id="btnDev">Sediakan telefon</button></div>`;
  const go = async () => {
    if(!emailTelefonSah(val('#em'))) return skrinDaftarTelefon('Gunakan email akaun telefon pekerja yang dibekalkan oleh pengurusan.');
    if(!$('#pw').value) return skrinDaftarTelefon('Sila isi kata laluan akaun telefon pekerja.');
    $('#btnDev').disabled = true; $('#btnDev').textContent = 'Sedang log masuk…';
    try{ await signInWithEmailAndPassword(auth, val('#em').toLowerCase(), $('#pw').value); }
    catch(e){ skrinDaftarTelefon(e.code === 'auth/invalid-credential' ? 'Email atau kata laluan salah.' : 'Ralat: ' + e.message); }
  };
  $('#btnDev').onclick = go; $('#pw').onkeydown = e => { if(e.key === 'Enter') go(); };
  pasangKadPasang();
}

// ---------------- Log masuk pekerja (ID + PIN) ----------------
function skrinLogin(msg=''){
  saya = null; $('#nav').classList.add('hidden'); $('#hLogo').classList.add('hidden'); $('#hSub').textContent = SUB_APPS;
  $('#hKanan').innerHTML = btnKeAkaun(); if($('#btnKeAkaun')) $('#btnKeAkaun').onclick = keAkaun;
  $('#app').innerHTML = `<div class="card">${!CREW && !PAROL ? '<img src="logo-genglion.png" alt="Geng Lion" style="display:block;width:190px;height:auto;margin:0 auto 6px">' : ''}${CREW ? '<img src="logo-lioncrew.png" alt="Lion Crew" style="display:block;width:160px;height:160px;object-fit:contain;margin:0 auto 6px">' : ''}${PAROL ? '<img data-lplogo src="' + esc((() => { try{ return localStorage.getItem('lp_logo'); }catch(_){ return ''; } })() || 'logo-lionparol.png') + '" alt="Lion Parol" style="display:block;width:160px;height:160px;object-fit:contain;margin:0 auto 6px">' : ''}<h3>🔑 Log masuk ${CREW ? 'Lion Crew' : PAROL ? 'Lion Parol' : 'pekerja'}</h3>
    <label>ID Staf</label><input id="lId" autocapitalize="characters" autocomplete="off" placeholder="cth ML001 / LK001" style="text-transform:uppercase;font-size:24px;font-weight:800;letter-spacing:1px">
    <div class="notice bad ${msg?'':'hidden'}">${esc(msg)}</div>
    <button class="btn pri big" id="btnId">SETERUSNYA → PIN</button>
    <p class="muted">${dariAkaun ? 'Masuk dengan ID berperanan Admin yang diaktifkan oleh pemilik dalam Apps Pentadbiran. Fungsi mengikut kuasa ID.' : 'ID & PIN diberi oleh pihak pengurusan. Lupa PIN? Hubungi pengurus.'}</p></div>
    ${dariAkaun ? '' : kadPasang()}
    ${dariAkaun ? '' : `<div class="center"><button class="btn" id="btnTelOut" style="font-size:12px;padding:8px 12px">Tetapan telefon: log keluar akaun Apps Pekerja</button></div>`}`;
  const cari = () => {
    const id = val('#lId').toUpperCase().replace(/\s+/g,''); if(!id) return toast('Sila masukkan ID');
    const st = Object.values(stafSemua).flat().find(x => String(x.idStaf||'').toUpperCase() === id && x.aktif !== false);
    if(!st) return skrinLogin(!stafSemua[PUSAT] ? 'Senarai staf belum dimuatkan, cuba lagi sebentar.' : `ID ${id} tidak dijumpai atau tidak aktif.`);
    if(!idDibenarkan(st)) return skrinLogin(dariAkaun ? 'ID ini belum diberi peranan Admin dalam Apps Pentadbiran. Hubungi pemilik.' : PAROL ? 'ID ini tiada kuasa Lion Parol (🛡 / 🎖). Hubungi Dato\' / Datin.' : 'ID ini bukan peserta Lion Crew (OBB PBSL / CSI). Sila guna Apps Pekerja.');
    skrinPin(st);
  };
  $('#btnId').onclick = cari; $('#lId').onkeydown = e => { if(e.key === 'Enter') cari(); };
  if($('#btnTelOut')) $('#btnTelOut').onclick = () => { if(confirm('Log keluar akaun Apps Pekerja dari telefon ini? Pengurus perlu sediakan semula.')){ simpanLS(kunciSesi(), null); signOut(auth); } };
  pasangKadPasang();
}
function skrinPin(st){
  let pin = '', foto = '';
  const caw = CAWANGAN.find(c => c.id === st.c);
  getDoc(fotoRef(st)).then(d => { foto = d.exists() ? d.data().data : ''; const e = $('#pinFoto'); if(e && foto) e.innerHTML = avatar(foto, st.nama, 96); }).catch(() => {});
  const draw = (m='') => {
    $('#app').innerHTML = `<div class="card center"><div id="pinFoto">${foto ? avatar(foto, st.nama, 96) : `<img src="${caw.logo}" style="width:70px;height:70px;object-fit:contain">`}</div><h3 style="margin:6px 0 2px">${esc(st.nama)}</h3>
      <div class="muted">${esc(st.idStaf)} · ${esc(caw.nama)}</div>
      <div class="pindots">${[0,1,2,3,4,5].map(i => `<i class="${i < pin.length ? 'f' : ''}"></i>`).join('')}</div>
      <div style="color:var(--merah);font-size:13px;min-height:18px">${esc(m)}</div>
      <div class="keypad">${[1,2,3,4,5,6,7,8,9].map(n => `<button data-k="${n}">${n}</button>`).join('')}<button data-k="del">⌫</button><button data-k="0">0</button><button data-k="ok" style="background:var(--hijau);color:#fff">OK</button></div>
      <button class="btn" id="btnBalik">← Tukar ID</button></div>`;
    $('#btnBalik').onclick = () => skrinLogin();
    $$('[data-k]').forEach(b => b.onclick = async () => {
      const k = b.dataset.k;
      if(k === 'del') pin = pin.slice(0,-1);
      else if(k === 'ok'){ if(pin.length < 4) return draw('PIN 4–6 digit'); const p = pin; pin = ''; if(await hashPin(st.id, p) !== st.pinHash) return draw('PIN salah'); simpanLS(kunciSesi(), {c:st.c, id:st.id, t:Date.now()}); return masuk(st); }
      else if(pin.length < 6) pin += k;
      draw();
    });
  };
  draw();
}
function keluar(){ simpanLS(kunciSesi(), null); stopAll(unsubSaya); stopAll(unsubMO); stopAll(unsubQ); stopAll(unsubTutup); unsubTPK.forEach(f => f()); unsubTPK = []; tutupPK = {}; kemasBannerPK(); MTP.henti(); MTP.st.c = null; cawO = null; stopAll(unsubChat); modulPG.henti(); pgMula = false; if(unsubPromo){ unsubPromo(); unsubPromo = null; } PR.henti(); tab = 'Kehadiran'; cawODipilih = false; $('#app').dataset.sibuk = ''; skrinLogin(); }

// ---------------- Selepas log masuk ----------------
function masuk(st){
  saya = st; sesi = {c: st.c, id: st.id};
  if(CREW || PAROL || kuasaParol(st)) PR.mula(); else PR.henti();
  stopAll(unsubSaya); unsubSaya.infoSemua = null; infoSemua = [];
  const c = st.c;
  unsubSaya.push(onSnapshot(doc(K(c,'tetapan'), 'umum'), s => { tetapan = s.exists() ? s.data() : {}; render(); }, () => {}));
  langganHariIni();
  unsubSaya.push(onSnapshot(query(K(c,'permohonan'), where('stafId','==',st.id)), s => { mohonSaya = s.docs.map(d => ({id:d.id, ...d.data()})).sort((a,b) => masaMs(b) - masaMs(a)); render(); }, onErr));
  // 🧳 Pendahuluan perjalanan saya (akaun/syarikat/pendahuluan — baca sahaja)
  pjSaya = []; unsubSaya.push(onSnapshot(query(collection(store, 'akaun', 'syarikat', 'pendahuluan'), where('stafId','==',st.id), where('penerimaJenis','==','pekerja')), s => { pjSaya = s.docs.map(d => ({id:d.id, ...d.data()})).sort((a,b) => (b.tarikh||'').localeCompare(a.tarikh||'')); render(); }, e => console.warn('pendahuluan', e)));
  unsubSaya.push(onSnapshot(doc(store, 'tetapan_ahli', 'kad'), s => terapTetapanKad(s.data()), () => {}));
  unsubSaya.push(onSnapshot(doc(store, 'tetapan_ahli', 'kadWa'), s => terapKadWa(s.data()), () => {}));   // 🤖 kad automatik (T8)
  for(const cw of CAW) unsubSaya.push(onSnapshot(doc(store, 'lionsafari', cw.id, 'tetapan', 'umum'), s => { TKall[cw.id] = s.exists() ? s.data() : {}; if(cw.id === cawO){ TK = TKall[cw.id]; if(tab === 'Harga') render(); } }, () => {}));
  setCawO(cawKini());
  unsubSaya.push(onSnapshot(K(c,'info'), s => { infoList = s.docs.map(d => ({id:d.id, ...d.data()})).filter(x => x.aktif !== false); renderNav(); if(tab === 'Info') render(); }, () => {}));
  unsubSaya.push(onSnapshot(query(K(c,'info_baca'), where('stafId','==',st.id)), s => { bacaSaya = new Set(s.docs.map(d => d.data().infoId)); renderNav(); if(tab === 'Info') render(); }, () => {}));
  GBR = null;
  langganMO(); langganChat(); langganTutup(); langganTutupPK();
  fotoSaya = '';
  unsubSaya.push(onSnapshot(fotoRef(st), d => { fotoSaya = d.exists() ? d.data().data : ''; kepala(); if(tab === 'ID') render(); }, () => {}));
  langganBulan();
  kepala();
  renderNav(); render();
}
// Punch & roster hari ini — dilanggan semula bila tarikh bertukar (apps yang kekal terbuka melepasi 12 malam)
let hariLanggan = '', unsubHariIni = [];
function langganHariIni(){
  unsubHariIni.forEach(f => f()); const c = saya.c, id = saya.id, t = hariLanggan = hariIni(); hadirHariIni = [];
  unsubHariIni = [
    onSnapshot(query(K(c,'kehadiran'), where('stafId','==',id), where('tarikh','==',t)), s => { hadirHariIni = s.docs.map(d => ({id:d.id, ...d.data()})); if(!cawODipilih && cawKini() !== cawO) setCawO(cawKini()); kepala(); render(); }, onErr),
    onSnapshot(query(K(c,'roster'), where('tarikh','>=',t), where('tarikh','<=',tambahHari(t,13))), s => { roster = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); render(); }, onErr)];
  unsubSaya.push(...unsubHariIni);
}
function kepala(){
  if(!saya) return;
  const caw = infoCaw();
  $('#hLogo').src = PAROL ? PR.logoKepala() : caw.logo; $('#hLogo').classList.remove('hidden');   // Lion Parol: logo rasmi (10 Dis 2026)
  // 11 Dis 2026 (Dato'): ikon kuasa dibuang dari kepala — papar nama & jawatan (kuasa disenarai dalam tab ID)
  $('#hSub').textContent = `${saya.nama} · ${saya.jawatan || saya.peranan || 'Pekerja'} · ${NAMA_STAF}`;
  $('#hKanan').innerHTML = `<button id="btnAv" title="Kad ID saya" style="border:0;background:none;padding:0;cursor:pointer">${avatar(fotoSaya, saya.nama, 34)}</button><button class="btn" id="btnKeluar" style="padding:8px 10px;font-size:12px">Log keluar</button>${btnKeAkaun()}`;
  $('#btnKeluar').onclick = () => { if(confirm('Log keluar?')) keluar(); };
  if($('#btnKeAkaun')) $('#btnKeAkaun').onclick = keAkaun;
  $('#btnAv').onclick = () => { $('#app').dataset.sibuk = ''; tab = 'ID'; renderNav(); render(); window.scrollTo(0,0); };
}
function langganBulan(){
  if(unsubSaya.bulan) unsubSaya.bulan();
  const f = onSnapshot(query(K(saya.c,'kehadiran'), where('stafId','==',saya.id), where('bulan','==',bulanRekod)), s => { hadirBulan = s.docs.map(d => ({id:d.id, ...d.data()})); render(); }, onErr);
  const g = onSnapshot(query(K(saya.c,'roster'), where('bulan','==',bulanRekod)), s => { rosterBulan = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); render(); }, onErr);
  if(unsubSaya.bulanP) unsubSaya.bulanP();
  unsubSaya.bulanP = onSnapshot(query(K(saya.c,'pinda_jam'), where('stafId','==',saya.id), where('bulan','==',bulanRekod)), s => { pindaSaya = Object.fromEntries(s.docs.map(d => [d.data().tarikh, d.data()])); if(tab === 'Rekod') render(); }, e => console.warn('pinda_jam', e));
  unsubSaya.push(unsubSaya.bulanP);
  if(unsubSaya.bulanR) unsubSaya.bulanR();
  unsubSaya.bulan = f; unsubSaya.bulanR = g; unsubSaya.push(f, g);
}
function langganQ(){
  stopAll(unsubQ); aktifQ = []; tempahanQ = []; fotoKQ = [];
  if(!saya || !(adaKuasa(saya, 'kaunter') || adaKuasa(saya, 'diskaun') || adaKuasa(saya, 'progress') || adaKuasa(saya, 'edit') || adaKuasa(saya, 'freewash')) || !cawO) return;
  if(adaKuasa(saya, 'kaunter') || adaKuasa(saya, 'progress')) unsubQ.push(onSnapshot(query(LS(cawO,'foto_keadaan'), where('tarikh','==',hariOperasi())), s => { fotoKQ = s.docs.map(d => ({id:d.id, ...d.data()})).sort((a,b) => (a.masa||0)-(b.masa||0)); if(tab === 'Queue' && !$('#app').dataset.sibuk) render(); }, () => {}));
  const c = cawO; let awal = true, awalO = true;
  unsubQ.push(onSnapshot(query(LS(c,'order'), where('aktif','==',true)), s => {
    const lama = Object.fromEntries(aktifQ.map(o => [o.id, o.diskaunMinta?.masa || 0]));
    aktifQ = s.docs.map(d => ({id:d.id, ...d.data()})).sort((a,b) => (a.masaDibuat||0)-(b.masaDibuat||0));
    if(!awalO && adaKuasa(saya, 'diskaun')) aktifQ.filter(o => o.diskaunMinta && !o.diskaunBeri && o.diskaunMinta.masa !== lama[o.id]).forEach(o => maklum('🙋 Kaunter minta diskaun', `${o.plat} — RM${o.diskaunMinta.amaun}${o.diskaunMinta.sebab ? ' · ' + o.diskaunMinta.sebab : ''}`));
    awalO = false; renderNav(); if(tab === 'Queue') render(); }, onErr));
  if(adaKuasa(saya, 'kaunter')) unsubQ.push(onSnapshot(query(LS(c,'tempahan'), where('status','==','baru')), s => {
    const lama = new Set(tempahanQ.map(t => t.id)); tempahanQ = s.docs.map(d => ({id:d.id, ...d.data()}));
    if(!awal) tempahanQ.filter(t => !lama.has(t.id)).forEach(t => maklum('📲 Tempahan baru', `${t.plat} — ${t.pakej}`));
    awal = false; renderNav(); if(tab === 'Queue') render(); }, onErr));
}
// Langganan khas MO: kadar komisen, order hari ini & order saya bulan ini
function langganMO(){
  stopAll(unsubMO); orderHari = []; orderSayaBulan = []; KOM = {};
  if(!saya?.mo) return;
  const t = hariOperasi();
  for(const cw of CAW){ const c = cw.id;
    unsubMO.push(onSnapshot(doc(store, 'lionsafari', c, 'tetapan', 'komisen'), s => { KOMall[c] = s.exists() ? (s.data().kadar || {}) : {}; if(c === cawO){ KOM = KOMall[c]; if(['Order','Harga'].includes(tab)) render(); } }, () => {}));
    unsubMO.push(onSnapshot(query(LS(c,'order'), where('tarikh','==',t)), s => { OHall[c] = s.docs.map(d => ({id:d.id, cawangan:c, ...d.data()})); if(c === cawO){ orderHari = OHall[c]; if(tab === 'Order') render(); } }, onErr));
    unsubMO.push(onSnapshot(query(LS(c,'order'), where('moId','==',saya.id), where('bulanBayar','==',t.slice(0,7))), s => { OSBall[c] = s.docs.map(d => ({id:d.id, ...d.data()})); orderSayaBulan = Object.values(OSBall).flat(); if(tab === 'Order') render(); }, onErr));
  }
}
function onErr(e){ console.error(e); toast(e.code === 'permission-denied' ? '⚠ Akses ditolak — Firestore Rules belum dikemas kini' : '⚠ ' + e.message); }

// Lion Parol V1.0: menu bawah Utama | Senarai | Laporan | Mesej | Profil (ikon Lucide)
const NAV_PAROL = {Utama: 'Utama', Senarai: 'Pekerja', Laporan: 'Laporan', Mesej: 'Komunikasi'};
let navParol = null;
const TABS = () => PAROL ? [['Utama','layout-dashboard'], ['Senarai','users'], ['Laporan','file-text'], ['Mesej','messages-square'], ['Profil','user']] : [['Kehadiran','🕘'], ...(CREW ? [['OBB','📋']] : []), ...(CREW && PR.sayaChecker() ? [['CHECKERS','✅']] : []), ...(!CREW && kuasaParol(saya) ? [['Parol','🛡']] : []), ...(!CREW && !PAROL && adaKuasa(saya,'penghubung') ? [['Crew','🤝']] : []), ...(adaKuasa(saya,'chat') ? [['Arahan','💬']] : []), ...(saya?.mo ? [['Order','🧾']] : []), ...((adaKuasa(saya,'kaunter') || adaKuasa(saya,'diskaun') || adaKuasa(saya,'progress') || adaKuasa(saya,'edit') || adaKuasa(saya,'freewash')) ? [['Queue', adaKuasa(saya,'kaunter') ? '💳' : adaKuasa(saya,'progress') ? '🔧' : adaKuasa(saya,'edit') ? '✏️' : adaKuasa(saya,'freewash') ? '🎁' : '🎟']] : []), ...(!CREW && !PAROL && adaKuasa(saya,'sejarah') ? [['Sejarah','🔎']] : []), ...(adaKuasa(saya,'urus') ? [['Pekerja','👥']] : []), ...((adaKuasa(saya,'tutup') || adaKuasa(saya,'semak')) ? [['Tutup','🔐']] : []), ...(pengelola(saya) ? [['Pengelola','🛠']] : []), ...(adaKuasa(saya,'bankin') ? [['Bank-in','🏦']] : []), ...(adaKuasa(saya,'belanja') ? [['Belanja','🪙']] : []), ['Harga','🏷'], ['Info','📢'], ['Mohon','📝'], ['Roster','📅'], ['Rekod','📊'], ['ID','🪪']];
const arahanBaru = () => tugasSaya.filter(t => t.status === 'baru').length + mesejSaya.filter(m => m.dari === 'pemilik' && !m.dibaca).length;
const memoBaru = () => infoList.filter(x => x.jenis === 'memo' && !bacaSaya.has(x.id)).length;
function renderNav(){
  if(!saya) return;
  $('#nav').classList.remove('hidden');
  const menunggu = mohonSaya.filter(m => m.status === 'menunggu').length, baru = memoBaru();
  $('#nav').innerHTML = TABS().map(([t,i]) => `<button class="${t===tab?'on':''}" data-t="${t}"><b>${PAROL ? PR.ik(i, 22) : ikB(i)}</b>${t}${t==='Mohon' && menunggu ? ` (${menunggu})` : ''}${t==='Info' && baru ? `<i>${baru}</i>` : ''}${t==='OBB' && PR.ackBaru() ? `<i>${PR.ackBaru()}</i>` : ''}${t==='Arahan' && arahanBaru() ? `<i>${arahanBaru()}</i>` : ''}${t==='Queue' && (aktifQ.length + tempahanQ.length) ? `<i>${aktifQ.length + tempahanQ.length}</i>` : ''}${t==='Tutup' && tutupMenunggu.length ? `<i>${tutupMenunggu.length}</i>` : ''}${t==='Pengelola' && pgBadge() ? `<i>${pgBadge()}</i>` : ''}</button>`).join('');
  $$('#nav button').forEach(b => b.onclick = () => { $('#app').dataset.sibuk = ''; tab = b.dataset.t; navParol = null; renderNav(); render(); window.scrollTo(0,0); });
}
function render(){
  if(!saya) return;
  if($('#app').dataset.sibuk === '1') return;  // jangan ganggu semasa punch / isi borang
  const ae = document.activeElement;
  if(ae && ae.tagName === 'TEXTAREA' && $('#app').contains(ae)){ if(!ae._tangguh){ ae._tangguh = true; ae.addEventListener('blur', () => { ae._tangguh = false; setTimeout(render, 60); }, {once: true}); } return; }   // jangan ganggu semasa menaip
  if(!TABS().some(([t]) => t === tab)) tab = TABS()[0][0];
  if(tab === 'Parol'){ $('#app').innerHTML = PR.viewParol(); PR.pasangParol(); return; }
  if(PAROL && NAV_PAROL[tab]){ const nav = navParol !== tab ? NAV_PAROL[tab] : undefined; navParol = tab; $('#app').innerHTML = PR.viewParol(nav); PR.pasangParol(); return; }
  if(PAROL && tab === 'Profil'){ navParol = tab; viewID(); return; }
  if(tab === 'CHECKERS'){ $('#app').innerHTML = PR.viewCheckers(); PR.pasangCheckers(); return; }
  if(tab === 'OBB'){ $('#app').innerHTML = PR.viewOBB(); PR.pasangOBB(); return; }
  if(tab === 'Crew'){ $('#app').innerHTML = PR.viewCrew(); PR.pasangCrew(); return; }
  ({Sejarah:viewSejarah, Tutup:viewTutup, Pekerja:viewPekerja, Queue:viewQueue, Kehadiran:viewKehadiran, Arahan:viewArahan, Pengelola:viewPengelola, Order:viewOrder, Harga:viewHarga, Info:viewInfo, Mohon:viewMohon, Roster:viewRoster, Rekod:viewRekod, ID:viewID, 'Bank-in':viewBankin, Belanja:viewBelanjaOps})[tab]();
}


// ---------------- 🏦 BANK-IN TUNAI JUALAN (CDM) — pekerja berkuasa 🏦 ----------------
// kakitangan/{c}/bankin/{id} {cawangan, tarikh, bulan, amaun, jualanDari, jualanHingga, bank, rujukan, catatan, oleh, olehId, idStaf, masa, status 'menunggu'}
// kakitangan/{c}/bankin_resit/{id} {foto}  — disahkan / ditolak oleh Dato' / Datin di Akaun → Kewangan → 🏦 Bank-in Tunai
let bkCaw = null, bkFoto = '';
// 🏦 Padanan harian: tunai bersih (NET CASH = tunai dikira − float) setiap Tutup Kaunter → ditanda semasa bank-in. Akaun bank dari kakitangan/mama-lion/tetapan/bank (diurus di Pentadbiran).
// 🔗 Bank-in gabungan (bkCaw = 'gabung'): satu resit CDM untuk ML + LK → dua rekod (satu setiap cawangan, ID dokumen SAMA) dengan kumpulan {id, jumlah, bahagian, bebanBeza}.
let bkAkaunBank = [], bkBankUnsub = null, bkTutupC = {}, bkLepasC = {}, bkListC = {}, bkPadanUnsub = null, bkPilihHari = new Set(), bkAmaunDiubah = false, bkAkaunPilih = '', bkBeban = '';
const HARI_PADAN_BK = 45;
const bkCawSenarai = () => bkCaw === 'gabung' ? CAWANGAN.map(c => c.id) : [bkCaw || infoCaw().id];
const namaCawBK = c => CAWANGAN.find(x => x.id === c)?.nama || c;
const r2bk = n => Math.round((Number(n) || 0) * 100) / 100;
const bkDibank = c => { const m = {}; (bkLepasC[c] || []).filter(x => x.status !== 'ditolak').forEach(x => (x.hari || []).forEach(h => m[h.tarikh] = x)); return m; };
const bkCalon = c => { const sudah = bkDibank(c); return (bkTutupC[c] || []).filter(t => ['dihantar', 'disahkan'].includes(t.status) && !t.percubaan && t.laporan?.bersih != null && !sudah[t.id]).sort((a, b) => a.id.localeCompare(b.id)); };
const bkHariPilih = c => bkCalon(c).filter(t => bkPilihHari.has(`${c}|${t.id}`)).map(t => ({tarikh: t.id, bersih: r2bk(t.laporan.bersih)}));
const bkJangkaC = c => r2bk(bkHariPilih(c).reduce((s, h) => s + h.bersih, 0));
const bkJangka = () => r2bk(bkCawSenarai().reduce((s, c) => s + bkJangkaC(c), 0));
function langganPadanBK(){
  const cs = bkCawSenarai(), dari = tambahHari(hariIni(), -HARI_PADAN_BK), b = hariIni().slice(0, 7), key = cs.join('+') + '|' + dari;
  if(!bkBankUnsub) bkBankUnsub = onSnapshot(doc(K(PUSAT, 'tetapan'), 'bank'), s => { bkAkaunBank = (s.exists() ? s.data().akaun || [] : []).filter(a => a.aktif !== false); if(tab === 'Bank-in') render(); }, e => console.warn('bank', e));
  if(bkPadanUnsub?.key === key) return;
  bkPadanUnsub?.f?.forEach(f => f()); bkTutupC = {}; bkLepasC = {}; bkListC = {}; bkPilihHari = new Set(); bkAmaunDiubah = false; bkBeban = '';
  const f = [];
  for(const c of cs){
    f.push(onSnapshot(query(LS(c, 'tutup'), where('tarikh', '>=', dari)), s => { bkTutupC[c] = s.docs.map(d => ({id: d.id, ...d.data()})); if(tab === 'Bank-in') render(); }, e => console.warn('tutup bk', e)));
    f.push(onSnapshot(query(K(c, 'bankin'), where('tarikh', '>=', dari)), s => { bkLepasC[c] = s.docs.map(d => ({id: d.id, cawangan: c, ...d.data()})); if(tab === 'Bank-in') render(); }, e => console.warn('bankin lepas', e)));
    f.push(onSnapshot(query(K(c, 'bankin'), where('bulan', '==', b)), s => { bkListC[c] = s.docs.map(d => ({id: d.id, cawangan: c, ...d.data()})); if(tab === 'Bank-in') render(); }, e => console.warn('bankin', e)));
  }
  bkPadanUnsub = {key, f};
}
function viewBankin(){
  if(!adaKuasa(saya, 'bankin')){ tab = 'Kehadiran'; return render(); }
  bkCaw ||= infoCaw().id; langganPadanBK();
  const cs = bkCawSenarai(), gabung = bkCaw === 'gabung', jangka = bkJangka(), akaunL = bkAkaunBank; if(akaunL.length && !akaunL.some(a => a.id === bkAkaunPilih)) bkAkaunPilih = akaunL[0].id;
  const ST = {menunggu: '⏳ Menunggu semakan', disahkan: '✅ Disahkan', ditolak: '❌ Ditolak'};
  // senarai bulan ini — rekod gabungan dipapar sekali (ikut kumpulan.id)
  const semua = cs.flatMap(c => bkListC[c] || []), dilihat = new Set(), list = [];
  semua.sort((x, y) => (y.masa || 0) - (x.masa || 0)).forEach(x => { const k = x.kumpulan?.id || `${x.cawangan}|${x.id}`; if(dilihat.has(k)) return; dilihat.add(k); list.push(x); });
  const jumL = st => list.filter(x => x.status === st).reduce((t, x) => t + (Number(x.kumpulan && gabung ? x.kumpulan.jumlah : x.amaun) || 0), 0);
  const hariHtml = c => { const calon = bkCalon(c); return (gabung ? `<div style="font-weight:700;margin:8px 0 2px">${esc(namaCawBK(c))}</div>` : '') + (calon.length ? calon.map(t => `<label class="row" style="gap:8px;margin:4px 0;font-weight:400;align-items:center"><input type="checkbox" data-bkhari="${c}|${t.id}" ${bkPilihHari.has(`${c}|${t.id}`) ? 'checked' : ''} style="width:22px;height:22px;margin:0;flex:none"> <span style="flex:1">${esc(fTarikhPendek(t.id))} <span class="muted">· ${Math.max(0, Math.round((Date.parse(hariIni()) - Date.parse(t.id)) / 864e5))} hari di tangan</span></span><b>${RM(t.laporan.bersih)}</b></label>`).join('')
      : '<p class="muted" style="margin:4px 0">Tiada tutup kaunter yang belum dibank-in (45 hari terakhir).</p>'); };
  $('#app').innerHTML = `<div class="card"><h3 style="margin-top:0">🏦 Bank-in tunai jualan (CDM)</h3>
    <p class="muted" style="margin-top:0">Rekod setiap kali wang tunai jualan dimasukkan ke bank melalui mesin CDM. <b>Gambar resit CDM wajib.</b> Rekod dihantar ke Pentadbiran untuk disahkan oleh Dato' / Datin.</p>
    <label>Cawangan (jualan dari)</label><div class="row" style="gap:6px;flex-wrap:wrap">${CAWANGAN.map(c => `<button type="button" class="${c.id === bkCaw ? 'primary' : ''}" data-bkcaw="${c.id}">${esc(c.nama)}</button>`).join('')}<button type="button" class="${gabung ? 'primary' : ''}" data-bkcaw="gabung">🔗 Kedua-dua (satu resit)</button></div>
    ${gabung ? '<div class="muted" style="font-size:12px;margin-top:4px">Untuk tunai Mama Lion & Lion King yang dimasukkan sekali dalam satu transaksi CDM. Apps simpan bahagian setiap cawangan secara berasingan.</div>' : ''}
    <label>Tutup kaunter yang dimasukkan ke bank <b style="color:#b91c1c">*</b></label>
    <div class="muted" style="font-size:12px;margin:-2px 0 6px">Tunai bersih (NET CASH = tunai dikira − float) dari laporan Tutup Kaunter yang sudah dihantar. Tandakan hari yang wangnya dimasukkan dalam bank-in ini.</div>
    ${cs.map(hariHtml).join('')}
    <div id="bkJangkaBox" style="margin:6px 0 2px"></div>
    <div class="grid2"><div><label>Tarikh bank-in</label><input id="bkTarikh" type="date" value="${hariIni()}"></div>
      <div><label>Amaun dalam resit CDM (RM)</label><input id="bkAmaun" type="number" inputmode="decimal" step="0.01" min="0" placeholder="0.00" value="${jangka || ''}"></div></div>
    <div id="bkBeza" class="muted" style="font-size:12px"></div>
    <div id="bkBebanBox"></div>
    <div class="grid2"><div><label>Akaun bank syarikat</label>${akaunL.length ? `<select id="bkAkaun">${akaunL.map(a => `<option value="${esc(a.id)}" ${a.id === bkAkaunPilih ? 'selected' : ''}>${esc(a.bank)} (${esc(a.akhir)})${a.nama ? ' · ' + esc(a.nama) : ''}</option>`).join('')}</select>` : `<input id="bkBank" placeholder="cth: Maybank CDM Kuantan" value="${esc(list[0]?.bank || '')}"><div class="muted" style="font-size:12px">Akaun bank belum ditetapkan di Pentadbiran.</div>`}</div>
      <div><label>No. rujukan / transaksi (jika ada)</label><input id="bkRuj" placeholder="pada resit"></div></div>
    <label>Gambar resit CDM <b style="color:#b91c1c">*</b></label>
    <input id="bkGambar" type="file" accept="image/*" capture="environment">
    <img id="bkPrev" class="${bkFoto ? '' : 'hidden'}" src="${bkFoto}" alt="" style="max-width:100%;max-height:260px;border-radius:10px;margin-top:6px">
    <label>Catatan</label><input id="bkCat" placeholder="cth: termasuk jualan Sabtu & Ahad">
    <button class="primary" id="bkHantar" style="margin-top:10px;width:100%">🏦 Hantar rekod bank-in</button></div>
  <div class="card"><div class="row" style="justify-content:space-between"><b>Bulan ini — ${gabung ? 'Mama Lion & Lion King' : esc(namaCawBK(bkCaw))}</b><span class="muted">Disahkan ${RM(jumL('disahkan'))} · Menunggu ${RM(jumL('menunggu'))}</span></div>
    ${list.length ? list.map(x => { const kp = x.kumpulan; return `<div class="item" style="display:block"><div class="row" style="justify-content:space-between"><b>${RM(kp ? kp.jumlah : x.amaun)}</b><span>${ST[x.status] || esc(x.status || '')}</span></div>
      ${kp ? `<div class="muted">🔗 Gabungan: ${Object.entries(kp.bahagian || {}).map(([c, v]) => `${esc(namaCawBK(c))} ${RM(v)}`).join(' + ')}</div>` : ''}
      <div class="muted">${esc(fTarikhPendek(x.tarikh))} · ${esc(x.bankAkaun ? `${x.bankAkaun.bank} (${x.bankAkaun.akhir})` : x.bank || '')}${x.rujukan ? ' · ruj ' + esc(x.rujukan) : ''} · ${x.hari?.length ? `${kp ? 'hari tutup kedua-dua cawangan' : x.hari.length + ' hari tutup'}` : `jualan ${esc(fTarikhPendek(x.jualanDari || ''))}${x.jualanHingga && x.jualanHingga !== x.jualanDari ? '–' + esc(fTarikhPendek(x.jualanHingga)) : ''}`}${kp?.beza ? ` · beza ${RM(kp.beza)} (${esc(namaCawBK(kp.bebanBeza))})` : !kp && x.jangkaan != null && Math.abs((x.amaun || 0) - x.jangkaan) >= 0.01 ? ` · beza ${RM((x.amaun || 0) - x.jangkaan)}` : ''}</div>
      <div class="muted">Oleh ${esc(x.oleh || '')}${x.semak?.catatan ? ' · Pentadbiran: ' + esc(x.semak.catatan) : ''}</div></div>`; }).join('') : '<p class="muted">Tiada rekod bank-in bulan ini.</p>'}</div>`;
  const sibuk = () => { $('#app').dataset.sibuk = '1'; };
  $$('#app input, #app select').forEach(i => i.addEventListener('input', sibuk));
  $$('[data-bkcaw]').forEach(b => b.onclick = () => { bkCaw = b.dataset.bkcaw; $('#app').dataset.sibuk = ''; render(); });
  const cawDipilih = () => cs.filter(c => bkHariPilih(c).length);
  const kemas = () => { const j = bkJangka(), a = num('#bkAmaun'), d = r2bk(a - j), ada = cawDipilih();
    $('#bkJangkaBox').innerHTML = `${gabung ? cs.map(c => `<div class="row" style="justify-content:space-between"><span class="muted">${esc(namaCawBK(c))}</span><span>${RM(bkJangkaC(c))}</span></div>`).join('') : ''}<div class="row" style="justify-content:space-between"><span>Jumlah tunai bersih dipilih</span><b>${RM(j)}</b></div>`;
    $('#bkBeza').innerHTML = !j ? '' : Math.abs(d) < 0.01 ? '✅ Amaun sama dengan tunai bersih dipilih' : `<b style="color:#b91c1c">⚠ Beza ${RM(d)} berbanding tunai bersih — tulis sebab dalam Catatan</b>`;
    if(!ada.includes(bkBeban)) bkBeban = ada[0] || '';
    $('#bkBebanBox').innerHTML = gabung && ada.length > 1 && Math.abs(d) >= 0.01 ? `<label>Beza ${RM(d)} daripada laci cawangan mana?</label><select id="bkBeban">${ada.map(c => `<option value="${c}" ${c === bkBeban ? 'selected' : ''}>${esc(namaCawBK(c))}</option>`).join('')}</select>` : '';
    if($('#bkBeban')) $('#bkBeban').onchange = () => { bkBeban = $('#bkBeban').value; }; };
  $$('[data-bkhari]').forEach(i => i.onchange = () => { sibuk(); i.checked ? bkPilihHari.add(i.dataset.bkhari) : bkPilihHari.delete(i.dataset.bkhari); if(!bkAmaunDiubah) $('#bkAmaun').value = bkJangka() || ''; kemas(); });
  $('#bkAmaun').addEventListener('input', () => { bkAmaunDiubah = true; kemas(); });
  if($('#bkAkaun')) $('#bkAkaun').onchange = () => { bkAkaunPilih = $('#bkAkaun').value; };
  kemas();
  $('#bkGambar').onchange = async e => { const f = e.target.files[0]; if(!f) return; sibuk();
    try{ bkFoto = await capGambar(f, [`BANK-IN ${new Date().toLocaleString('en-GB')}`, `${saya.idStaf || ''} ${saya.nama}`], 1100, 0.66); $('#bkPrev').src = bkFoto; $('#bkPrev').classList.remove('hidden'); }catch(_){ toast('Gagal baca gambar'); } };
  $('#bkHantar').onclick = async () => {
    const amaun = num('#bkAmaun'), tarikh = val('#bkTarikh'), ada = cawDipilih(), jangkaan = bkJangka(), beza = r2bk(amaun - jangkaan);
    const akaun = bkAkaunBank.find(a => a.id === ($('#bkAkaun')?.value || ''));
    if(!ada.length) return toast('Tandakan sekurang-kurangnya satu hari tutup kaunter');
    if(!(amaun > 0)) return toast('Isi amaun bank-in');
    if(!tarikh) return toast('Isi tarikh bank-in');
    if(bkAkaunBank.length && !akaun) return toast('Pilih akaun bank');
    if(!bkFoto) return toast('Gambar resit CDM wajib');
    if(Math.abs(beza) >= 0.01 && val('#bkCat').length < 5) return toast('Amaun berbeza dengan tunai bersih — tulis sebab dalam Catatan');
    const beban = ada.includes(bkBeban) ? bkBeban : ada[0];
    const bahagian = Object.fromEntries(ada.map(c => [c, r2bk(bkJangkaC(c) + (c === beban ? beza : 0))]));
    if(Object.values(bahagian).some(v => !(v > 0))) return toast('Beza terlalu besar — bahagian satu cawangan menjadi RM0 atau kurang. Semak amaun.');
    const dua = ada.length > 1;
    if(!confirm(`Hantar rekod bank-in ${RM(amaun)}${dua ? ` (gabungan: ${ada.map(c => `${namaCawBK(c)} ${RM(bahagian[c])}`).join(' + ')})` : ` (${namaCawBK(ada[0])})`} ke Pentadbiran?`)) return;
    const b = $('#bkHantar'); b.disabled = true; b.textContent = '⏳ Menghantar…';
    const id = `${tarikh}_${saya.id}_${Date.now().toString(36)}`, masa = Date.now();
    const kumpulan = dua ? {id, jumlah: amaun, jangkaan, beza, bebanBeza: beza ? beban : '', bahagian, cawangan: ada} : null;
    try{
      for(const c of ada){
        const hari = bkHariPilih(c), jc = bkJangkaC(c);
        await setDoc(doc(K(c, 'bankin_resit'), id), {foto: bkFoto, olehId: saya.id, masa});
        await setDoc(doc(K(c, 'bankin'), id), {cawangan: c, tarikh, bulan: tarikh.slice(0, 7), amaun: bahagian[c], jualanDari: hari[0]?.tarikh || '', jualanHingga: hari.at(-1)?.tarikh || '', hari, jangkaan: jc, beza: r2bk(bahagian[c] - jc),
          ...(akaun ? {bankAkaun: {id: akaun.id, bank: akaun.bank, akhir: akaun.akhir}, bank: `${akaun.bank} (${akaun.akhir})`} : {bank: val('#bkBank')}), rujukan: val('#bkRuj'), catatan: val('#bkCat'),
          ...(kumpulan ? {kumpulan} : {}), oleh: saya.nama, olehId: saya.id, idStaf: saya.idStaf || '', masa, status: 'menunggu', resit: true});
      }
      bkFoto = ''; bkPilihHari = new Set(); bkAmaunDiubah = false; bkBeban = ''; $('#app').dataset.sibuk = ''; toast(dua ? '✅ Bank-in gabungan dihantar (2 cawangan)' : '✅ Rekod bank-in dihantar ke Pentadbiran'); render();
    }catch(e){ b.disabled = false; b.textContent = '🏦 Hantar rekod bank-in'; toast('⚠ ' + (e.code || e.message) + (dua ? ' — semak senarai: sebahagian rekod mungkin sudah dihantar' : '')); }
  };
}

// ---------------- 🪙 BELANJA OPERASI (PETTY CASH) — pekerja berkuasa 🪙 ----------------
// kakitangan/{c}/belanja/{id} {cawangan, tarikh, bulan, amaun, kategori, perkara, catatan, oleh, olehId, idStaf, masa, status 'menunggu', resit:true}
// kakitangan/{c}/belanja_resit/{id} {foto} — disahkan di Pentadbiran → Petty Cash (masuk buku petty cash kaunter & Belanja operasi). BUKAN gaji / claim.
let boCaw = null, boList = [], boUnsub = null, boFoto = '';
function langganBelanjaOps(){
  const c = boCaw || infoCaw().id, b = hariIni().slice(0, 7);
  if(boUnsub && boUnsub.c === c && boUnsub.b === b) return;
  boUnsub?.f?.(); boList = [];
  boUnsub = {c, b, f: onSnapshot(query(K(c, 'belanja'), where('bulan', '==', b)), s => { boList = s.docs.map(d => ({id: d.id, ...d.data()})).sort((x, y) => (y.masa || 0) - (x.masa || 0)); if(tab === 'Belanja') render(); }, e => console.warn('belanja', e))};
}
function viewBelanjaOps(){
  if(!adaKuasa(saya, 'belanja')){ tab = 'Kehadiran'; return render(); }
  boCaw ||= infoCaw().id; langganBelanjaOps();
  const ST = {menunggu: '⏳ Menunggu semakan', disahkan: '✅ Disahkan', ditolak: '❌ Ditolak'};
  const jum = st => boList.filter(x => x.status === st).reduce((t, x) => t + (Number(x.amaun) || 0), 0);
  $('#app').innerHTML = `<div class="card"><h3 style="margin-top:0">🪙 Belanja operasi (petty cash)</h3>
    <p class="muted" style="margin-top:0">Untuk perbelanjaan <b>syarikat</b> yang dibayar dari petty cash / tunai kedai. <b>Gambar resit wajib.</b> Dihantar ke Pentadbiran untuk disahkan, kemudian masuk buku Petty Cash & Belanja operasi. Ini <b>bukan</b> gaji. Jika guna wang sendiri, hantar <b>Mohon → Claim</b>.</p>
    <label>Cawangan</label><div class="row" style="gap:6px">${CAWANGAN.map(c => `<button type="button" class="${c.id === boCaw ? 'primary' : ''}" data-bocaw="${c.id}">${esc(c.nama)}</button>`).join('')}</div>
    <div class="grid2"><div><label>Tarikh resit</label><input id="boTarikh" type="date" value="${hariIni()}"></div>
      <div><label>Amaun (RM)</label><input id="boAmaun" type="number" inputmode="decimal" step="0.01" min="0" placeholder="0.00"></div></div>
    <label>Kategori</label><select id="boKat">${KAT_BELANJA_OPS.map(k => `<option>${esc(k)}</option>`).join('')}</select>
    <label>Perkara / dibeli dari</label><input id="boPerkara" placeholder="cth: Sabun 2 tong — Kedai ABC">
    <label>Gambar resit <b style="color:#b91c1c">*</b></label>
    <input id="boGambar" type="file" accept="image/*" capture="environment">
    <img id="boPrev" class="${boFoto ? '' : 'hidden'}" src="${boFoto}" alt="" style="max-width:100%;max-height:260px;border-radius:10px;margin-top:6px">
    <label>Catatan</label><input id="boCat" placeholder="pilihan">
    <button class="primary" id="boHantar" style="margin-top:10px;width:100%">🪙 Hantar ke Pentadbiran</button></div>
  <div class="card"><div class="row" style="justify-content:space-between"><b>Bulan ini — ${esc(CAWANGAN.find(c => c.id === boCaw)?.nama || '')}</b><span class="muted">Disahkan ${RM(jum('disahkan'))} · Menunggu ${RM(jum('menunggu'))}</span></div>
    ${boList.length ? boList.map(x => `<div class="item" style="display:block"><div class="row" style="justify-content:space-between"><b>${RM(x.amaun)}</b><span>${ST[x.status] || esc(x.status || '')}</span></div>
      <div class="muted">${esc(fTarikhPendek(x.tarikh))} · ${esc(x.kategori || '')} · ${esc(x.perkara || '')}</div>
      <div class="muted">Oleh ${esc(x.oleh || '')}${x.semak?.catatan ? ' · Pentadbiran: ' + esc(x.semak.catatan) : ''}</div></div>`).join('') : '<p class="muted">Tiada rekod belanja bulan ini.</p>'}</div>`;
  const sibuk = () => { $('#app').dataset.sibuk = '1'; };
  $$('#app input, #app select').forEach(i => i.addEventListener('input', sibuk));
  $$('[data-bocaw]').forEach(b => b.onclick = () => { boCaw = b.dataset.bocaw; $('#app').dataset.sibuk = ''; render(); });
  $('#boGambar').onchange = async e => { const f = e.target.files[0]; if(!f) return; sibuk();
    try{ boFoto = await capGambar(f, [`BELANJA ${new Date().toLocaleString('en-GB')}`, `${saya.idStaf || ''} ${saya.nama}`], 1100, 0.66); $('#boPrev').src = boFoto; $('#boPrev').classList.remove('hidden'); }catch(_){ toast('Gagal baca gambar'); } };
  $('#boHantar').onclick = async () => {
    const amaun = num('#boAmaun'), tarikh = val('#boTarikh'), perkara = val('#boPerkara');
    if(!(amaun > 0)) return toast('Isi amaun');
    if(!tarikh) return toast('Isi tarikh resit');
    if(!perkara) return toast('Isi perkara / dibeli dari');
    if(!boFoto) return toast('Gambar resit wajib');
    if(!confirm(`Hantar belanja ${RM(amaun)} (${val('#boKat')}) — ${CAWANGAN.find(c => c.id === boCaw)?.nama} ke Pentadbiran?`)) return;
    const b = $('#boHantar'); b.disabled = true; b.textContent = '⏳ Menghantar…';
    const id = `${tarikh}_${saya.id}_${Date.now().toString(36)}`;
    try{
      await setDoc(doc(K(boCaw, 'belanja_resit'), id), {foto: boFoto, olehId: saya.id, masa: Date.now()});
      await setDoc(doc(K(boCaw, 'belanja'), id), {cawangan: boCaw, tarikh, bulan: tarikh.slice(0, 7), amaun, kategori: val('#boKat'), perkara, catatan: val('#boCat'),
        oleh: saya.nama, olehId: saya.id, idStaf: saya.idStaf || '', masa: Date.now(), status: 'menunggu', resit: true});
      boFoto = ''; $('#app').dataset.sibuk = ''; toast('✅ Belanja dihantar ke Pentadbiran'); render();
    }catch(e){ b.disabled = false; b.textContent = '🪙 Hantar ke Pentadbiran'; toast('⚠ ' + (e.code || e.message)); }
  };
}

// ---------------- 🔎 REKOD: Sejarah pelanggan & 📸 Galeri gambar order (kuasa 'sejarah', ditanda Dato' / Datin) ----------------
const ctxRekod = () => ({store, fs: {collection, query, where, getDocs, doc, getDoc}, cawangan: saya.c, sorokTelefon: true, toast,
  log: (t, b) => logTindakan(t, b).catch?.(() => {})});
function viewSejarah(){
  if(!adaKuasa(saya, 'sejarah')){ tab = 'Kehadiran'; return render(); }
  $('#app').innerHTML = `<div class="card"><b style="font-size:17px">🔎 Rekod pelanggan & gambar</b>
    <p class="muted" style="margin:6px 0 12px">Baca sahaja. No. telefon pelanggan disorok (PDPA). Setiap carian direkod dalam log.</p>
    <button class="btn pri big" id="rkSejarah" style="width:100%;margin-bottom:10px">🔎 Sejarah pelanggan (no. plat / telefon)</button>
    <button class="btn emas big" id="rkGaleri" style="width:100%">📸 Galeri gambar order ikut tarikh</button></div>`;
  $('#rkSejarah').onclick = () => bukaSejarah(ctxRekod());
  $('#rkGaleri').onclick = () => bukaGaleri(ctxRekod());
}

// ---------------- KAD ID STAF ----------------
function viewID(){
  const caw = infoCaw();
  $('#app').innerHTML = `<div style="padding:8px 0 4px">${kadID({foto: fotoSaya, nama: saya.nama, idStaf: saya.idStaf, peranan: saya.peranan, cawangan: NAMA_STAF, logo: caw.logo, warna: '#14532d'})}</div>
    ${ikonKuasa(saya) ? `<div class="card" style="margin-top:14px"><b>Kuasa anda</b>${saya.mo ? '<div class="item"><span>🧾 MO — ambil order</span></div>' : ''}${KUASA.filter(x => adaKuasa(saya, x.k)).map(x => `<div class="item"><span>${x.ikon} ${esc(x.label)}</span><small>${esc(x.ket)}</small></div>`).join('')}</div>` : ''}
    <p class="muted center" style="margin-top:14px">${fotoSaya ? 'Tunjukkan kad ini jika diminta. Gambar profil ditetapkan oleh pihak pengurusan.' : 'Belum ada gambar profil. Minta pengurus ambil gambar anda di apps Akaun → Pekerja → Urus.'}</p>`;
}

// ---------------- NOTIFIKASI (semasa apps dibuka / di latar) ----------------
function bunyi(){ try{ navigator.vibrate?.([120,60,120]); const c = new (window.AudioContext||window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.value = .08; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .18); }catch(_){} }
async function maklum(tajuk, isi){
  bunyi(); toast(`${tajuk}: ${isi}`);
  if(!('Notification' in window) || Notification.permission !== 'granted') return;
  try{ const r = await navigator.serviceWorker?.getRegistration(); if(r) r.showNotification(tajuk, {body: isi, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'arahan', renotify: true}); else new Notification(tajuk, {body: isi, icon: 'icon-192.png'}); }catch(_){}
}

// ---------------- ARAHAN: tugasan & chat dengan Dato' / Datin ----------------
function langganChat(){
  stopAll(unsubChat); tugasSaya = []; mesejSaya = []; chatAwal = true;
  if(!adaKuasa(saya, 'chat')) return;
  const c = saya.c; let awalT = true, awalM = true;
  unsubChat.push(onSnapshot(query(K(c,'tugas'), where('stafId','==',saya.id)), s => {
    const lama = new Set(tugasSaya.map(t => t.id));
    tugasSaya = s.docs.map(d => ({id:d.id, ...d.data()})).sort((a,b) => (a.status === 'selesai') - (b.status === 'selesai') || (b.masaCipta||0) - (a.masaCipta||0));
    if(!awalT) tugasSaya.filter(t => !lama.has(t.id) && t.status === 'baru').forEach(t => maklum(`📋 Tugasan baru${t.keutamaan === 'segera' ? ' (SEGERA)' : ''}`, t.tajuk));
    awalT = false; renderNav(); if(tab === 'Arahan') render();
  }, onErr));
  unsubChat.push(onSnapshot(query(K(c,'mesej'), where('stafId','==',saya.id)), s => {
    const lama = new Set(mesejSaya.map(m => m.id));
    mesejSaya = s.docs.map(d => ({id:d.id, ...d.data()})).sort((a,b) => (a.masaPeranti||0) - (b.masaPeranti||0));
    if(!awalM) mesejSaya.filter(m => !lama.has(m.id) && m.dari === 'pemilik').forEach(m => maklum(`💬 ${m.nama || 'Pemilik'}`, m.teks || '📷 Gambar'));
    awalM = false; renderNav();
    if(tab === 'Arahan' && arahanSeg === 'Chat'){ tandaDibaca(); lukisChat(); } else if(tab === 'Arahan') render();
  }, onErr));
}
function tandaDibaca(){ mesejSaya.filter(m => m.dari === 'pemilik' && !m.dibaca).forEach(m => { m.dibaca = true; updateDoc(doc(K(saya.c,'mesej'), m.id), {dibaca: true}).catch(() => {}); }); renderNav(); }
const STATUS_TUGAS = {baru:['🆕 Baru','bad'], diterima:['👍 Diterima','warn'], sedang:['🔧 Sedang dibuat','warn'], selesai:['✅ Selesai','ok']};
const fMasaPenuh = ms => ms ? new Date(ms).toLocaleString('en-GB', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'}) : '';
function viewArahan(){
  const bT = tugasSaya.filter(t => t.status === 'baru').length, bM = mesejSaya.filter(m => m.dari === 'pemilik' && !m.dibaca).length;
  const notif = 'Notification' in window && Notification.permission !== 'granted';
  const seg = `<div class="seg" style="grid-template-columns:repeat(2,1fr)"><button class="${arahanSeg==='Tugas'?'on':''}" data-aseg="Tugas"><b>📋</b>Tugasan${bT ? ` (${bT})` : ''}</button><button class="${arahanSeg==='Chat'?'on':''}" data-aseg="Chat"><b>💬</b>Chat${bM ? ` (${bM})` : ''}</button></div>
    ${notif ? `<div class="notice">🔔 Hidupkan notifikasi supaya telefon berbunyi bila ada arahan baru. <button class="btn emas" id="btnNotif" style="padding:8px 12px;font-size:13px;margin-top:6px">Hidupkan notifikasi</button></div>` : ''}`;
  if(arahanSeg === 'Chat'){
    $('#app').innerHTML = `${seg}<div class="card" style="padding:10px"><div id="chatBox" style="display:flex;flex-direction:column;gap:8px;max-height:58vh;overflow-y:auto;padding:4px"></div></div>
      <div class="card" style="position:sticky;bottom:8px"><div class="row" style="flex-wrap:nowrap"><label class="btn" style="padding:12px;margin:0;cursor:pointer" title="Gambar">📷<input id="cGambar" type="file" accept="image/*" class="hidden"></label>
        <input id="cTeks" placeholder="Tulis mesej kepada Dato' / Datin…" style="margin:0;flex:1" autocomplete="off"><button class="btn pri" id="cHantar">Hantar</button></div></div>`;
    lukisChat(); tandaDibaca();
    const hantar = async (gambar = '') => {
      const teks = val('#cTeks'); if(!teks && !gambar) return;
      $('#cTeks').value = '';
      try{ await setDoc(doc(K(saya.c,'mesej')), {stafId: saya.id, dari: 'staf', nama: saya.nama, idStaf: saya.idStaf || '', teks, gambar, masa: serverTimestamp(), masaPeranti: Date.now(), dibaca: false}); }
      catch(e){ onErr(e); $('#cTeks').value = teks; }
    };
    $('#cHantar').onclick = () => hantar(); $('#cTeks').onkeydown = e => { if(e.key === 'Enter') hantar(); };
    $('#cTeks').onfocus = () => $('#app').dataset.sibuk = '1'; $('#cTeks').onblur = () => { if(!val('#cTeks')) $('#app').dataset.sibuk = ''; };
    $('#cGambar').onchange = async e => { const f = e.target.files[0]; if(!f) return; try{ hantar(await capGambar(f, null, 900, 0.65)); }catch(_){ toast('Gagal baca gambar'); } };
  } else {
    $('#app').innerHTML = `${seg}${tugasSaya.map(t => { const [lbl, kl] = STATUS_TUGAS[t.status] || [t.status, '']; return `<div class="card" style="${t.keutamaan === 'segera' && t.status !== 'selesai' ? 'border:2px solid var(--merah)' : ''}">
      <div class="between"><b style="font-size:16px">${t.keutamaan === 'segera' ? '🔴 ' : ''}${esc(t.tajuk)}</b><span class="tag ${kl}">${lbl}</span></div>
      <div class="muted">Daripada ${esc(t.oleh || 'Pemilik')}${t.kumpulanId ? ` · 👥 tugasan berkumpulan (${t.bilPenerima || ''} pekerja)` : ''} · ${fMasaPenuh(t.masaCipta)}${t.tarikhAkhir ? ` · <b style="color:var(--merah)">Sebelum ${fTarikhPendek(t.tarikhAkhir)}</b>` : ''}</div>
      ${t.isi ? `<div class="dok" style="margin-top:6px">${teksKeHtml(t.isi)}</div>` : ''}${t.gambar ? `<img class="prev" src="${t.gambar}" alt="">` : ''}
      ${t.nota ? `<div class="notice" style="background:var(--hijau2);margin-top:8px">Nota anda: ${esc(t.nota)}</div>` : ''}${t.bukti ? `<img class="prev" data-zoom="Bukti tugasan" src="${t.bukti}" alt="bukti">` : ''}
      ${t.status === 'baru' ? `<button class="btn pri big" data-tg="${t.id}|diterima">👍 TERIMA ARAHAN</button>` : t.status === 'diterima' ? `<button class="btn emas big" data-tg="${t.id}|sedang">🔧 MULA BUAT</button>` : t.status === 'sedang' ? `<button class="btn pri big" data-tgsiap="${t.id}">✅ TANDA SELESAI</button>` : ''}</div>`; }).join('') || '<div class="card muted center">Tiada tugasan. 🎉</div>'}`;
    $$('[data-tg]').forEach(b => b.onclick = async () => { const [id, st] = b.dataset.tg.split('|'); b.disabled = true;
      try{ await updateDoc(doc(K(saya.c,'tugas'), id), {status: st, masaStatus: Date.now()}); }catch(e){ b.disabled = false; onErr(e); } });
    $$('[data-tgsiap]').forEach(b => b.onclick = () => siapTugas(tugasSaya.find(t => t.id === b.dataset.tgsiap)));
  }
  $$('[data-aseg]').forEach(b => b.onclick = () => { arahanSeg = b.dataset.aseg; $('#app').dataset.sibuk = ''; render(); });
  if($('#btnNotif')) $('#btnNotif').onclick = async () => { try{ const r = await Notification.requestPermission(); toast(r === 'granted' ? '🔔 Notifikasi dihidupkan' : 'Notifikasi tidak dibenarkan — buka tetapan telefon'); }catch(_){} render(); };
}
function lukisChat(){
  const box = $('#chatBox'); if(!box) return;
  box.innerHTML = mesejSaya.map(m => { const saya_ = m.dari === 'staf';
    return `<div style="align-self:${saya_ ? 'flex-end' : 'flex-start'};max-width:82%;background:${saya_ ? 'var(--hijau)' : '#f1f5f9'};color:${saya_ ? '#fff' : '#0f172a'};border-radius:14px;padding:8px 11px">
      ${saya_ ? '' : `<b style="font-size:12px;color:var(--hijau)">${esc(m.nama || 'Pemilik')}${m.kumpulanId ? ` · 👥 kepada ${m.bilPenerima || ''} pekerja` : ''}</b><br>`}${m.teks ? esc(m.teks).replace(/\n/g,'<br>') : ''}${m.gambar ? `<img src="${m.gambar}" data-zoom="Gambar chat" style="width:100%;border-radius:10px;margin-top:4px;cursor:zoom-in">` : ''}
      <div style="font-size:10px;opacity:.7;text-align:right;margin-top:2px">${fMasaPenuh(m.masaPeranti)}${saya_ && m.dibaca ? ' · ✓✓' : ''}</div></div>`; }).join('') || '<p class="muted center">Mulakan perbualan dengan Dato\' / Datin.</p>';
  box.scrollTop = box.scrollHeight;
}
function siapTugas(t){
  if(!t) return;
  $('#app').dataset.sibuk = '1'; let bukti = '';
  $('#app').innerHTML = `<div class="card"><h3>✅ Selesai: ${esc(t.tajuk)}</h3>
    <label>Nota kepada Dato' / Datin (pilihan)</label><textarea id="tgNota" rows="3" placeholder="cth: sudah dicuci & disusun"></textarea>
    <label>Gambar bukti (pilihan)</label><input id="tgBukti" type="file" accept="image/*" capture="environment"><img id="tgPrev" class="prev hidden">
    <button class="btn pri big" id="tgSimpan">HANTAR — TUGASAN SELESAI</button><button class="btn big" id="tgBatal" style="margin-top:8px">Batal</button></div>`;
  $('#tgBukti').onchange = async e => { const f = e.target.files[0]; if(!f) return; try{ bukti = await capGambar(f, [`SELESAI ${new Date().toLocaleString('en-GB')}`, `${saya.idStaf} ${saya.nama}`], 900, 0.62); $('#tgPrev').src = bukti; $('#tgPrev').classList.remove('hidden'); }catch(_){ toast('Gagal baca gambar'); } };
  $('#tgBatal').onclick = () => { $('#app').dataset.sibuk = ''; render(); };
  $('#tgSimpan').onclick = async () => { $('#tgSimpan').disabled = true;
    try{ await updateDoc(doc(K(saya.c,'tugas'), t.id), {status:'selesai', nota: val('#tgNota'), bukti, masaStatus: Date.now()}); $('#app').dataset.sibuk = ''; toast('✅ Dilaporkan selesai'); render(); }
    catch(e){ $('#tgSimpan').disabled = false; onErr(e); } };
}

// ---------------- PENGELOLA: kuasa yang diberi oleh Dato' / Datin ----------------
const tanda = () => ({olehId: saya.id, olehCaw: saya.c});
// 🛡 Peserta Lion Crew (aktif, PBSL / CSI) & modul Lion Parol / CHECKERS (parol-lib.js)
const pesertaAktif = () => (stafSemua[PUSAT] || []).filter(x => x.aktif !== false && pesertaCrew(x)).sort((a,b) => String(a.idStaf||'').localeCompare(String(b.idStaf||'')));
const PR = modulParol({store, saya: () => saya, peserta: pesertaAktif, esc, toast, sahkanPin: (...a) => sahkanPin(...a), capGambar, hariIni, rerender: () => { if(saya && (['Parol','CHECKERS','OBB','Crew'].includes(tab) || (PAROL && NAV_PAROL[tab]))){ renderNav(); render(); } else if(saya) renderNav(); }, log: (...a) => logTindakan(...a), CAWANGAN, K, PUSAT,
  mod: CREW ? 'crew' : PAROL ? 'parol' : 'pekerja', akaunPantau: PAROL && dariAkaun, hariOperasi: () => hariOperasi(), LS: (c, n) => LS(c, n), htmlSlipGaji, bahagianDapur, idDapurSah, fBulanGaji, jumlahGaji, tambahHari, fTarikhPendek,
  namaSyif: k => { const x = syifDari(tetapan, k); return x ? `${x.nama}${x.mula ? ' ' + x.mula + '–' + x.tamat : ''}` : k; }});
const logTindakan = (tindakan, butiran = '') => setDoc(doc(K(saya.c,'log')), {perantiId: perantiSaya().id, stafId: saya.id, idStaf: saya.idStaf || '', nama: saya.nama, tindakan, butiran, tarikh: hariIni(), bulan: hariIni().slice(0,7), sumber: CREW ? 'lion-crew' : PAROL ? 'lion-parol' : 'apps-pekerja', masa: serverTimestamp(), ...tanda()}).catch(console.error);
const modulPG = modulPengurusan({store, fs:{collection, doc, query, where, onSnapshot, getDoc, getDocs, setDoc, updateDoc, serverTimestamp},
  cawangan: () => saya.c, pengguna: () => `${saya.nama} (${saya.idStaf || ''})`, esc, RM, toast, refresh: () => { if(tab === 'Pengelola' && ['Kehadiran','Permohonan','Roster'].includes(pgSeg)) render(); },
  bolehLulus: m => bolehLulusPG(m),
  // 💰 / ⏱ Manager: had advance sebulan, pinda jam 7 hari terakhir (bukan diri sendiri), setiap tindakan disahkan dengan PIN
  hadAdvance: HAD_ADVANCE_BULAN, sahkanPin: sahkanPinPG,
  bolehPinda: (id, t) => adaKuasa(saya,'pindaJam') && id !== saya.id && t <= hariIni() && t >= tambahHari(hariIni(), -HARI_PINDA),
  tanda, log: logTindakan});
function bolehLulusPG(m){
  if(m.jenis === 'advance') return adaKuasa(saya,'advance') && m.stafId !== saya.id;
  if(m.jenis === 'ot' && m.stafId === saya.id) return false;   // OT sendiri diluluskan orang lain
  return MOHON_BUKAN_WANG.includes(m.jenis) && (m.jenis === 'tukar' ? adaKuasa(saya,'roster') : adaKuasa(saya,'lulus'));
}
// 🔒 Sahkan tindakan dengan PIN sendiri (akaun Apps Pekerja dikongsi)
function sahkanPinPG(apa){
  return new Promise(res => {
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.6);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
    ov.innerHTML = `<div class="card" style="max-width:340px;width:100%;margin:0"><h3 style="margin-top:0">🔒 Sahkan dengan PIN</h3><div class="muted" style="margin-bottom:8px">${esc(apa || '')}</div>
      <label>PIN ${esc(saya.nama)}</label><input id="spPin" type="password" inputmode="numeric" maxlength="6" autocomplete="off">
      <div class="grid2" style="margin-top:10px"><button class="btn" id="spBatal">Batal</button><button class="btn pri" id="spOk">Sahkan</button></div></div>`;
    document.body.appendChild(ov);
    const tamat = v => { ov.remove(); res(v); };
    ov.querySelector('#spBatal').onclick = () => tamat(false);
    const ok = async () => { const p = ov.querySelector('#spPin').value; if(await hashPin(saya.id, p) !== saya.pinHash){ toast('PIN salah'); ov.querySelector('#spPin').value = ''; return; } tamat(true); };
    ov.querySelector('#spOk').onclick = ok; ov.querySelector('#spPin').onkeydown = e => { if(e.key === 'Enter') ok(); };
    setTimeout(() => ov.querySelector('#spPin').focus(), 50);
  });
}
let pgMula = false;
const pgBadge = () => pgMula ? modulPG.st.menunggu.filter(bolehLulusPG).length : 0;
function segPengelola(){
  return [(adaKuasa(saya,'hadir') || adaKuasa(saya,'pindaJam')) && 'Kehadiran', (adaKuasa(saya,'lulus') || adaKuasa(saya,'roster') || adaKuasa(saya,'advance')) && 'Permohonan', adaKuasa(saya,'roster') && 'Roster', adaKuasa(saya,'hadir') && 'Duty', adaKuasa(saya,'info') && 'Info', adaKuasa(saya,'promosi') && 'Promosi'].filter(Boolean);
}
function viewPengelola(){
  const segs = segPengelola();
  if(!segs.includes(pgSeg)) pgSeg = segs[0];
  if(!pgMula && segs.some(x => ['Kehadiran','Permohonan','Roster'].includes(x))){ pgMula = true; modulPG.mula(); }
  const atas = `<div class="card" style="padding:10px 14px"><b>🛠 Pengelola</b> <span class="muted">— kuasa diberi oleh Dato' / Datin. Setiap perubahan direkod.</span></div>
    <div class="seg" style="grid-template-columns:repeat(${segs.length},1fr)">${segs.map(x => `<button class="${x===pgSeg?'on':''}" data-pgseg="${x}" style="font-size:12px"><b>${({Kehadiran:'👀',Permohonan:'✅',Roster:'📅',Duty:'📋',Info:'📢',Promosi:'🎁'})[x]}</b>${x}${x === 'Permohonan' && pgBadge() ? ` (${pgBadge()})` : ''}</button>`).join('')}</div>`;
  if(['Kehadiran','Permohonan','Roster'].includes(pgSeg)){
    $('#app').innerHTML = atas + `<div>${modulPG.html(pgSeg, [])}</div>` + (pgSeg === 'Permohonan' ? `<p class="muted center">${adaKuasa(saya,'advance') ? `💰 Advance: had RM${HAD_ADVANCE_BULAN} sebulan bagi setiap pekerja — lebih had & claim diluluskan oleh Dato' / Datin.` : 'Advance & claim hanya diluluskan oleh Dato\' / Datin.'}</p>` : '') + (pgSeg === 'Kehadiran' && adaKuasa(saya,'pindaJam') ? `<p class="muted center">⏱ Pinda jam: ${HARI_PINDA} hari terakhir, bukan jam sendiri, sebab wajib & sahkan PIN.</p>` : '');
    modulPG.pasang(m => { pgSeg = m; render(); });
  } else if(pgSeg === 'Duty'){
    if(!MDP.st.D && !MDP.mulaD){ MDP.mulaD = true; MDP.mula(); }
    $('#app').innerHTML = atas + MDP.html(); MDP.pasang();
  } else if(pgSeg === 'Info') viewPGInfo(atas);
  else if(pgSeg === 'Promosi') viewPGPromosi(atas);
  $$('[data-pgseg]').forEach(b => b.onclick = () => { pgSeg = b.dataset.pgseg; $('#app').dataset.sibuk = ''; render(); });
}
function viewPGInfo(atas){
  if(!unsubSaya.infoSemua) unsubSaya.push(unsubSaya.infoSemua = onSnapshot(K(saya.c,'info'), s => { infoSemua = s.docs.map(d => ({id:d.id, ...d.data()})); if(tab === 'Pengelola' && pgSeg === 'Info') render(); }, onErr));
  const l = [...infoSemua].sort((a,b) => (a.jenis||'').localeCompare(b.jenis||'') || (b.tarikh||'').localeCompare(a.tarikh||''));
  $('#app').innerHTML = atas + `<button class="btn pri big" id="pgInfoBaru">+ Memo / peraturan / SOP baru</button>
    <div class="card" style="margin-top:12px">${l.map(x => `<div class="item"><div><b>${JENIS_INFO[x.jenis]?.ikon || ''} ${esc(x.tajuk)}</b><small>${esc(JENIS_INFO[x.jenis]?.label || x.jenis)} · ${x.tarikh || ''}${x.aktif === false ? ' · disembunyi' : ''}</small></div><button class="btn" data-pginfo="${x.id}" style="padding:8px 12px;font-size:13px">Ubah</button></div>`).join('') || '<p class="muted">Tiada.</p>'}</div>`;
  $('#pgInfoBaru').onclick = () => borangPGInfo(null);
  $$('[data-pginfo]').forEach(b => b.onclick = () => borangPGInfo(infoSemua.find(x => x.id === b.dataset.pginfo)));
}
function borangPGInfo(x){
  $('#app').dataset.sibuk = '1'; window.scrollTo(0,0); let gambar = x?.gambar || '';
  $('#app').innerHTML = `<div class="card"><h3>📢 ${x ? 'Ubah' : 'Baru'}</h3>
    <label>Jenis</label><select id="iJenis">${Object.entries(JENIS_INFO).map(([k,v]) => `<option value="${k}" ${k === (x?.jenis || 'memo') ? 'selected' : ''}>${v.ikon} ${v.label}</option>`).join('')}</select>
    <label>Tajuk</label><input id="iTajuk" value="${esc(x?.tajuk || '')}">
    <div class="grid2"><div><label>Tarikh</label><input id="iTarikh" type="date" value="${esc(x?.tarikh || hariIni())}"></div><div><label>Susunan (bab)</label><input id="iSusun" type="number" value="${x?.susunan ?? ''}"></div></div>
    <label>Isi</label><textarea id="iIsi" rows="8" placeholder="# Tajuk kecil&#10;- senarai&#10;**tebal**">${esc(x?.isi || '')}</textarea>
    <label>Gambar (pilihan)</label><input id="iGambar" type="file" accept="image/*"><img id="iPrev" class="prev ${gambar ? '' : 'hidden'}" src="${gambar}">
    <label class="chk"><input type="checkbox" id="iPenting" ${x?.penting ? 'checked' : ''}> ❗ Penting (memo)</label>
    <label class="chk"><input type="checkbox" id="iAktif" ${x?.aktif === false ? '' : 'checked'}> Papar kepada pekerja</label>
    <button class="btn pri big" id="iSimpan">SIMPAN</button><button class="btn big" id="iBatal" style="margin-top:8px">Batal</button></div>`;
  $('#iGambar').onchange = async e => { const f = e.target.files[0]; if(!f) return; try{ gambar = await capGambar(f, null, 1000, 0.68); $('#iPrev').src = gambar; $('#iPrev').classList.remove('hidden'); }catch(_){ toast('Gagal baca gambar'); } };
  $('#iBatal').onclick = () => { $('#app').dataset.sibuk = ''; render(); };
  $('#iSimpan').onclick = async () => {
    const d = {jenis: val('#iJenis'), tajuk: val('#iTajuk'), isi: $('#iIsi').value.trim(), tarikh: val('#iTarikh') || hariIni(), susunan: parseInt(val('#iSusun')) || 0, penting: $('#iPenting').checked, aktif: $('#iAktif').checked, gambar, oleh: saya.nama, dikemaskini: Date.now(), ...tanda()};
    if(!d.tajuk) return toast('Sila isi tajuk'); if(!d.isi && !gambar) return toast('Sila isi kandungan');
    $('#iSimpan').disabled = true;
    try{ await setDoc(x ? doc(K(saya.c,'info'), x.id) : doc(K(saya.c,'info')), d); logTindakan(`${x ? 'Ubah' : 'Tambah'} ${JENIS_INFO[d.jenis].label}`, d.tajuk); $('#app').dataset.sibuk = ''; toast('✅ Disimpan'); render(); }
    catch(e){ $('#iSimpan').disabled = false; onErr(e); }
  };
}
function viewPGPromosi(atas){
  if(!unsubPromo) unsubPromo = onSnapshot(collection(store, 'promosi'), s => { promoSemua = s.docs.map(d => ({id:d.id, ...d.data()})).sort((a,b) => (a.susunan||0) - (b.susunan||0)); if(tab === 'Pengelola' && pgSeg === 'Promosi') render(); }, onErr);
  $('#app').innerHTML = atas + `<button class="btn pri big" id="pgPrBaru">+ Promosi / iklan baru</button>
    <div class="card" style="margin-top:12px">${(promoSemua || []).map(p => `<div class="item"><div style="display:flex;gap:8px">${p.gambar ? `<img src="${p.gambar}" style="width:70px;height:46px;object-fit:cover;border-radius:8px">` : ''}<div><b>${esc(p.tajuk)}</b><small>${p.jenis === 'iklan' ? 'Iklan' : 'Promosi'} · ${p.mula || '—'} → ${p.tamat || 'tiada tamat'}${p.aktif === false ? ' · tidak aktif' : ''}</small></div></div><button class="btn" data-pgpr="${p.id}" style="padding:8px 12px;font-size:13px">Ubah</button></div>`).join('') || '<p class="muted">Belum ada promosi.</p>'}</div>`;
  $('#pgPrBaru').onclick = () => borangPGPromosi(null);
  $$('[data-pgpr]').forEach(b => b.onclick = () => borangPGPromosi(promoSemua.find(x => x.id === b.dataset.pgpr)));
}
function borangPGPromosi(p){
  $('#app').dataset.sibuk = '1'; window.scrollTo(0,0); p = p || {jenis:'promosi', aktif:true, cawangan:'semua', mula: hariIni(), susunan: (promoSemua?.length || 0) + 1, _baru:true}; let gambar = p.gambar || '';
  $('#app').innerHTML = `<div class="card"><h3>🎁 ${p._baru ? 'Promosi baru' : 'Ubah promosi'}</h3>
    <div class="grid2"><div><label>Jenis</label><select id="prJenis"><option value="promosi">Promosi</option><option value="iklan" ${p.jenis==='iklan'?'selected':''}>Iklan</option></select></div>
      <div><label>Cawangan</label><select id="prCaw"><option value="semua">Semua</option><option value="mama-lion" ${p.cawangan==='mama-lion'?'selected':''}>Mama Lion</option><option value="lion-king" ${p.cawangan==='lion-king'?'selected':''}>Lion King</option></select></div></div>
    <label>Tajuk</label><input id="prTajuk" value="${esc(p.tajuk||'')}" placeholder="cth: Diskaun 20% Safari Premium">
    <label>Keterangan</label><textarea id="prKet" rows="3">${esc(p.ket||'')}</textarea>
    <label>Gambar / banner (16:9)</label><input id="prGambar" type="file" accept="image/*"><img id="prPrev" class="prev ${gambar ? '' : 'hidden'}" src="${gambar}">
    <div class="grid2"><div><label>Mula</label><input id="prMula" type="date" value="${esc(p.mula||'')}"></div><div><label>Tamat</label><input id="prTamat" type="date" value="${esc(p.tamat||'')}"></div>
      <div><label>Teks butang</label><input id="prBtn" value="${esc(p.butangTeks||'')}" placeholder="cth: Tempah sekarang"></div><div><label>Pautan butang</label><input id="prUrl" value="${esc(p.butangUrl||'')}" placeholder="https://wa.me/60..."></div>
      <div><label>Susunan</label><input id="prSusun" type="number" value="${p.susunan||1}"></div></div>
    <label class="chk"><input type="checkbox" id="prAktif" ${p.aktif!==false?'checked':''}> Aktif (dipapar dalam Apps Pelanggan)</label>
    <button class="btn pri big" id="prSimpan">SIMPAN</button><button class="btn big" id="prBatal" style="margin-top:8px">Batal</button></div>`;
  $('#prGambar').onchange = async e => { const f = e.target.files[0]; if(!f) return; try{ gambar = /^image\/(gif|webp)$/.test(f.type) ? await bacaGambarPromo(f) : await capGambar(f, null, 1200, 0.72); $('#prPrev').src = gambar; $('#prPrev').classList.remove('hidden'); }catch(er){ e.target.value = ''; toast(er?.message || 'Gagal baca gambar'); } };
  $('#prBatal').onclick = () => { $('#app').dataset.sibuk = ''; render(); };
  $('#prSimpan').onclick = async () => {
    const d = {jenis: val('#prJenis'), cawangan: val('#prCaw'), tajuk: val('#prTajuk'), ket: val('#prKet'), gambar, mula: val('#prMula'), tamat: val('#prTamat'),
      butangTeks: val('#prBtn'), butangUrl: val('#prUrl'), susunan: parseInt(val('#prSusun')) || 1, aktif: $('#prAktif').checked, dikemaskiniOleh: `${saya.nama} (${saya.idStaf || ''})`, dikemaskini: Date.now(), ...tanda()};
    if(!d.tajuk) return toast('Sila isi tajuk');
    if(d.butangUrl && !/^https:\/\//.test(d.butangUrl)) return toast('Pautan mesti bermula dengan https://');
    $('#prSimpan').disabled = true;
    try{ await setDoc(p._baru ? doc(collection(store, 'promosi')) : doc(store, 'promosi', p.id), d, {merge: true}); logTindakan(`${p._baru ? 'Tambah' : 'Ubah'} promosi`, d.tajuk); $('#app').dataset.sibuk = ''; toast('✅ Promosi disimpan'); render(); }
    catch(e){ $('#prSimpan').disabled = false; onErr(e); }
  };
}

// ---------------- TUTUP KAUNTER (kuasa 🔐 Tutup / 🧮 Semak) ----------------
document.head.insertAdjacentHTML('beforeend', `<style>${CSS_TUTUP}</style>`);
let tutupMenunggu = [], unsubTutup = [];
const MTP = modulTutup({store, fs:{collection, doc, query, where, getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot, serverTimestamp},
  cawangan: () => cawO, pengguna: () => `${saya?.nama || ''} (${saya?.idStaf || ''})`, tanda: () => ({olehId: saya.id, olehCaw: saya.c}), toast, capGambar, mod: 'foto',
  get bolehSemak(){ return adaKuasa(saya, 'semak'); }, refresh: () => { if(tab === 'Tutup' && !$('#app').dataset.sibuk) render(); }});
function langganTutup(){
  unsubTutup.forEach(f => f()); unsubTutup = []; tutupMenunggu = [];
  if(!saya || !adaKuasa(saya, 'semak')) return;
  for(const c of CAW.map(x => x.id)) unsubTutup.push(onSnapshot(query(LS(c, 'tutup'), where('status', '==', 'dihantar')), s => {
    tutupMenunggu = [...tutupMenunggu.filter(x => x.c !== c), ...s.docs.map(d => ({c, ...d.data()}))].sort((a,b) => a.tarikh.localeCompare(b.tarikh));
    renderNav(); if(tab === 'Tutup' && !$('#app').dataset.sibuk) render(); }, () => {}));
}
// ---------- Amaran kaunter belum ditutup (Supervisor / Manager / kuasa 🔐 / 🧮) ----------
let tutupPK = {}, unsubTPK = [], hariTPK = '', maklumTPK = {};
const kelmarinPK = () => tambahHari(hariOperasi(), -1);
const ditutupPK = r => ['dihantar', 'disahkan'].includes(r?.status);
const perluAmaranTutup = () => !CREW && !PAROL && saya && (adaKuasa(saya, 'tutup') || adaKuasa(saya, 'semak') || ['Supervisor', 'Manager', 'Admin'].includes(saya.peranan));
function langganTutupPK(){
  unsubTPK.forEach(f => f()); unsubTPK = []; tutupPK = {}; hariTPK = hariOperasi(); kemasBannerPK();
  if(!perluAmaranTutup()) return;
  const t = hariTPK, k = kelmarinPK();
  CAW.forEach(c => { const x = tutupPK[c.id] = {kini: null, semalam: null, jualanSemalam: true, jualanKini: true};
    unsubTPK.push(onSnapshot(query(LS(c.id, 'order'), where('tarikh', '==', t)), r => { x.jualanKini = r.docs.some(d => d.data().status !== 'Batal'); kemasBannerPK(); }, () => {}));
    unsubTPK.push(onSnapshot(doc(LS(c.id, 'tutup'), t), s => { x.kini = s.exists() ? s.data() : null; kemasBannerPK(); }, () => {}));
    unsubTPK.push(onSnapshot(doc(LS(c.id, 'tutup'), k), s => { x.semalam = s.exists() ? s.data() : null; kemasBannerPK(); }, () => {}));
    getDocs(query(LS(c.id, 'order'), where('tarikhBayar', '==', k))).then(r => { x.jualanSemalam = r.docs.some(d => d.data().status !== 'Batal'); kemasBannerPK(); }).catch(() => {});
  });
}
function senaraiAmaranPK(){
  const L = [], d = new Date(), malam = lepasTengahMalam() || (d.getHours() === 23 && d.getMinutes() >= 30);
  CAW.forEach(c => { const x = tutupPK[c.id]; if(!x) return;
    if(x.jualanSemalam && !ditutupPK(x.semalam)) L.push({teruk: true, teks: `${c.nama} ${fTarikhPendek(kelmarinPK())}: kaunter belum ditutup`});
    if(malam && x.jualanKini && !ditutupPK(x.kini)) L.push({teruk: lepasTengahMalam(), teks: `${c.nama}: ${lepasTengahMalam() ? 'sudah lepas 12 malam — kaunter belum ditutup' : 'waktu tutup kaunter — mula proses tutup'}`});
  });
  return L;
}
function kemasBannerPK(){
  const el = $('#bannerTutupPK'); if(!el) return;
  const L = perluAmaranTutup() ? senaraiAmaranPK() : [], ada = TABS().some(([t]) => t === 'Tutup');
  const h = L.length ? `<div class="card" style="margin:10px 12px 0;border:2px solid ${L.some(x => x.teruk) ? '#dc2626' : '#d97706'};background:${L.some(x => x.teruk) ? '#fef2f2' : '#fffbeb'}">${L.map(x => `<div>${x.teruk ? '🔴' : '🟠'} ${esc(x.teks)}</div>`).join('')}${ada ? '<button class="btn small" id="keTutupPK" style="margin-top:6px">🔐 Pergi ke Tutup</button>' : ''}</div>` : '';
  if(el._h !== h){ el._h = h; el.innerHTML = h; const b = $('#keTutupPK'); if(b) b.onclick = () => { tab = 'Tutup'; render(); }; }
}
setInterval(() => {
  if(!saya) return;
  if(hariIni() !== hariLanggan){ langganHariIni(); render(); }   // 🕛 hari baharu: butang PUNCH IN semula
  if(hariOperasi() !== hariTPK) langganTutupPK();
  kemasBannerPK();
  senaraiAmaranPK().filter(x => x.teruk).forEach(x => { const kk = x.teks + hariTPK + (lepasTengahMalam() ? 'm' : ''); if(!maklumTPK[kk]){ maklumTPK[kk] = 1; maklum('📋 Kaunter belum ditutup', x.teks); } });
}, 30000);
const MDP = modulDuty({store, fs:{collection, doc, query, where, getDoc, getDocs, setDoc, onSnapshot}, pengguna: () => `${saya?.nama || ''} (${saya?.idStaf || ''})`,
  tanda: () => ({olehId: saya.id, olehCaw: saya.c}), toast, bolehSahkan: false, refresh: () => { if(tab === 'Pengelola' && pgSeg === 'Duty' && !$('#app').dataset.sibuk) render(); }});
function viewTutup(){
  if(MTP.st.c !== cawO) MTP.mula();
  const pending = tutupMenunggu.length ? `<div class="card"><h3 style="margin-top:0">🧮 Menunggu semakan (${tutupMenunggu.length})</h3>${tutupMenunggu.map(r => `<button class="btn" style="width:100%;margin:4px 0;text-align:left" data-tsemak="${r.c}|${r.tarikh}">${esc(namaCaw(r.c))} · ${esc(r.tarikh)} · RM ${(r.laporan?.jumlah || 0).toFixed(2)} · ${esc(r.ditutupOleh || '')}</button>`).join('')}</div>` : '';
  $('#app').innerHTML = pilihCawHtml() + pending + MTP.html();
  pasangPilihCaw(); MTP.pasang();
  $$('[data-tsemak]').forEach(b => b.onclick = () => { const [c, t] = b.dataset.tsemak.split('|'); cawODipilih = true; setCawO(c); MTP.mula(t); });
}

// ---------------- URUS PEKERJA (kuasa 👥) ----------------
// Maklumat asas sahaja: gaji, IC, bank & kuasa kekal di Apps Pentadbiran (Dato' / Datin)
const PERANAN_URUS = ['Pekerja','Sales','Cashier','Supervisor'];
let cariPK = '';
const semuaStaf = () => (stafSemua[PUSAT] || []).slice().sort((a,b) => (b.aktif!==false) - (a.aktif!==false) || String(a.idStaf||'zz').localeCompare(String(b.idStaf||'zz')));
function idBaruStaf(a){ const n = Math.max(0, ...semuaStaf().map(x => { const m = String(x.idStaf||'').match(new RegExp('^' + a + '-?(\\d+)$', 'i')); return m ? +m[1] : 0; })); return a + pad(n + 1, 3); }
function viewPekerja(){
  const q = cariPK.toLowerCase(), l = semuaStaf().filter(x => !q || `${x.nama} ${x.idStaf} ${x.peranan}`.toLowerCase().includes(q));
  $('#app').innerHTML = `<div class="card"><div class="between"><h3 style="margin:0">👥 Pekerja (${semuaStaf().filter(x => x.aktif !== false).length} aktif)</h3><button class="btn pri" id="pkBaru">+ Pekerja baru</button></div>
    <input id="pkCari" placeholder="Cari nama / ID" value="${esc(cariPK)}" style="margin-top:10px"><p class="muted" style="margin:6px 0 0">Gaji, IC, bank & kuasa diurus oleh Dato' / Datin dalam Apps Pentadbiran.</p></div>
    ${l.map(x => `<div class="card" style="display:flex;gap:10px;align-items:center;${x.aktif === false ? 'opacity:.55' : ''}"><div style="flex:1"><b>${esc(x.idStaf || '—')}</b> · ${esc(x.nama)} ${ikonKuasa(x)}<br>
      <small class="muted">${esc(x.peranan || 'Pekerja')} · ${esc(JENIS_PEKERJA[x.jenisPekerja]?.label || 'Jenis belum ditetapkan')}${x.telefon ? ' · ' + esc(x.telefon) : ''}${x.aktif === false ? ' · TIDAK AKTIF' : ''}</small></div>
      ${PERANAN_URUS.includes(x.peranan || 'Pekerja') && x.id !== saya.id ? `<button class="btn" data-pkubah="${x.id}">Ubah</button>` : '<small class="muted">Akaun</small>'}</div>`).join('') || '<div class="card muted center">Tiada pekerja</div>'}`;
  $('#pkCari').oninput = e => { cariPK = e.target.value; const pos = e.target.selectionStart; viewPekerja(); const i = $('#pkCari'); i.focus(); i.setSelectionRange(pos, pos); };
  $('#pkBaru').onclick = () => borangPekerja(null);
  $$('[data-pkubah]').forEach(b => b.onclick = () => borangPekerja(semuaStaf().find(x => x.id === b.dataset.pkubah)));
}
function borangPekerja(p){
  $('#app').dataset.sibuk = '1'; window.scrollTo(0,0);
  const awal = (p?.idStaf || '').match(/^[A-Z]+/)?.[0] || 'ML';
  $('#app').innerHTML = `<div class="card"><div class="between"><h3 style="margin:0">${p ? 'Ubah ' + esc(p.idStaf || '') : '+ Pekerja baru'}</h3><button class="btn" id="fpBatal" style="padding:8px 12px">✕</button></div>
    <label>Nama penuh</label><input id="fpNama" value="${esc(p?.nama || '')}">
    <div class="grid2"><div><label>ID staf</label><input id="fpId" value="${esc(p?.idStaf || idBaruStaf(awal))}" style="text-transform:uppercase"></div>
      <div><label>Peranan (kaunter)</label><select id="fpPeranan">${PERANAN_URUS.map(r => `<option ${r === (p?.peranan || 'Pekerja') ? 'selected' : ''}>${r}</option>`).join('')}</select></div></div>
    <div class="grid2"><div><label>Telefon</label><input id="fpTel" inputmode="tel" value="${esc(p?.telefon || '')}"></div><div><label>Jawatan</label><input id="fpJaw" value="${esc(p?.jawatan || '')}" placeholder="cth Washer"></div></div>
    <div class="grid2"><div><label>Jenis pekerja</label><select id="fpJenis">${Object.entries(JENIS_PEKERJA).map(([k,v]) => `<option value="${k}" ${k === (p?.jenisPekerja || 'tetap') ? 'selected' : ''}>${v.ikon} ${v.label}</option>`).join('')}</select></div>
      <div><label>Tarikh mula</label><input id="fpMula" type="date" value="${esc(p?.tarikhMula || hariIni())}"></div></div>
    <label>${p ? 'PIN baru (kosongkan jika tidak tukar)' : 'PIN 4–6 digit'}</label><input id="fpPin" inputmode="numeric" maxlength="6" placeholder="${p ? '••••' : 'cth 1234'}">
    <label style="display:flex;align-items:center;font-weight:400;gap:8px;margin-top:12px"><input type="checkbox" id="fpBebas" style="width:22px;height:22px;margin:0;flex:none" ${p?.punchBebas ? 'checked' : ''}> Punch bebas (selfie sahaja, tanpa QR stesen) — pengurusan sahaja</label>
    ${p ? `<label style="display:flex;align-items:center;font-weight:400;gap:8px"><input type="checkbox" id="fpAktif" style="width:22px;height:22px;margin:0;flex:none" ${p.aktif !== false ? 'checked' : ''}> Aktif (buang tanda jika berhenti kerja)</label>` : ''}
    <p class="muted">Gaji pokok / kadar sejam, IC, bank & kuasa akan diisi oleh Dato' / Datin dalam Apps Pentadbiran.</p>
    <button class="btn pri big" id="fpSimpan">💾 Simpan</button></div>`;
  $('#fpBatal').onclick = () => { $('#app').dataset.sibuk = ''; render(); };
  $('#fpSimpan').onclick = async () => {
    const nama = val('#fpNama'), idStaf = val('#fpId').toUpperCase().replace(/\s+/g,''), pin = val('#fpPin');
    if(!nama) return toast('Sila isi nama'); if(!idStaf) return toast('Sila isi ID staf');
    if(semuaStaf().some(x => x.id !== p?.id && String(x.idStaf||'').toUpperCase() === idStaf)) return toast(`ID ${idStaf} sudah digunakan`);
    if((!p || pin) && !/^\d{4,6}$/.test(pin)) return toast('PIN mesti 4–6 digit');
    const ref = p ? doc(store, 'lionsafari', PUSAT, 'staf', p.id) : doc(collection(store, 'lionsafari', PUSAT, 'staf'));
    const d = {nama, idStaf, peranan: val('#fpPeranan'), telefon: val('#fpTel'), jawatan: val('#fpJaw'), jenisPekerja: val('#fpJenis'), tarikhMula: val('#fpMula'),
      punchBebas: $('#fpBebas').checked, aktif: p ? $('#fpAktif').checked : true, dikemaskiniOleh: `${saya.nama} (${saya.idStaf})`, ...tanda()};
    if(pin) d.pinHash = await hashPin(ref.id, pin);
    if(!p){ d.mo = false; d.kuasa = {}; d.dicipta = serverTimestamp(); }
    $('#fpSimpan').disabled = true;
    try{
      await (p ? updateDoc(ref, d) : setDoc(ref, d));
      logTindakan(p ? 'Ubah pekerja' : 'Daftar pekerja', `${idStaf} ${nama}${pin ? ' (PIN baru)' : ''}${p && p.aktif !== false && !d.aktif ? ' — dinyahaktif' : ''}`);
      $('#app').innerHTML = `<div class="card center"><h3>✅ ${esc(idStaf)} ${esc(nama)} disimpan</h3>${pin ? `<p>Beri kepada pekerja:<br><b style="font-size:20px">ID ${esc(idStaf)} · PIN ${esc(pin)}</b></p>` : ''}<p class="muted">Dato' / Datin akan dimaklumkan melalui Log Pengelola untuk isi gaji & maklumat lain.</p><button class="btn pri big" id="fpOk">OK</button></div>`;
      $('#fpOk').onclick = () => { $('#app').dataset.sibuk = ''; render(); };
    }catch(e){ $('#fpSimpan').disabled = false; onErr(e); }
  };
}

// ---------------- QUEUE & BAYARAN (kuasa 💳 Kaunter) ----------------
const KT = kaunter({store, fs:{collection, doc, query, where, getDoc, getDocs, setDoc, updateDoc, deleteDoc, runTransaction, serverTimestamp},
  pengguna: () => `${saya?.nama || ''} (${saya?.idStaf || ''})`, tanda: () => ({olehId: saya.id, olehCaw: saya.c})});
const STATUS_Q = ['Menunggu','Cuci','Kering','QC','Siap'];
function muatOG(){
  $$('[data-ogq]').forEach(im => { const [id, j] = im.dataset.ogq.split('|');
    const pasang = () => { const g = OGq[id]?.[j]; if(g) im.src = g; };
    if(OGq[id] === undefined){ OGq[id] = null; getDoc(doc(LS(cawO,'order_gambar'), id)).then(x => { OGq[id] = x.exists() ? x.data() : {}; $$(`[data-ogq^="${id}|"]`).forEach(e => { const g = OGq[id][e.dataset.ogq.split('|')[1]]; if(g) e.src = g; }); }).catch(() => { OGq[id] = {}; }); }
    else pasang();
    im.onclick = () => { const g = OGq[id] || {}, l = [g.plat, g.emblem, ...(g.calar||[])].filter(Boolean); if(!l.length) return toast('Tiada gambar'); const o = aktifQ.find(x => x.id === id); bukaPaparan(l, {tajuk: `📸 ${o?.plat || 'Kenderaan'}`, nama: `Kenderaan-${(o?.plat || id).replace(/\s/g,'')}`, mula: j === 'emblem' ? 1 : 0}); };
  });
}
// 🎟 Diskaun oleh pekerja berkuasa: RM5 / RM10 / RM20, disahkan dengan PIN sendiri
function sahkanPin(tajuk, {sebab = true} = {}){
  return new Promise(res => {
    const w = document.createElement('div'); w.style.cssText = 'position:fixed;inset:0;background:#0008;z-index:90;display:flex;align-items:center;justify-content:center;padding:16px';
    w.innerHTML = `<div class="card" style="width:100%;max-width:360px;margin:0"><h3 style="margin-top:0">${esc(tajuk)}</h3>${sebab ? '<label>Sebab diskaun</label><input id="dkSebab" placeholder="cth: pelanggan tetap / kotoran tidak hilang">' : ''}
      <label>PIN anda (${esc(saya.nama)})</label><input id="dkPin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="••••">
      <div class="grid2" style="margin-top:10px"><button class="btn" id="dkBatal">Batal</button><button class="btn pri" id="dkOk">✅ Sahkan</button></div></div>`;
    document.body.appendChild(w); setTimeout(() => ($('#dkSebab') || $('#dkPin')).focus(), 50);
    const tutup = v => { w.remove(); res(v); };
    $('#dkBatal').onclick = () => tutup(null);
    $('#dkOk').onclick = async () => { const p = $('#dkPin').value.trim(); if(p.length < 4) return toast('Masukkan PIN');
      if(await hashPin(saya.id, p) !== saya.pinHash) return toast('PIN salah'); tutup({sebab: $('#dkSebab')?.value.trim() || ''}); };
  });
}
async function beriDiskaunPK(o, amaun){
  const r = await sahkanPin(amaun ? `🎟 Beri diskaun RM${amaun} — ${o.plat}` : `Batal diskaun ${o.plat}`); if(!r) return;
  const diskaunBeri = amaun ? {amaun, sebab: r.sebab, oleh: saya.nama, olehId: saya.id, sumber: 'pekerja', masa: Date.now()} : null;
  try{ await updateDoc(doc(LS(cawO,'order'), o.id), {diskaunBeri, diskaunMinta: null, dikemaskiniOleh: saya.nama, ...tanda()});
    KT.cermin({...o, diskaunBeri}, cawO); logTindakan(amaun ? 'Beri diskaun' : 'Batal diskaun', `${o.plat} ${amaun ? 'RM' + amaun : ''} ${r.sebab || ''}`.trim());
    toast(amaun ? `✅ Diskaun RM${amaun} untuk ${o.plat} — terus aktif di kaunter` : 'Diskaun dibatalkan'); }
  catch(e){ onErr(e); }
}
const htmlDiskaunQ = o => { const d = o.diskaunBeri, m = o.diskaunMinta;
  return `<div style="background:#fffbeb;border-radius:12px;padding:8px 10px;margin-top:8px"><div class="between"><b>🎟 Diskaun</b><span>${d ? `<span class="tag ok">RM${esc(d.amaun)} · ${esc(d.oleh || '')}</span>` : m ? `<span class="tag warn">🙋 Kaunter minta RM${esc(m.amaun)}</span>` : '<span class="muted">tiada</span>'}</span></div>
    ${m && !d && m.sebab ? `<div class="muted">Sebab: ${esc(m.sebab)}</div>` : ''}${d?.sebab ? `<div class="muted">${esc(d.sebab)}</div>` : ''}
    ${d && d.sumber === 'akaun' ? '' : `<div class="row" style="margin-top:6px">${DISKAUN_KUASA.map(a => `<button class="btn ${m && +m.amaun === a && !d ? 'pri' : ''}" data-dkberi="${o.id}|${a}" style="flex:1;padding:9px">RM${a}</button>`).join('')}
      ${d ? `<button class="btn bad" data-dkberi="${o.id}|0" style="padding:9px">Batal</button>` : ''}</div>`}
    ${m && !d && !DISKAUN_KUASA.includes(+m.amaun) ? '<div class="muted" style="font-size:12px">Jumlah ini perlu kelulusan Dato\' / Datin (Apps Pentadbiran).</div>' : ''}
    ${d && d.sumber === 'akaun' ? '<div class="muted" style="font-size:12px">Diberi oleh pemilik — hanya boleh diubah di Apps Pentadbiran.</div>' : ''}</div>`; };
function viewQueue(){
  const kk = adaKuasa(saya, 'kaunter'), kfw = adaKuasa(saya, 'freewash'), kd = adaKuasa(saya, 'diskaun'), kp = kk || adaKuasa(saya, 'progress'), ke = adaKuasa(saya, 'edit');
  const tp = !kk ? '' : tempahanQ.map(t => `<div class="card" style="border:2px solid var(--emas)"><div class="between"><b style="font-size:18px">📲 ${esc(t.plat)}</b><span class="tag warn">Tempahan</span></div>
    <div class="muted">${esc(t.nama)} · ${esc(t.kenderaan || '')} · ⭐ ${esc(t.ahliKod || '')}</div>
    <div>${esc(t.pakej)}${(t.addon||[]).length ? ' + ' + t.addon.map(a => esc(a.nama)).join(', ') : ''} · <b>${RM(t.jumlah)}</b></div>
    <div class="muted">Datang: ${esc(t.masaDatang || 'sekarang')}${t.catatan ? ' · 📝 ' + esc(t.catatan) : ''}</div>
    <div class="grid2" style="margin-top:8px"><button class="btn pri" data-tpok="${t.id}">✅ Terima pesanan</button><button class="btn bad" data-tpno="${t.id}">Tolak</button></div></div>`).join('');
  const q = aktifQ.map(o => { const i = STATUS_Q.indexOf(o.status), seterus = STATUS_Q[i+1];
    return `<div class="card" style="${o.status === 'Siap' ? 'border:2px solid var(--hijau)' : ''}"><div class="between"><div style="display:flex;gap:8px;align-items:center">${o.gambar ? `<img data-ogq="${o.id}|plat" style="width:46px;height:46px;border-radius:8px;object-fit:cover;background:#e2e8f0"><img data-ogq="${o.id}|emblem" style="width:46px;height:46px;border-radius:8px;object-fit:cover;background:#e2e8f0">` : ''}
      <div><b style="font-size:18px">${esc(o.plat)}</b> <small class="muted">${esc(o.no || '')}</small><br><small>${o.ahli ? '⭐ ' + esc(o.ahli.kod) + ' ' : ''}${o.freeWash ? '🎁 FREE WASH ' : ''}${o.mo ? 'MO: ' + esc(o.mo.nama) : ''}</small></div></div>
      <span class="tag ${o.status === 'Siap' ? 'ok' : 'warn'}">${esc(o.status)}</span></div>
      <div class="muted" style="margin-top:4px">${esc(o.pakej)}${(o.addon||[]).length ? ' + ' + o.addon.map(a => esc(a.nama)).join(', ') : ''} · ${esc(o.kenderaan || '')} · <b>${RM(o.jumlah)}</b>${o.catatan ? '<br>📝 ' + esc(o.catatan) : ''}</div>
      <div style="display:flex;gap:4px;margin:8px 0">${STATUS_Q.map((x,j) => `<span style="flex:1;height:6px;border-radius:3px;background:${j <= i ? 'var(--emas)' : 'var(--line)'}"></span>`).join('')}</div>
      ${kd && !o.freeWash ? htmlDiskaunQ(o) : !kd && o.diskaunBeri ? `<div><span class="tag ok">🎟 Diskaun RM${esc(o.diskaunBeri.amaun)}</span></div>` : ''}
      ${!kp && ke ? `<div class="row"><button class="btn" data-qedit="${o.id}">✏️ Edit</button></div>` : ''}
      ${!kp ? '' : `<div class="row">${seterus ? `<button class="btn pri" data-qst="${o.id}|${seterus}">→ ${seterus}</button>` : ''}${i > 0 ? `<button class="btn" data-qst="${o.id}|${STATUS_Q[i-1]}" style="font-size:13px">↩ ${STATUS_Q[i-1]}</button>` : ''}
        ${(TK.bay || []).length ? `<select data-qbay="${o.id}" style="width:auto;margin:0;padding:9px">${TK.bay.map(b => `<option ${b === o.bay ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>` : ''}
        ${ke ? `<button class="btn" data-qedit="${o.id}">✏️ Edit</button>` : ''}
        <button class="btn" data-qfoto="${o.id}">📷 Gambar${fotoKQ.some(f => f.orderId === o.id) ? ` (${fotoKQ.filter(f => f.orderId === o.id).length})` : ''}</button>
        ${o.freeWash ? (kfw ? `<button class="btn emas" data-qfw="${o.id}">🎁 Tebus Free Wash</button>` : kk ? '<span class="tag">🎁 Free Wash: tebus di kaunter / pekerja berkuasa 🎁</span>' : '') : !kk ? '' : `<button class="btn emas" data-qbayar="${o.id}">💳 Bayar</button>`}</div>`}
      ${!kp && kfw && o.freeWash ? `<div class="row"><button class="btn emas" data-qfw="${o.id}">🎁 Tebus Free Wash</button></div>` : ''}
      ${kfw && o.ahli && !o.freeWash && o.pakejId !== 'bike-wash' ? `<div class="row"><button class="btn" data-qahli="${o.id}" style="border:2px solid var(--emas)">⭐ Kad ahli: 🎁 Free Wash · 📇 Kad lama · ⭐ Cop</button></div>` : ''}</div>`; }).join('');
  $('#app').innerHTML = pilihCawHtml() + `<div class="muted center" style="margin:-4px 0 8px">Queue kaunter <b>${esc(namaCaw(cawO))}</b> — dikemas kini serentak dengan kaunter</div>` + tp + (q || (tp ? '' : '<div class="card muted center" style="padding:30px">Tiada kenderaan dalam queue.</div>'));
  pasangPilihCaw(); muatOG();
  $$('[data-dkberi]').forEach(b => b.onclick = () => { const [id, a] = b.dataset.dkberi.split('|'); beriDiskaunPK(aktifQ.find(o => o.id === id), +a); });
  $$('[data-qst]').forEach(b => b.onclick = async () => { const [id, st] = b.dataset.qst.split('|'); b.disabled = true;
    try{ await KT.tukarStatus(aktifQ.find(o => o.id === id), cawO, st); if(st === 'Siap') toast('✅ Siap — pelanggan dimaklumkan dalam Apps Pelanggan'); }catch(e){ b.disabled = false; onErr(e); } });
  $$('[data-qbay]').forEach(x => x.onchange = () => KT.tukarBay(aktifQ.find(o => o.id === x.dataset.qbay), cawO, x.value).catch(onErr));
  $$('[data-qbayar]').forEach(b => b.onclick = () => bayarQ(aktifQ.find(o => o.id === b.dataset.qbayar)));
  $$('[data-qfw]').forEach(b => b.onclick = () => bayarQ(aktifQ.find(o => o.id === b.dataset.qfw), true));
  $$('[data-qahli]').forEach(b => b.onclick = () => bukaAhliQ(aktifQ.find(o => o.id === b.dataset.qahli)));
  $$('[data-qfoto]').forEach(b => b.onclick = () => fotoKeadaanQ(aktifQ.find(o => o.id === b.dataset.qfoto)));
  $$('[data-qedit]').forEach(b => b.onclick = () => editQ(aktifQ.find(o => o.id === b.dataset.qedit)));
  $$('[data-tpok]').forEach(b => b.onclick = async () => { const t = tempahanQ.find(x => x.id === b.dataset.tpok); b.disabled = true;
    const h = hariOperasi(), no = `${h.slice(5,7)}${h.slice(8,10)}-${pad((OHall[cawO] || []).length + 1, 3)}`;
    try{ await KT.terimaTempahan(t, cawO, {no, bay: TK.bay?.[0] || ''}); toast(`✅ Tempahan ${t.plat} diterima — masuk Queue`); }catch(e){ b.disabled = false; onErr(e); } });
  $$('[data-tpno]').forEach(b => b.onclick = async () => { const t = tempahanQ.find(x => x.id === b.dataset.tpno); const sebab = prompt('Sebab tolak (dimaklumkan kepada pelanggan):'); if(sebab === null) return;
    try{ await KT.tolakTempahan(t, cawO, sebab); toast('Tempahan ditolak'); }catch(e){ onErr(e); } });
}

// 📷 Gambar keadaan asal kenderaan (bukti sebelum servis) — kuasa 🔧 Progress / 💳 Kaunter
function fotoKeadaanQ(o){
  if(!o) return;
  $('#app').dataset.sibuk = '1'; window.scrollTo(0,0);
  const lukis = () => { const l = fotoKQ.filter(f => f.orderId === o.id);
    $('#fkSenarai').innerHTML = l.length ? l.map(f => `<div style="text-align:center"><img src="${f.gambar}" data-fkbesar="${f.id}" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;cursor:zoom-in"><div class="muted" style="font-size:12px">${esc(f.nota || '')}${f.nota ? ' · ' : ''}${esc(f.oleh || '')}</div></div>`).join('') : '<p class="muted">Belum ada gambar keadaan untuk kenderaan ini.</p>';
    $$('[data-fkbesar]').forEach((im, j) => im.onclick = () => bukaPaparan(l.map(f => ({src: f.gambar, nota: f.nota})), {tajuk: `Keadaan ${o.plat}`, nama: `Keadaan-${o.plat.replace(/\s/g,'')}`, mula: j})); };
  $('#app').innerHTML = `<div class="card"><div class="between"><h3 style="margin:0">📷 Keadaan asal — ${esc(o.plat)}</h3><button class="btn" id="fkTutup" style="padding:8px 12px">✕</button></div>
    <p class="muted">Ambil gambar bahagian dalam, calar, kemik, barang berharga atau apa-apa kondisi sebagai bukti keadaan asal sebelum servis. Gambar dicop tarikh, masa & nama anda.</p>
    <div id="fkSenarai" class="grid2" style="grid-template-columns:repeat(3,1fr);gap:8px"></div>
    <label>Nota gambar (pilihan)</label><input id="fkNota" placeholder="cth: tempat duduk belakang kotor, calar bumper depan">
    <label class="btn pri big" style="display:block;text-align:center;cursor:pointer;margin-top:10px">📸 AMBIL GAMBAR<input id="fkFail" type="file" accept="image/*" capture="environment" style="display:none"></label>
    <label class="btn" style="display:block;text-align:center;cursor:pointer;margin-top:8px">🖼 Pilih dari galeri<input id="fkGaleri" type="file" accept="image/*" multiple style="display:none"></label></div>`;
  lukis();
  $('#fkTutup').onclick = () => { delete $('#app').dataset.sibuk; render(); };
  const simpan = async e => { const fail = [...e.target.files]; e.target.value = ''; if(!fail.length) return;
    for(const f of fail){ try{
      const g = await capGambar(f, [`${o.plat} · ${new Date().toLocaleString('en-GB')}`, `${saya.idStaf || ''} ${saya.nama}`], 900, 0.62);
      const d = {orderId: o.id, plat: o.plat, gambar: g, nota: ($('#fkNota').value || '').trim(), oleh: saya.nama, masa: Date.now(), tarikh: hariOperasi(), ...tanda()};
      const ref = doc(LS(cawO, 'foto_keadaan')); await setDoc(ref, d); if(!fotoKQ.some(x => x.id === ref.id)) fotoKQ.push({id: ref.id, ...d});
    }catch(err){ onErr(err); } }
    $('#fkNota').value = ''; lukis(); toast('📷 Gambar keadaan disimpan'); };
  $('#fkFail').onchange = simpan; $('#fkGaleri').onchange = simpan;
}

// ✏️ Edit kenderaan dalam Queue (kuasa ✏️ Edit): plat, kenderaan, pakej, add-on, item manual & catatan
function editQ(o){
  if(!o) return;
  if(!navigator.onLine) return toast('⚠ Tiada internet');
  const L = {pakej: itemTK('pakej'), kenderaan: itemTK('kenderaan'), addon: itemTK('addon')};
  if(!L.kenderaan.length) L.kenderaan = [{id:'k0', nama:'Kereta', harga:0}];
  let ki = Math.max(0, L.kenderaan.findIndex(k => k.nama === o.kenderaan)), pi = L.pakej.findIndex(p => p.id === o.pakejId);
  const pilihA = new Set((o.addon || []).map(a => L.addon.findIndex(x => x.id === a.id)).filter(i => i >= 0));
  const addonLama = (o.addon || []).filter(a => !L.addon.some(x => x.id === a.id)), manual = (o.itemManual || []).map(a => ({...a})), fw = !!o.freeWash;
  $('#app').dataset.sibuk = '1'; window.scrollTo(0,0);
  $('#app').innerHTML = `<div class="card"><div class="between"><h3 style="margin:0">✏️ Edit ${esc(o.no || '')}</h3><button class="btn" id="eqBatal" style="padding:8px 12px">← Kembali</button></div>
    <label>No. plat</label><input id="eqP" value="${esc(o.plat)}" autocapitalize="characters" style="text-transform:uppercase;font-size:20px;font-weight:800">
    <label>Jenis kenderaan</label><div class="choices" id="eqK">${L.kenderaan.map((k,i) => `<button class="choice ${i===ki?'sel':''}" data-i="${i}"><b>${esc(k.nama)}</b></button>`).join('')}</div>
    <label>Pakej${fw ? ' (🎁 Free Wash — dikunci)' : ''}</label><div class="choices" id="eqJ">${L.pakej.map((p,i) => `<button class="choice ${i===pi?'sel':''}" data-i="${i}" ${fw && i !== pi ? 'disabled style="opacity:.4"' : ''}><b>${esc(p.nama)}</b><span data-eqhp="${i}"></span></button>`).join('')}</div>
    <label>Add-on</label><div class="choices" id="eqA">${L.addon.map((a,i) => `<button class="choice ${pilihA.has(i)?'sel':''}" data-i="${i}"><b>${esc(a.nama)}</b><span data-eqha="${i}"></span></button>`).join('')}</div>
    <label>➕ Item / harga tambahan manual</label><div id="eqM"></div>
    <div class="row" style="flex-wrap:nowrap;gap:6px"><input id="eqMN" placeholder="cth: Buang tar pintu kiri" style="margin:0;flex:1"><input id="eqMH" type="number" inputmode="decimal" step="0.01" placeholder="RM" style="margin:0;width:90px"><button class="btn" id="eqMT" style="padding:9px 12px">+ Tambah</button></div>
    <label>Catatan / remarks</label><textarea id="eqC" rows="2">${esc(o.catatan || '')}</textarea>
    <div class="totalbar"><span>Jumlah baru</span><b id="eqJum"></b></div>
    <div style="position:sticky;bottom:0;background:#fff;padding:10px 0 4px"><button class="btn pri big" id="eqSimpan">✅ SIMPAN PERUBAHAN</button></div></div>`;
  const kira = () => {
    const k = L.kenderaan[ki];
    L.pakej.forEach((x,i) => { const h = hargaPakejK(x, k), e = $(`[data-eqhp="${i}"]`); if(e) e.textContent = h == null ? 'ikut permintaan' : RM(h); });
    L.addon.forEach((x,i) => { const h = hargaAddonK(x, k), e = $(`[data-eqha="${i}"]`); if(e) e.textContent = h == null ? 'tiada' : '+' + RM(h); });
    const p = L.pakej[pi], hp = p ? hargaPakejK(p, k) : null;
    const addon = [...[...pilihA].map(i => ({id: L.addon[i].id, nama: L.addon[i].nama, harga: hargaAddonK(L.addon[i], k) ?? 0})), ...addonLama];
    const kasar = r2((fw ? 0 : (hp ?? 0)) + addon.reduce((t,a) => t + (+a.harga || 0), 0) + manual.reduce((t,a) => t + (+a.harga || 0), 0));
    $('#eqJum').textContent = RM(kasar) + (kasar !== o.jumlahKasar ? ` (asal ${RM(o.jumlahKasar)})` : '');
    return {k, p, hp, addon, kasar};
  };
  const pilih = (box, fn) => $$(`${box} .choice`).forEach(b => b.onclick = () => { if(b.disabled) return; fn(+b.dataset.i, b); kira(); });
  pilih('#eqK', i => { ki = i; $$('#eqK .choice').forEach((x,j) => x.classList.toggle('sel', j === i)); });
  pilih('#eqJ', i => { pi = i; $$('#eqJ .choice').forEach((x,j) => x.classList.toggle('sel', j === i)); });
  pilih('#eqA', (i, b) => { pilihA.has(i) ? pilihA.delete(i) : pilihA.add(i); b.classList.toggle('sel'); });
  const lukisM = () => { $('#eqM').innerHTML = manual.map((a, i) => `<div class="item"><span>${esc(a.nama)}</span><span><b>${RM(a.harga)}</b> <button class="btn bad" data-eqmb="${i}" style="padding:4px 10px">✕</button></span></div>`).join('');
    $$('[data-eqmb]').forEach(b => b.onclick = () => { manual.splice(+b.dataset.eqmb, 1); lukisM(); kira(); }); };
  $('#eqMT').onclick = () => { const n = val('#eqMN'), h = num('#eqMH'); if(!n) return toast('Isi nama item'); if(!(h > 0)) return toast('Isi harga'); manual.push({nama: n, harga: h}); $('#eqMN').value = ''; $('#eqMH').value = ''; lukisM(); kira(); };
  lukisM(); kira();
  $('#eqBatal').onclick = () => { delete $('#app').dataset.sibuk; render(); };
  $('#eqSimpan').onclick = async () => {
    const plat = paparPlat(val('#eqP')), {k, p, hp, addon, kasar} = kira();
    if(!normPlat(plat)) return toast('No. plat kosong'); if(!p) return toast('Pilih pakej');
    if(hp == null) return toast(`${p.nama}: harga ikut permintaan bagi ${k.nama} — guna item manual`);
    if(val('#eqMN') && !confirm('Item manual belum ditambah. Teruskan tanpa item itu?')) return;
    const ubah = [];
    if(normPlat(plat) !== normPlat(o.plat)) ubah.push(`plat ${o.plat}→${plat}`);
    if(k.nama !== o.kenderaan) ubah.push(`kenderaan ${o.kenderaan}→${k.nama}`);
    if(p.id !== o.pakejId) ubah.push(`pakej ${o.pakej}→${p.nama}`);
    if((o.addon || []).map(a => a.id).sort().join() !== addon.map(a => a.id).sort().join()) ubah.push('add-on');
    if(JSON.stringify(manual) !== JSON.stringify(o.itemManual || [])) ubah.push('item manual');
    if(val('#eqC') !== (o.catatan || '')) ubah.push('catatan');
    if(!ubah.length){ delete $('#app').dataset.sibuk; return render(); }
    const komisen = o.mo ? r2((fw ? 0 : Number(KOM[p.id]) || 0) + addon.reduce((t,a) => t + (Number(KOM[a.id]) || 0), 0)) : (o.komisen || 0);
    const data = {plat, kenderaan: k.nama, pakejId: p.id, pakej: p.nama, hargaPakej: fw ? 0 : p.harga, tambahanKenderaan: fw ? 0 : r2(hp - p.harga), addon, itemManual: manual,
      jumlahKasar: kasar, jumlah: kasar, catatan: val('#eqC'), komisen, sejarahEdit: arrayUnion({oleh: saya.nama, masa: Date.now(), ubah: ubah.join(', '), sumber: 'apps-pekerja'}), dikemaskiniOleh: saya.nama, ...tanda()};
    $('#eqSimpan').disabled = true;
    try{
      await updateDoc(doc(LS(cawO, 'order'), o.id), data);
      if(o.ahli?.id && normPlat(plat) !== normPlat(o.plat)){
        updateDoc(doc(store, 'ahli', o.ahli.id), {plat: arrayUnion(normPlat(plat)), kenderaan: arrayUnion({plat, jenis: k.nama}), dikemaskini: Date.now()}).catch(console.error);
        if(o.telefon) setDoc(doc(store, 'ahli_masuk', kunciMasuk(o.telefon, plat)), {token: o.ahli.id}).catch(console.error); }
      KT.cermin({...o, ...data, sejarahEdit: undefined}, cawO); logTindakan('Edit queue', `${plat}: ${ubah.join(', ')}`);
      toast(`✅ ${plat} dikemas kini`); delete $('#app').dataset.sibuk; render();
    }catch(e){ $('#eqSimpan').disabled = false; onErr(e); }
  };
}
// ⭐ Butang ahli dalam Queue Geng Lion (17 Dis 2026, keputusan Dato') — pekerja berkuasa 🎁 sahaja; motosikal tidak layak.
// 🎁 Tebus Free Wash pada order biasa (tukar order → Free Wash, kemudian bayar/tebus dengan PIN) · 📇 Pindah kad lama · ⭐ +1 Cop (PIN sendiri)
function modalGL(html){
  tutupModalGL();
  const w = document.createElement('div'); w.id = 'glModal'; w.style.cssText = 'position:fixed;inset:0;background:#0008;z-index:90;display:flex;align-items:flex-start;justify-content:center;padding:12px;overflow:auto';
  w.innerHTML = `<div class="card" style="width:100%;max-width:460px;margin:20px 0">${html}</div>`;
  w.onclick = e => { if(e.target === w) tutupModalGL(); };
  document.body.appendChild(w);
}
const tutupModalGL = () => document.getElementById('glModal')?.remove();
let MPG = null;
const mpg = () => MPG ||= modulPelanggan({store, mod: 'pekerja', log: false, tanpaProfil: true,
  fs: {collection, doc, getDoc, getDocs, query, where, arrayUnion, deleteDoc,
    setDoc: (r, d, o) => o ? setDoc(r, {...d, ...tanda()}, o) : setDoc(r, {...d, ...tanda()}),
    updateDoc: (r, d) => updateDoc(r, {...d, ...tanda()})},
  buka: modalGL, tutup: tutupModalGL, toast, pengguna: () => saya.nama, cawangan: () => cawO,
  pautanKad: id => new URL('../pelanggan/#k=' + id, location.href).href,
  copManual: () => adaKuasa(saya, 'freewash'), logLuar: (t, b) => logTindakan(t, b),
  mintaPinCop: async () => (await sahkanPinPG('Sahkan dengan PIN anda (kuasa 🎁)')) ? `${saya.nama} (PIN)` : null,
  selepasUbah: () => render()});
async function bukaAhliQ(o){
  if(!o?.ahli) return;
  if(!adaKuasa(saya, 'freewash')) return toast('Tiada kuasa 🎁 — minta Dato\' / Datin tanda di Pentadbiran → Pekerja');
  if(o.pakejId === 'bike-wash') return toast('Motosikal tidak layak Free Wash / cop');
  let a = null;
  try{ const sn = await getDoc(doc(store, 'ahli', o.ahli.id)); if(sn.exists()) a = {id: sn.id, ...sn.data()}; }catch(e){ return onErr(e); }
  if(!a) return toast('Ahli tidak dijumpai');
  const k = keadaanKad(a), pfw = itemTK('pakej').find(p => p.id === TK.pakejFreeWash) || itemTK('pakej')[0];
  const samaPakej = o.pakejId === pfw?.id, adaDiskaun = !!(o.diskaunBeri || o.diskaunMinta);
  const kadLamaBoleh = !a.kadLama && hariIni() <= '2026-12-31';
  modalGL(`<div class="between"><h3 style="margin:0">⭐ ${esc(a.nama || '')} <small class="muted">${esc(a.kod || '')}</small></h3><button class="btn" id="ahQTutup" style="padding:6px 10px">✕</button></div>
    <div class="muted" style="margin:6px 0">${esc(o.plat)} · ${esc(o.pakej)} · Cop dalam kad: <b>${k.bil}/${KAD.saiz}</b> · 🎁 Free Wash sedia: <b>${k.freeWash.length}</b>${a.kadLama ? ` · 📇 kad lama sudah dipindah (${a.kadLama.bilCop} cop)` : ''}</div>
    ${k.freeWash.length ? `<button class="btn emas" id="ahQFW" style="width:100%;margin-top:6px">🎁 TEBUS FREE WASH<br><small>${samaPakej ? `Pakej ${esc(o.pakej)} jadi RM0 · sahkan dengan PIN` : `Hanya untuk pakej ${esc(pfw?.nama || '')} — order ini ${esc(o.pakej)} (✏️ Edit pakej dahulu)`}</small></button>`
      : '<div class="card muted" style="margin:6px 0;padding:10px">Tiada Free Wash dalam kad digital. Pelanggan bawa kad cop lama? Pindah kad lama dahulu.</div>'}
    <div class="grid2" style="margin-top:8px">${kadLamaBoleh ? '<button class="btn" id="ahQKL">📇 Pindah kad lama</button>' : '<button class="btn" disabled title="Sudah dipindah / tarikh akhir 31 Dis 2026 telah lepas">📇 Kad lama —</button>'}<button class="btn" id="ahQCop">⭐ +1 Cop</button></div>
    <p class="muted" style="font-size:12.5px;margin:8px 0 0">Semua tindakan disahkan dengan PIN anda dan direkod dalam log. ⭐ +1 Cop hanya untuk cop yang tertinggal (sebab wajib).</p>`);
  $('#ahQTutup').onclick = tutupModalGL;
  if($('#ahQKL')) $('#ahQKL').onclick = () => mpg().aksiAhli(a.id, 'kadlama', o.plat);
  $('#ahQCop').onclick = () => mpg().aksiAhli(a.id, 'cop', o.plat);
  if($('#ahQFW')) $('#ahQFW').onclick = async () => {
    if(!samaPakej) return toast(`Free Wash hanya untuk pakej ${pfw?.nama || ''} — tekan ✏️ Edit untuk tukar pakej dahulu`);
    if(adaDiskaun) return toast('Batalkan diskaun dahulu — Free Wash tidak boleh digabung dengan diskaun');
    const c = aktifQ.find(x => x.id === o.id) || o;
    if(c.freeWash || c.bayar) return toast('Order ini sudah dikemas kini — muat semula');
    const nilai = r2((Number(c.hargaPakej) || 0) + (Number(c.tambahanKenderaan) || 0)), jk = r2((Number(c.jumlahKasar) || 0) - nilai);
    if(jk < 0) return toast('Jumlah order tidak sah — semak di kaunter');
    if(!confirm(`Tebus Free Wash untuk ${c.plat} (${a.kod || ''})?\nPakej ${c.pakej} ${RM(nilai)} → RM0.00${jk > 0 ? `\nBaki add-on perlu dibayar: ${RM(jk)}` : ''}`)) return;
    const fwId = [...k.freeWash].sort((x, y) => x.tamat - y.tamat)[0].id;
    const upd = {freeWash: {fwId, nilai}, hargaPakej: 0, tambahanKenderaan: 0, jumlahKasar: jk, jumlah: jk,
      ...(c.mo ? {komisen: r2(Math.max(0, (Number(c.komisen) || 0) - (Number(KOM[c.pakejId]) || 0)))} : {}), dikemaskiniOleh: saya.nama, ...tanda()};
    try{ await updateDoc(doc(store, 'lionsafari', cawO, 'order', c.id), upd); logTindakan('Pilih Free Wash (Queue)', `${c.plat} ${a.kod || ''}`);
      tutupModalGL(); toast('🎁 Free Wash dipilih — sahkan tebus dengan PIN'); bayarQ({...c, ...upd}, true); }
    catch(e){ onErr(e); }
  };
}
function bayarQ(o, tebus = false){
  if(!o) return;
  if(!navigator.onLine) return toast('⚠ Tiada internet');
  const fw = tebus && !!o.freeWash;
  if(fw && !adaKuasa(saya, 'freewash')) return toast('Tiada kuasa 🎁 Tebus Free Wash');
  if(!fw && o.freeWash) return toast('Order Free Wash — guna butang 🎁 Tebus Free Wash');
  $('#app').dataset.sibuk = '1'; window.scrollTo(0,0); let kaedah = 'Tunai', bukti = '';
  const dk = fw ? 0 : Math.min(Number(o.diskaunBeri?.amaun) || 0, Number(o.jumlahKasar) || 0), perlu = Math.max(0, Math.round(((Number(o.jumlahKasar) || 0) - dk) * 100) / 100);
  const label = fw ? (perlu > 0 ? '🎁 TEBUS FREE WASH & TERIMA BAYARAN' : '🎁 SAHKAN TEBUS FREE WASH') : '✅ TERIMA BAYARAN';
  $('#app').innerHTML = `<div class="card"><div class="between"><h3 style="margin:0">${fw ? '🎁 Tebus Free Wash' : '💳 Bayaran'} — ${esc(o.plat)}</h3><button class="btn" id="byBatal" style="padding:8px 12px">✕</button></div>
    <div class="muted">${esc(o.no || '')} · ${esc(o.kenderaan || '')} · ${esc(o.nama || '')}${o.ahli ? ' · ⭐ ' + esc(o.ahli.kod) : ''}</div>
    <div class="item"><span>${esc(o.pakej)}</span><b>${RM(o.hargaPakej)}</b></div>${(o.addon||[]).map(a => `<div class="item"><span>${esc(a.nama)}</span><b>${RM(a.harga)}</b></div>`).join('')}
    ${dk ? `<div class="item" style="color:#b45309"><span>🎟 Diskaun (${esc(o.diskaunBeri.oleh || '')})</span><b>-${RM(dk)}</b></div>` : ''}
    ${fw ? `<div class="item" style="color:#14532d"><span>🎁 Free Wash ${esc(o.ahli?.kod || '')} (nilai ${RM(o.freeWash.nilai)})</span><b>${RM(0)}</b></div>` : ''}
    <div class="totalbar"><span>Perlu dibayar</span><b>${RM(perlu)}</b></div>
    ${fw && !perlu ? '<p class="muted" style="margin:8px 0">Tiada bayaran — pakej ditanggung Free Wash. Sahkan dengan PIN anda.</p>' : ''}
    <div id="byCara" ${fw && !perlu ? 'class="hidden"' : ''}><label>Cara bayar</label><div class="choices">${KAEDAH_BAYAR.map(k => `<button class="choice ${k === 'Tunai' ? 'sel' : ''}" data-kb="${k}"><b>${k}</b></button>`).join('')}</div>
    <div id="byTunai"><label>Wang diterima (RM)</label><input id="byTerima" type="number" inputmode="decimal" step="0.01" placeholder="${perlu}"><div class="muted" id="byBaki"></div></div>
    <div id="byBukan" class="hidden"><div id="byInfoBayar"></div><label>No. rujukan</label><input id="byRuj" placeholder="cth ID transaksi"><label>Bukti bayaran (gambar)</label><input id="byBukti" type="file" accept="image/*" capture="environment"><img id="byPrev" class="prev hidden"></div>
    </div>
    ${htmlTerimaBaik('byBaik')}
    <p class="muted">${fw ? 'Free Wash ditebus atas nama anda (PIN) dan direkod dalam kad ahli.' : 'Diskaun hanya diberi oleh Dato\' / Datin atau pekerja berkuasa 🎟. Free Wash: tekan 🎁 Tebus Free Wash (pekerja berkuasa 🎁) atau di kaunter.'}</p>
    <button class="btn pri big" id="bySimpan">${label}</button></div>`;
  const baki = () => { const t = num('#byTerima'); $('#byBaki').textContent = t ? `Baki dipulangkan: ${RM(Math.max(0, t - perlu))}` : ''; };
  $('#byTerima').oninput = baki;
  $$('[data-kb]').forEach(b => b.onclick = () => { kaedah = b.dataset.kb; $$('[data-kb]').forEach(x => x.classList.toggle('sel', x === b)); $('#byTunai').classList.toggle('hidden', kaedah !== 'Tunai'); $('#byBukan').classList.toggle('hidden', kaedah === 'Tunai'); const mod = kaedah === 'QR / eWallet' ? 'qr' : kaedah === 'Transfer' ? 'transfer' : ''; $('#byInfoBayar').innerHTML = mod ? htmlTerimaBayar(TK.terimaBayaran, {mod, jumlah: perlu, fail: 'QR-' + cawO}) : ''; pasangTerimaBayar($('#byInfoBayar'), toast); });
  $('#byBukti').onchange = async e => { const f = e.target.files[0]; if(!f) return; try{ bukti = await capGambar(f, null, 900, 0.6); $('#byPrev').src = bukti; $('#byPrev').classList.remove('hidden'); }catch(_){ toast('Gagal baca gambar'); } };
  $('#byBatal').onclick = () => { $('#app').dataset.sibuk = ''; render(); };
  $('#bySimpan').onclick = async () => {
    const terima = num('#byTerima');
    if(kaedah === 'Tunai' && terima && terima < perlu) return toast('Wang diterima kurang daripada jumlah');
    if(!$('#byBaik')?.checked) return toast('Sila tandakan: pelanggan sahkan kenderaan diterima dalam keadaan baik');
    const terimaBaik = {masa: Date.now(), oleh: saya.nama};
    if(fw){
      const pin = await sahkanPin(`🎁 Tebus Free Wash — ${o.plat} (${o.ahli?.kod || ''})`, {sebab: false}); if(!pin) return;
      $('#bySimpan').disabled = true; $('#bySimpan').textContent = 'Menyimpan…';
      try{
        const r = await KT.tebusFW(o, cawO, {kaedah, rujukan: kaedah === 'Tunai' ? '' : val('#byRuj'), bukti: kaedah === 'Tunai' ? '' : bukti, diterima: terima, lulus: saya.nama, lulusId: saya.id, terimaBaik});
        logTindakan('Tebus Free Wash', `${o.plat} ${o.ahli?.kod || ''}`);
        $('#app').innerHTML = `<div class="card center"><h3>🎁 Free Wash ditebus — ${esc(o.plat)}</h3>${r.data.jumlah ? `<div class="syif">Dibayar ${RM(r.data.jumlah)}${r.data.bayar.baki ? ' · Baki ' + RM(r.data.bayar.baki) : ''}</div>` : ''}<p class="muted">${esc(r.mesej || 'Direkod dalam kad ahli & Akaun.')}</p><button class="btn pri big" id="byOk">OK</button></div>`;
        $('#byOk').onclick = () => { $('#app').dataset.sibuk = ''; render(); };
      }catch(e){ $('#bySimpan').disabled = false; $('#bySimpan').textContent = label; toast('⚠ ' + (e.message || e)); console.error(e); }
      return;
    }
    $('#bySimpan').disabled = true; $('#bySimpan').textContent = 'Menyimpan…';
    try{
      const r = await KT.bayar(o, cawO, {kaedah, rujukan: kaedah === 'Tunai' ? '' : val('#byRuj'), bukti: kaedah === 'Tunai' ? '' : bukti, diterima: terima, diskaun: dk, diskaunLulus: o.diskaunBeri ? `RM${dk} oleh ${o.diskaunBeri.oleh || ''}` : '', terimaBaik});
      $('#app').innerHTML = `<div class="card center"><h3>✅ ${esc(o.plat)} dibayar ${RM(r.data.jumlah)}</h3>${r.data.bayar.baki ? `<div class="syif">Baki: ${RM(r.data.bayar.baki)}</div>` : ''}<p class="muted">${esc(r.mesej || 'Jualan dihantar ke Akaun.')}</p><button class="btn pri big" id="byOk">OK</button></div>`;
      $('#byOk').onclick = () => { $('#app').dataset.sibuk = ''; render(); };
    }catch(e){ $('#bySimpan').disabled = false; $('#bySimpan').textContent = '✅ TERIMA BAYARAN'; onErr(e); }
  };
}

// ---------------- HARGA & PAKEJ ----------------
async function muatGambar(){
  if(GBR) return; GBR = {};
  try{ const g = await getDocs(LS(cawO,'gambar')); GBR = Object.fromEntries(g.docs.map(d => [d.id, d.data().data])); if(['Harga','Order'].includes(tab)) render(); }
  catch(e){ console.error(e); }
}
const komTag = x => saya.mo && Number(KOM[x.id]) > 0 ? `<span class="kom">💰 Komisen ${RM(KOM[x.id])}</span>` : '';
function viewHarga(){
  muatGambar(); setTimeout(pasangPilihCaw);
  const pk = itemTK('pakej'), ad = itemTK('addon'), kd = itemTK('kenderaan'), caw = infoCaw();
  const img = (x, ikon) => { const g = GBR?.[x.id] || gambarAsal(x.id); return g ? `<img class="img" src="${g}" alt="" loading="lazy">` : `<div class="img">${ikon}</div>`; };
  $('#app').innerHTML = pilihCawHtml() + `<div class="card"><div class="between"><h3 style="margin:0">🏷 Harga & Pakej — ${esc(namaCaw(cawO))}</h3></div>
      <p class="muted" style="margin:6px 0 0">Senarai rasmi dari kaunter. Terangkan kepada pelanggan ikut harga ini.${TK.waktuOperasi ? `<br>🕘 Waktu operasi: <b>${esc(TK.waktuOperasi)}</b>` : ''}</p></div>
    <h3 style="margin:14px 2px 8px">🚿 Pakej cucian</h3>
    ${matriksHtml(pk, ad, kd)}
    <div class="menu" style="${pk.some(x => x.hargaIkut) ? 'display:none' : ''}">${pk.map(x => `<div class="mk">${img(x,'🚿')}<div class="isi"><b>${esc(x.nama)}</b><div class="h">${RM(x.harga)}</div>${x.minit ? `<small>⏱ ~${x.minit} min</small>` : ''}${x.ket ? `<small>${esc(x.ket)}</small>` : ''}${komTag(x)}</div></div>`).join('') || '<p class="muted">Belum ada pakej.</p>'}</div>
    ${ad.length && !ad.some(x => x.hargaIkut) ? `<h3 style="margin:16px 2px 8px">✨ Servis tambahan (add-on)</h3><div class="menu">${ad.map(x => `<div class="mk">${img(x,'✨')}<div class="isi"><b>${esc(x.nama)}</b><div class="h">+${RM(x.harga)}</div>${x.ket ? `<small>${esc(x.ket)}</small>` : ''}${komTag(x)}</div></div>`).join('')}</div>` : ''}
    ${kd.length && !pk.some(x => x.hargaIkut) ? `<div class="card" style="margin-top:14px"><h3>🚗 Caj ikut jenis kenderaan</h3>${kd.map(k => `<div class="item"><b>${esc(k.nama)}</b><span>${k.harga > 0 ? '+' + RM(k.harga) : k.harga < 0 ? '−' + RM(-k.harga) : 'harga asas'}</span></div>`).join('')}</div>` : ''}
    <div class="card"><h3>⭐ Lion Members</h3><p class="muted" style="margin:0">Kad cop digital percuma. ${KAD.saiz} cop dalam ${Math.round(KAD.tempohCopHari/30)} bulan — Free Wash pada cop ke-${KAD.ganjaranPada.join(' & ke-')}. 1 cop sehari bagi setiap kenderaan.</p></div>`;
}

// Jadual harga ikut kenderaan (Sedan / SUV / MPV / 4x4 / DXL)
function matriksHtml(pk, ad, kd){
  const semua = [...pk.map(x => ({...x, _j:'pakej'})), ...ad.map(x => ({...x, _j:'addon'}))].filter(x => x.hargaIkut);
  if(!semua.length) return '';
  const kat = [...new Set(semua.map(x => x.kategori || (x._j === 'pakej' ? 'Pakej' : 'Tambahan')))];
  return kat.map(k => `<div class="card" style="padding:12px;overflow-x:auto"><h3 style="margin-bottom:6px">${esc(k)}</h3><table style="width:100%;border-collapse:collapse;font-size:13px">
    <tr><th style="text-align:left;padding:4px"></th>${kd.map(c => `<th style="padding:4px;text-align:right">${esc(c.nama)}</th>`).join('')}</tr>
    ${semua.filter(x => (x.kategori || (x._j === 'pakej' ? 'Pakej' : 'Tambahan')) === k).map(x => `<tr style="border-top:1px solid var(--line)"><td style="padding:6px 4px">${(GBR?.[x.id] || gambarAsal(x.id)) ? `<img src="${GBR?.[x.id] || gambarAsal(x.id)}" alt="" loading="lazy" style="width:64px;height:48px;object-fit:cover;border-radius:8px;float:left;margin-right:8px">` : ''}<b>${esc(x.nama)}</b>${x.ket ? `<br><small class="muted">${esc(x.ket)}</small>` : ''}${komTag(x) ? '<br>' + komTag(x) : ''}</td>
      ${kd.map(c => { const h = x._j === 'pakej' ? hargaPakejK(x, c) : hargaAddonK(x, c); return `<td style="padding:6px 4px;text-align:right;white-space:nowrap">${h == null ? '<small>ikut<br>permintaan</small>' : RM(h).replace('RM ','')}</td>`; }).join('')}</tr>`).join('')}</table></div>`).join('');
}

// ---------------- INFO: memo, peraturan kerja, dokumen ----------------
let infoSeg = 'memo';
function viewInfo(){
  const l = infoList.filter(x => x.jenis === infoSeg).sort((a,b) => infoSeg === 'memo' ? (b.tarikh||'').localeCompare(a.tarikh||'') || (b.penting?1:0) - (a.penting?1:0) : (a.susunan||0) - (b.susunan||0) || String(a.tajuk).localeCompare(String(b.tajuk)));
  const baru = memoBaru(), J = JENIS_INFO[infoSeg];
  const seg = `<div class="seg" style="grid-template-columns:repeat(4,1fr)">${Object.entries(JENIS_INFO).map(([k,v]) => `<button class="${k===infoSeg?'on':''}" data-iseg="${k}"><b>${v.ikon}</b>${k === 'peraturan' ? 'Peraturan' : k === 'dokumen' ? 'SOP' : v.label}${k === 'memo' && baru ? ` (${baru})` : ''}</button>`).join('')}<button data-iseg="jadual"><b>📅</b>Jadual</button></div>`;
  let isi;
  if(infoSeg === 'memo') isi = l.map(m => `<div class="item memo ${bacaSaya.has(m.id)?'':'baru'} ${m.penting?'penting':''}" data-memo="${m.id}"><div><b>${esc(m.tajuk)}</b><small>${m.tarikh ? fTarikhPendek(m.tarikh) + ' ' + m.tarikh.slice(0,4) : ''}${m.oleh ? ' · ' + esc(m.oleh) : ''}</small></div>${bacaSaya.has(m.id) ? '<span class="tag ok">✓ Dibaca</span>' : '<span class="tag bad">Baru</span>'}</div>`).join('');
  else isi = l.map(b => `<details class="bab"><summary>${esc(b.tajuk)}${b.lampiran?.length ? ` 📎${b.lampiran.length}` : ''}</summary><div class="dok">${teksKeHtml(b.isi)}${b.gambar ? `<img class="prev" src="${b.gambar}" alt="">` : ''}${b.lampiran?.length ? `<div data-lpinfo="${b.id}">${htmlSenaraiLampiran(b.lampiran)}</div>` : ''}</div>${b.tarikh ? `<small class="muted">Kemas kini: ${fTarikhPendek(b.tarikh)} ${b.tarikh.slice(0,4)}</small>` : ''}</details>`).join('');
  $('#app').innerHTML = `${seg}<div class="card"><h3>${J.ikon} ${J.label}</h3>${isi || `<p class="muted">Belum ada ${J.label.toLowerCase()}.</p>`}</div>`;
  $$('[data-iseg]').forEach(b => b.onclick = () => { if(b.dataset.iseg === 'jadual'){ tab = 'Roster'; renderNav(); render(); return; } infoSeg = b.dataset.iseg; viewInfo(); });
  $$('[data-memo]').forEach(b => b.onclick = () => bukaMemo(infoList.find(x => x.id === b.dataset.memo)));
  pasangLpInfo();
}
const lpCache = {};
function pasangLpInfo(){
  $$('[data-lpinfo]').forEach(el => { const x = [...infoList, ...(infoSemua || [])].find(i => i.id === el.dataset.lpinfo); if(!x) return;
    const l = (x.lampiran || []).map(a => ({...a, data: lpCache[a.id]}));
    pasangSenaraiLampiran(el, l, {tajuk: x.tajuk, muat: async a => lpCache[a.id] ||= (await getDoc(doc(K(PUSAT, 'info_lampiran'), a.id))).data()?.data}); });
}
function bukaMemo(m){
  if(!m) return;
  $('#app').dataset.sibuk = '1'; window.scrollTo(0,0);
  const dibaca = bacaSaya.has(m.id);
  $('#app').innerHTML = `<div class="card"><button class="btn" id="mBalik" style="padding:8px 12px;font-size:13px">← Senarai memo</button>
    <h3 style="margin:12px 0 2px">${m.penting ? '❗ ' : ''}${esc(m.tajuk)}</h3><div class="muted">${m.tarikh ? fTarikhPendek(m.tarikh) + ' ' + m.tarikh.slice(0,4) : ''}${m.oleh ? ' · Daripada: ' + esc(m.oleh) : ''}</div>
    <div class="dok" style="margin-top:8px">${teksKeHtml(m.isi)}</div>${m.gambar ? `<img class="prev" src="${m.gambar}" alt="">` : ''}${m.lampiran?.length ? `<div data-lpinfo="${m.id}" style="margin-top:8px"><b>📎 Lampiran</b>${htmlSenaraiLampiran(m.lampiran)}</div>` : ''}
    ${dibaca ? '<div class="notice" style="background:var(--hijau2)">✓ Anda sudah sahkan membaca memo ini.</div>' : '<button class="btn pri big" id="mBaca">✅ SAYA SUDAH BACA & FAHAM</button>'}</div>`;
  $('#mBalik').onclick = () => { $('#app').dataset.sibuk = ''; render(); };
  pasangLpInfo();
  if($('#mBaca')) $('#mBaca').onclick = async () => {
    $('#mBaca').disabled = true;
    try{ await setDoc(doc(K(saya.c,'info_baca'), idBaca(m.id, saya.id)), {infoId: m.id, stafId: saya.id, idStaf: saya.idStaf||'', nama: saya.nama, masa: serverTimestamp()}); bacaSaya.add(m.id); toast('✅ Terima kasih'); $('#app').dataset.sibuk = ''; renderNav(); render(); }
    catch(e){ $('#mBaca').disabled = false; onErr(e); }
  };
}

// ---------------- ORDER (MO / Sales) ----------------
const hargaKom = (p, addon, fw) => r2((fw || !p ? 0 : Number(KOM[p.id])||0) + addon.reduce((t,a) => t + (Number(KOM[a.id])||0), 0));
function viewOrder(){
  const k = jamKerja(hadirHariIni), saya_ = o => o.moId === saya.id;
  const bulanIni = orderSayaBulan.filter(o => o.status === 'Selesai');
  const komBulan = r2(bulanIni.reduce((t,o) => t + (Number(o.komisen)||0), 0));
  const hariSaya = orderHari.filter(saya_).sort((a,b) => (b.masaDibuat||0) - (a.masaDibuat||0));
  const komHari = r2(hariSaya.filter(o => o.status === 'Selesai').reduce((t,o) => t + (Number(o.komisen)||0), 0));
  const tunggu = r2(hariSaya.filter(o => o.aktif).reduce((t,o) => t + (Number(o.komisen)||0), 0));
  $('#app').innerHTML = pilihCawHtml() + `<div class="muted center" style="margin:-4px 0 8px">Order masuk ke kaunter <b>${esc(namaCaw(cawO))}</b></div><div class="grid2"><div class="card"><div class="muted">Komisen bulan ini (semua kaunter)</div><div class="metric" style="color:var(--hijau)">${RM(komBulan)}</div><div class="muted">${bulanIni.length} order dibayar</div></div>
      <div class="card"><div class="muted">Hari ini</div><div class="metric">${RM(komHari)}</div><div class="muted">${tunggu ? `+ ${RM(tunggu)} tunggu bayaran` : `${hariSaya.length} order`}</div></div></div>
    ${k.masihMasuk ? `<button class="punch masuk" id="btnOrderBaru">➕ AMBIL ORDER BARU<small>No. plat · pelanggan · pakej · gambar kenderaan</small></button>`
      : `<div class="card notice">🕘 Anda perlu <b>PUNCH IN</b> dahulu sebelum boleh mengambil order.<br><button class="btn pri" id="btnKeHadir" style="margin-top:8px">Pergi ke Kehadiran</button></div>`}
    <div class="card" style="margin-top:12px"><h3>Order saya hari ini</h3>${hariSaya.map(o => `<div class="item"><div><b>${esc(o.plat)} ${o.ahli ? '⭐' : ''}${o.freeWash ? '🎁' : ''}</b><small>${fJam(o.masaDibuat)} · ${esc(o.no||'')} · ${esc(o.pakej)}${(o.addon||[]).length ? ' + ' + o.addon.map(a => esc(a.nama)).join(', ') : ''}</small></div>
      <div style="text-align:right"><span class="tag ${o.status==='Selesai'?'ok':o.status==='Batal'?'bad':'warn'}">${o.status === 'Selesai' ? 'Dibayar' : esc(o.status)}</span><br><small class="muted">${o.status === 'Batal' ? '—' : 'Komisen ' + RM(o.komisen)}</small></div></div>`).join('') || '<p class="muted">Belum ada order hari ini.</p>'}
      <p class="muted" style="margin-bottom:0">Komisen dikira bila pelanggan <b>sudah bayar</b> di kaunter, dan masuk ke gaji anda di Akaun.</p></div>`;
  pasangPilihCaw();
  if($('#btnKeHadir')) $('#btnKeHadir').onclick = () => { tab = 'Kehadiran'; renderNav(); render(); };
  if($('#btnOrderBaru')) $('#btnOrderBaru').onclick = borangOrder;
}

function borangOrder(){
  muatGambar();
  const L = {pakej: itemTK('pakej'), kenderaan: itemTK('kenderaan'), addon: itemTK('addon')};
  if(!L.pakej.length) return toast('Pakej belum ditetapkan di kaunter');
  if(!L.kenderaan.length) L.kenderaan = [{id:'k0', nama:'Kereta', harga:0}];
  const pakejFW = () => L.pakej.find(p => p.id === TK.pakejFreeWash) || L.pakej[0];
  const d = {pakej:null, kenderaan:0, addon:new Set(), ahli:null, calon:[], fw:null, moto:null, bikeItem:null, foto:{plat:'', emblem:'', calar:[]}};
  const gb = x => { const g = GBR?.[x.id] || gambarAsal(x.id); return g ? `<img src="${g}" alt="" loading="lazy">` : ''; };
  $('#app').dataset.sibuk = '1'; window.scrollTo(0,0);
  $('#app').innerHTML = `<div class="card"><div class="between"><h3 style="margin:0">🧾 Order baru — ${esc(namaCaw(cawO))}</h3><button class="btn" id="oBatal" style="padding:8px 12px;font-size:13px">✕ Batal</button></div>
    <label style="display:block;margin-top:10px">No. plat *</label>
    <div class="row" style="flex-wrap:nowrap"><input id="oPlat" autocapitalize="characters" autocomplete="off" placeholder="cth VAB 1234" style="text-transform:uppercase;font-size:22px;font-weight:800;flex:1"><button class="btn" id="oCari" title="Cari ahli">🔍</button><button class="btn" id="oImbas" title="Imbas kad ahli">📷</button></div>
    <div id="oLama"></div><div id="oAhli"></div>
    <div class="grid2"><div><label>Nama pelanggan *</label><input id="oNama" autocomplete="off"></div><div><label>No. telefon *</label><input id="oTel" type="tel" inputmode="tel" placeholder="01x-xxxxxxx"></div></div>
    <div id="oDaftarBox"></div>
    <label>Jenis kenderaan</label><div class="choices" id="cKend">${L.kenderaan.map((k,i) => `<button class="choice ${i===0?'sel':''}" data-i="${i}"><b>${esc(k.nama)}</b><span>${k.harga ? (k.harga > 0 ? '+' : '−') + RM(Math.abs(k.harga)) : 'harga asas'}</span></button>`).join('')}</div>
    <label>🏍️ Motosikal</label><div class="choices" id="cMoto">${BIKE_JENIS.map(m => `<button class="choice" data-m="${m.id}"><b>🏍️ ${esc(m.nama)}</b><span>${esc(m.ket)}</span></button>`).join('')}</div>
    <div id="oPakejBox"><label>Pakej *</label><div class="choices" id="cPakej">${L.pakej.map((p,i) => `<button class="choice" data-i="${i}">${gb(p)}<b>${esc(p.nama)}</b><span data-hp="${i}">${RM(hargaPakejK(p, L.kenderaan[0]) ?? 0)}${p.minit ? ` · ~${p.minit} min` : ''}</span></button>`).join('')}</div></div>
    <div id="oBikeBox" hidden><label>🏍️ Servis Bike Wash *</label><div class="choices" id="cBike"></div><label>Harga Bike Wash (RM) * <small class="muted">— boleh diubah</small></label><input id="oBikeHarga" type="number" inputmode="decimal" min="0" step="0.5" placeholder="cth: 15" style="font-size:22px;font-weight:800"></div>
    ${L.addon.length ? `<label class="oAddonL">Add-on</label><div class="choices" id="cAddon">${L.addon.map((a,i) => `<button class="choice" data-i="${i}">${gb(a)}<b>${esc(a.nama)}</b><span data-ha="${i}">+${RM(hargaAddonK(a, L.kenderaan[0]) ?? 0)}</span></button>`).join('')}</div>` : ''}
    <label>📸 Gambar kenderaan</label>
    <div class="fotogrid">
      <label class="foto" id="fPlat"><input type="file" accept="image/*" capture="environment" data-foto="plat"><span>📸<b>Plat *</b></span></label>
      <label class="foto" id="fEmblem"><input type="file" accept="image/*" capture="environment" data-foto="emblem"><span>📸<b>Emblem *</b></span></label>
      <label class="foto"><input type="file" accept="image/*" capture="environment" data-foto="calar"><span>📸<b>Calar / kemik</b>disyorkan</span></label>
    </div><div class="thumbs" id="fCalarList"></div>
    <div class="muted" style="font-size:12.5px;margin:4px 0">📷 Ada calar, kemik atau kecacatan? Ambil gambar sebelum servis — bukti keadaan asal kenderaan.</div>
    <div class="grid2">${(TK.bay||[]).length ? `<div><label>Bay</label><select id="oBay">${TK.bay.map(b => `<option>${esc(b)}</option>`).join('')}</select></div>` : ''}<div><label>Catatan</label><input id="oCat" placeholder="cth calar pintu kiri"></div></div>
    <div id="oAkuanBox">${htmlAkuan()}</div>
    <div class="totalbar"><span>Jumlah</span><b id="oJum">RM 0.00</b></div>
    <div class="muted" id="oKom" style="text-align:right;margin:-2px 2px 10px"></div>
    <button class="btn emas big" id="oSimpan">SIMPAN ORDER</button></div>`;

  const kira = () => {
    if(d.moto){ const hb = Math.round((Number(val('#oBikeHarga')) || 0) * 100) / 100; $('#oJum').innerHTML = RM(hb); $('#oKom').textContent = ''; return; }
    const p = L.pakej[d.pakej], k = L.kenderaan[d.kenderaan], fw = !!d.fw;
    L.pakej.forEach((x,i) => { const h = hargaPakejK(x, k), e = $(`[data-hp="${i}"]`); if(e) e.textContent = h == null ? 'harga ikut permintaan' : RM(h) + (x.minit ? ` · ~${x.minit} min` : ''); });
    L.addon.forEach((x,i) => { const h = hargaAddonK(x, k), e = $(`[data-ha="${i}"]`); if(e) e.textContent = h == null ? 'tiada' : '+' + RM(h); });
    const asas = p ? (hargaPakejK(p, k) ?? 0) : 0;
    const addon = [...d.addon].map(i => ({...L.addon[i], harga: hargaAddonK(L.addon[i], k) ?? 0}));
    const j = (fw ? 0 : asas) + addon.reduce((t,a) => t + a.harga, 0);
    $('#oJum').innerHTML = fw ? `${RM(j)} <small style="font-size:12px;font-weight:600">· 🎁 Free Wash</small>` : RM(j);
    $('#oKom').textContent = p ? `💰 Komisen anda: ${RM(hargaKom(p, addon, fw))}` : '';
  };
  const pilih = (box, key, multi) => $$(`${box} .choice`).forEach(b => b.onclick = () => {
    const i = +b.dataset.i;
    if(multi){ d.addon.has(i) ? d.addon.delete(i) : d.addon.add(i); b.classList.toggle('sel'); }
    else {
      if(key === 'pakej' && d.fw && L.pakej[i]?.id !== pakejFW()?.id) return toast(`Free Wash hanya untuk pakej ${pakejFW()?.nama}. Matikan Free Wash dahulu.`);
      d[key] = i; $$(`${box} .choice`).forEach(x => x.classList.toggle('sel', x === b));
    }
    kira();
  });
  pilih('#cKend','kenderaan'); pilih('#cPakej','pakej'); if(L.addon.length) pilih('#cAddon', null, true);
  // 🏍️ Motosikal: pilih saiz → senarai servis Bike Wash ikut harga saiz (sama seperti kaunter)
  $('#oBikeHarga').oninput = () => kira();
  const lukisBike = () => {
    $('#cBike').innerHTML = senaraiBike().map((b,i) => `<button class="choice ${i === d.bikeItem ? 'sel' : ''}" data-bi="${i}">${gb(b)}<b>${esc(b.nama)}</b><span>${RM(hargaBikeK(b, d.moto))}${b.minit ? ` · ~${b.minit} min` : ''}</span></button>`).join('');
    $$('#cBike [data-bi]').forEach(b => b.onclick = () => { d.bikeItem = +b.dataset.bi; $('#oBikeHarga').value = hargaBikeK(senaraiBike()[d.bikeItem], d.moto) || ''; lukisBike(); kira(); });
  };
  const paparMod = () => { const m = !!d.moto;
    $('#oPakejBox').hidden = m; $('#oBikeBox').hidden = !m;
    if($('#cAddon')){ $('#cAddon').style.display = m ? 'none' : ''; const l = $('.oAddonL'); if(l) l.style.display = m ? 'none' : ''; }
    $$('#cMoto [data-m]').forEach(b => b.classList.toggle('sel', b.dataset.m === d.moto));
    $('#fEmblem').style.display = m ? 'none' : ''; if(m) lukisBike(); };
  $$('#cMoto [data-m]').forEach(b => b.onclick = () => {
    if(d.fw) return toast('Free Wash tidak boleh untuk motosikal. Matikan Free Wash dahulu.');
    d.moto = b.dataset.m; d.pakej = 'bike'; d.addon = new Set();
    $$('#cKend .choice, #cPakej .choice, #cAddon .choice').forEach(c => c.classList.remove('sel'));
    if(d.bikeItem != null) $('#oBikeHarga').value = hargaBikeK(senaraiBike()[d.bikeItem], d.moto) || '';
    paparMod(); kira(); });
  $$('#cKend .choice').forEach(b => b.addEventListener('click', () => { if(!d.moto) return; d.moto = null; d.pakej = null; d.bikeItem = null; $('#oBikeHarga').value = ''; paparMod(); kira(); }));

  // ---- Lion Members ----
  const ahliCol = () => collection(store, 'ahli');
  const lukisAhli = () => {
    const box = $('#oAhli'), a = d.ahli;
    if(!a && d.calon.length > 1){
      box.innerHTML = `<div class="notice">Beberapa ahli guna plat ini — pilih:<br>${d.calon.map((c,i) => `<button class="btn" data-calon="${i}" style="margin-top:6px;padding:8px 10px;font-size:13px">${esc(c.nama)} · ${esc(paparTelefon(c.telefon))}</button>`).join(' ')}</div>`;
      $$('[data-calon]').forEach(b => b.onclick = () => pilihAhli(d.calon[+b.dataset.calon]));
    } else if(!a) box.innerHTML = '';
    else {
      const k = keadaanKad(a), fwp = pakejFW();
      box.innerHTML = `<div class="ahlikad"><div class="between"><div><b>⭐ Lion Member · ${esc(a.kod)}</b><br><span class="muted">${esc(a.nama)} · ${esc(paparTelefon(a.telefon))}</span></div><button class="btn" id="oLepas" style="padding:6px 10px">✕</button></div>
        <div class="copbar">${Array.from({length:KAD.saiz}, (_,i) => `<i class="${i < k.bil ? 'on' : ''} ${KAD.ganjaranPada.includes(i+1) ? 'g' : ''}"></i>`).join('')}<span>${k.bil}/${KAD.saiz}</span></div>
        ${k.freeWash.length ? `<button type="button" class="btn-fw ${d.fw ? 'on' : ''}" id="oFW">${d.fw ? '✅ FREE WASH DIPILIH — tekan untuk batal' : `🎁 TEBUS FREE WASH (${k.freeWash.length} ada)`}<small>Pakej ${esc(fwp?.nama || '')} · disahkan di Queue (pekerja berkuasa 🎁) atau kaunter</small></button>` : `<div class="muted">Lagi ${k.lagiUntukGanjaran} cop untuk Free Wash</div>`}</div>`;
      $('#oLepas').onclick = () => { d.ahli = null; d.fw = null; lukisAhli(); lukisDaftar(); kira(); };
      if($('#oFW')) $('#oFW').onclick = () => {
        if(!d.fw){
          const i = L.pakej.findIndex(p => p.id === fwp?.id);
          if(i < 0) return toast('Pakej Free Wash belum ditetapkan di kaunter');
          if(d.moto) return toast('Free Wash tidak boleh untuk motosikal');
          d.fw = {fwId: [...k.freeWash].sort((x,y) => x.tamat - y.tamat)[0].id}; d.pakej = i;
          $$('#cPakej .choice').forEach((x,j) => x.classList.toggle('sel', j === i));
          toast('🎁 Free Wash dipilih — pakej ' + (fwp?.nama || ''));
        } else d.fw = null;
        lukisAhli(); kira();
      };
    }
  };
  const lukisDaftar = () => {
    $('#oDaftarBox').innerHTML = d.ahli ? '' : htmlNotisSetuju();
  };
  const pilihAhli = a => { d.ahli = a; d.calon = []; d.fw = null; $('#oNama').value = a.nama || ''; $('#oTel').value = paparTelefon(a.telefon); lukisAhli(); lukisDaftar(); kira(); };
  const cariAhli = async (medan, nilai) => {
    try{ const r = await getDocs(query(ahliCol(), where(medan, medan === 'plat' ? 'array-contains' : '==', nilai))); return r.docs.map(x => ({id:x.id, ...x.data()})); }
    catch(e){ console.error(e); return []; }
  };
  let tunda;
  $('#oPlat').oninput = () => { clearTimeout(tunda); const p = normPlat(val('#oPlat')); if($('#oLama')) $('#oLama').innerHTML = ''; if(p.length < 3 || d.ahli) return;
    tunda = setTimeout(async () => { const l = await cariAhli('plat', p); if(normPlat(val('#oPlat')) !== p) return; d.calon = l; if(l.length === 1) pilihAhli(l[0]); else lukisAhli();
        const lm = l.length ? null : await cariRekodLama(store, {getDoc, doc}, p); if(normPlat(val('#oPlat')) !== p) return;
        $('#oLama').innerHTML = htmlRekodLama(lm); if(lm?.n && !val('#oNama')) $('#oNama').value = lm.n; }, 500); };
  $('#oTel').onchange = async () => { if(d.ahli) return; const t = normTelefon(val('#oTel')); if(!telefonSah(t)) return;
    const l = await cariAhli('telefon', t); if(l.length){ pilihAhli(l[0]); toast(`⭐ ${l[0].nama} sudah ahli (${l[0].kod})`); } };
  $('#oCari').onclick = async () => {
    const q = prompt('Cari Lion Member: no. telefon atau kod ahli (cth SMAB12CD)'); if(!q) return;
    const kod = q.trim().toUpperCase();
    const l = /^SM[A-Z0-9]{6}$/.test(kod) ? await cariAhli('kod', kod) : await cariAhli('telefon', normTelefon(q));
    if(!l.length) return toast('Ahli tidak dijumpai');
    pilihAhli(l[0]);
  };
  $('#oImbas').onclick = () => imbasKod(async kod => { const l = await cariAhli('kod', kod); if(!l.length) return toast(`Kod ${kod} tidak dijumpai`); pilihAhli(l[0]); });
  lukisDaftar(); kira();

  // ---- Gambar ----
  $$('[data-foto]').forEach(inp => inp.onchange = async () => {
    const f = inp.files[0]; inp.value = ''; if(!f) return;
    try{
      const g = await capGambar(f, null, 720, 0.6), jenis = inp.dataset.foto;
      if(jenis === 'calar'){
        if(d.foto.calar.length >= 4) return toast('Maksimum 4 gambar calar');
        d.foto.calar.push(g);
        $('#fCalarList').innerHTML = d.foto.calar.map((x,i) => `<img src="${x}" data-buang="${i}" title="Tekan untuk buang">`).join('');
        $$('[data-buang]').forEach(im => im.onclick = () => { d.foto.calar.splice(+im.dataset.buang, 1); im.remove(); });
      } else { d.foto[jenis] = g; const el = inp.closest('.foto'); el.classList.add('ada'); el.style.backgroundImage = `url(${g})`; }
    }catch(_){ toast('Gagal membaca gambar'); }
  });

  $('#oBatal').onclick = () => { if(confirm('Batalkan order ini?')){ $('#app').dataset.sibuk = ''; render(); } };

  // ---- Simpan ----
  $('#oSimpan').onclick = async () => {
    const plat = paparPlat(val('#oPlat')), nama = val('#oNama'), tel = normTelefon(val('#oTel'));
    if(!plat) return toast('Sila masukkan no. plat');
    if(!nama) return toast('Sila isi nama pelanggan');
    if(!telefonSah(tel)) return toast('No. telefon tidak sah (cth 012-3456789)');
    if(d.pakej === null) return toast('Sila pilih pakej');
    if(!$('#oAkuan')?.checked) return toast('Sila tandakan akuan pelanggan (keadaan kenderaan & barang berharga)');
    const bike = d.pakej === 'bike', hargaBike = Math.round((Number(val('#oBikeHarga')) || 0) * 100) / 100;
    if(bike && !(hargaBike > 0)) return toast('Sila pilih servis Bike Wash atau masukkan harga');
    if(!d.foto.plat || (!bike && !d.foto.emblem)) return toast(bike ? 'Sila ambil gambar plat motosikal' : 'Sila ambil gambar plat dan emblem kenderaan');
    if(!jamKerja(hadirHariIni).masihMasuk) return toast('Anda perlu punch in dahulu');
    const ada = orderHari.find(o => o.aktif && normPlat(o.plat) === normPlat(plat));
    if(ada) return toast(`${plat} sudah dalam queue (order ${ada.no}${ada.mo ? ' oleh ' + ada.mo.nama : ''})`);
    if(!navigator.onLine) return toast('⚠ Tiada internet. Order perlu online.');
    const bItem = bike && d.bikeItem != null ? senaraiBike()[d.bikeItem] : null, mj = BIKE_JENIS.find(m => m.id === d.moto);
    const p = bike ? {id: 'bike-wash', nama: bItem ? `Bike Wash — ${bItem.nama}` : 'Bike Wash', harga: hargaBike} : L.pakej[d.pakej];
    const k = bike ? {nama: `Motosikal ${mj?.nama || ''}`.trim(), harga: 0} : (L.kenderaan[d.kenderaan] || {nama:'', harga:0});
    const hp = bike ? hargaBike : hargaPakejK(p, k);
    if(hp == null) return toast(`${p.nama}: harga ikut permintaan bagi ${k.nama}. Rujuk kaunter.`);
    const addon = bike ? [] : [...d.addon].map(i => ({id: L.addon[i].id, nama: L.addon[i].nama, harga: hargaAddonK(L.addon[i], k) ?? 0}));
    const tambah = r2(hp - p.harga);
    const fw = !bike && d.fw && d.ahli ? {fwId: d.fw.fwId, nilai: r2(hp)} : null;
    const kasar = r2((fw ? 0 : hp) + addon.reduce((t,a) => t + a.harga, 0));
    const t = hariOperasi(), no = `${t.slice(5,7)}${t.slice(8,10)}-${pad(orderHari.length + 1, 3)}`;
    $('#oSimpan').disabled = true; $('#oSimpan').textContent = 'Menyimpan…';
    try{
      let ahli = d.ahli;
      // Pelanggan tiada rekod → automatik Lion Members (no. telefon diberi = bersetuju, notis dipapar)
      if(!ahli){
        const ad = await getDoc(doc(collection(store, 'ahli_telefon'), tel));
        if(ad.exists()){ const s2 = await getDoc(doc(ahliCol(), ad.data().token)); if(s2.exists()) ahli = {id:s2.id, ...s2.data()}; }
        if(!ahli){
          const token = buatToken(), baru = ahliBaru({nama, telefon: tel, plat:[normPlat(plat)], kenderaan:[{plat, jenis:k.nama}], cawanganUtama: cawO, setujuPromosi: !!$('#oPromo')?.checked && !$('#oTolakWA')?.checked, oleh: `${saya.nama} (MO ${cawO})`, persetujuan: {oleh: saya.nama, tolakWA: !!$('#oTolakWA')?.checked}});
          const b = writeBatch(store);
          b.set(doc(ahliCol(), token), baru); b.set(doc(collection(store, 'ahli_telefon'), tel), {token});
          await b.commit();
          ahli = {id: token, ...baru};
        }
      }
      if(ahli && !(ahli.plat || []).includes(normPlat(plat))) updateDoc(doc(ahliCol(), ahli.id), {plat: arrayUnion(normPlat(plat)), kenderaan: arrayUnion({plat, jenis:k.nama})}).catch(console.error);
      if(ahli) setDoc(doc(store, 'ahli_masuk', kunciMasuk(ahli.telefon || tel, plat)), {token: ahli.id}).catch(console.error);
      const ref = doc(LS(cawO,'order'));
      const data = {no, plat, nama, telefon: tel, kenderaan: k.nama, tambahanKenderaan: fw ? 0 : tambah, pakejId: p.id, pakej: p.nama, hargaPakej: fw ? 0 : p.harga, addon,
        jumlahKasar: kasar, diskaun: 0, jumlah: kasar, bay: val('#oBay') || '', catatan: val('#oCat'), status: 'Menunggu', aktif: true,
        ahli: ahli ? {id: ahli.id, kod: ahli.kod, nama: ahli.nama} : null, freeWash: fw, akuan: rekodAkuan(saya.nama),
        mo: {id: saya.id, nama: saya.nama, idStaf: saya.idStaf || ''}, moId: saya.id, komisen: hargaKom(p, addon, fw),
        gambar: {plat: true, emblem: !bike, calar: d.foto.calar.length}, sumber: 'apps-pekerja', ...(bike ? {bike: {jenis: d.moto, servis: bItem?.id || null}} : {}),
        tarikh: t, bulan: t.slice(0,7), dibuatOleh: `${saya.nama} (MO)`, dibuat: serverTimestamp(), masaDibuat: Date.now()};
      await setDoc(ref, data);
      KT.cermin({...data, id: ref.id}, cawO);
      const foto = {plat: d.foto.plat, emblem: d.foto.emblem, calar: d.foto.calar, tarikh: t};
      setDoc(doc(LS(cawO,'order_gambar'), ref.id), foto).catch(onErr);
      selepasOrder({...data, id: ref.id}, foto);
    }catch(e){ console.error(e); onErr(e); $('#oSimpan').disabled = false; $('#oSimpan').textContent = 'SIMPAN ORDER'; }
  };
}

function selepasOrder(o, foto){
  const caw = CAWANGAN.find(c => c.id === cawO) || infoCaw();
  const teks = `🦁 *${caw.nama}* — Order ${o.no}\nPlat: *${o.plat}* (${o.kenderaan})\nPakej: ${o.pakej}${o.freeWash ? ' 🎁 FREE WASH' : ''}${(o.addon||[]).length ? '\nAdd-on: ' + o.addon.map(a => a.nama).join(', ') : ''}\nJumlah: ${RM(o.jumlah)}\nPelanggan: ${o.nama}${o.ahli ? ' ⭐ ' + o.ahli.kod : ''}${o.telefon ? '\n📞 Tel: +' + normTelefon(o.telefon) : ''}${o.bay ? '\nBay: ' + o.bay : ''}\nMO: ${saya.idStaf} ${saya.nama}${o.catatan ? '\nCatatan: ' + o.catatan : ''}`;
  $('#app').innerHTML = `<div class="card center"><h3>✅ Order ${esc(o.no)} disimpan</h3><div class="syif">${esc(o.plat)}</div>
    <div class="thumbs" style="justify-content:center">${[foto.plat, foto.emblem, ...foto.calar].filter(Boolean).map(x => `<img src="${x}">`).join('')}</div>
    <p class="muted">Order sudah masuk ke Queue kaunter. Komisen ${RM(o.komisen)} dikira bila pelanggan bayar.</p>
    <button class="btn pri big" id="mWa">📤 Kongsi ke WhatsApp group</button>
    <button class="btn big" id="mOk" style="margin-top:8px">Selesai</button></div>`;
  $('#mOk').onclick = () => { $('#app').dataset.sibuk = ''; render(); };
  $('#mWa').onclick = async () => {
    try{
      const fail = await Promise.all([foto.plat, foto.emblem, ...foto.calar].filter(Boolean).map(async (x,i) => new File([await (await fetch(x)).blob()], `${normPlat(o.plat)}-${i+1}.jpg`, {type:'image/jpeg'})));
      if(navigator.canShare && navigator.canShare({files: fail})) await navigator.share({files: fail, text: teks});
      else window.open('https://wa.me/?text=' + encodeURIComponent(teks), '_blank');
    }catch(e){ if(e.name !== 'AbortError') window.open('https://wa.me/?text=' + encodeURIComponent(teks), '_blank'); }
  };
}

// Imbas QR dengan kamera belakang. iPhone tiada BarcodeDetector → guna jsQR.
let jsQR = null;
async function imbasQR(tajuk, cocok){
  return new Promise(async selesai => {
    let strim, henti = false;
    const lapis = document.createElement('div');
    lapis.style.cssText = 'position:fixed;inset:0;background:#000e;z-index:90;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;gap:10px';
    lapis.innerHTML = `<b style="color:#fff;text-align:center">${esc(tajuk)}</b><video playsinline muted style="width:100%;max-width:420px;border-radius:14px;background:#000"></video><canvas style="display:none"></canvas><button class="btn">Batal</button>`;
    document.body.appendChild(lapis);
    const tutup = hasil => { if(henti) return; henti = true; strim?.getTracks().forEach(t => t.stop()); lapis.remove(); selesai(hasil); };
    lapis.querySelector('button').onclick = () => tutup(null);
    try{
      strim = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
      const v = lapis.querySelector('video'); v.srcObject = strim; await v.play();
      let det = null;
      if('BarcodeDetector' in window){ try{ det = new BarcodeDetector({formats:['qr_code']}); }catch(_){} }
      if(!det && !jsQR){ try{ jsQR = (await import('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/+esm')).default; }catch(e){ toast('Pengimbas QR tidak dapat dimuat — semak internet'); return tutup(null); } }
      const cv = lapis.querySelector('canvas'), cx = cv.getContext('2d', {willReadFrequently: true});
      const loop = async () => {
        if(henti) return;
        try{
          let teks = '';
          if(det){ const r = await det.detect(v); teks = r[0]?.rawValue || ''; }
          else if(v.videoWidth){ cv.width = Math.min(640, v.videoWidth); cv.height = Math.round(v.videoHeight * cv.width / v.videoWidth); cx.drawImage(v, 0, 0, cv.width, cv.height); teks = jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height)?.data || ''; }
          const hasil = teks && cocok(teks);
          if(hasil) return tutup(hasil);
        }catch(_){}
        setTimeout(() => requestAnimationFrame(loop), 120);
      };
      loop();
    }catch(e){ toast('Kamera tidak dapat dibuka: ' + e.message); tutup(null); }
  });
}
async function imbasKod(onKod){
  const k = await imbasQR('📷 Imbas QR kad Lion Members', t => (t.match(/SM[A-Z0-9]{6}/) || [])[0]);
  if(k) onKod(k);
  else if(k === undefined){ const m = prompt('Taip kod ahli (cth SMAB12CD):'); if(m) onKod(m.trim().toUpperCase()); }
}

// ---------------- KEHADIRAN (punch in / out) ----------------
const syifHari = t => syifDari(tetapan, roster[t]?.syif?.[saya.id] || '');
const tempatHari = t => tempatStaf(roster[t], saya.id);
const stesenAda = () => (tetapan.stesen || []).length > 0;
const punchBebas = () => !!saya?.punchBebas || !stesenAda();
function viewKehadiran(){
  const k = jamKerja(hadirHariIni), sy = syifHari(hariIni()), malam = lepasTengahMalam();
  // 🕛 Punch out automatik 12 malam. Syif pagi (tamat sebelum 12 malam) ada butang 🌇 TAMAT SYIF.
  const tamat = k.masihMasuk && bolehTamatSyif(sy, masaMs(k.masuk)), ot = otAutomatik(hariIni(), k, sy), caraPunch = punchBebas() ? 'Selfie — masa & lokasi semasa direkod' : 'Imbas QR di stesen bertugas, kemudian selfie';
  const lw = minitLewat(k.masuk, hariIni(), sy);
  $('#app').innerHTML = `<div class="card center"><div class="muted">${fTarikhPendek(hariIni())} ${hariIni().slice(0,4)}</div><div class="jam" id="jamBesar"></div>
      <div class="muted">Syif hari ini: <b>${sy ? esc(sy.nama) + (sy.mula ? ` ${sy.mula}–${sy.tamat}` : '') : 'tiada dalam roster'}</b>${tempatHari(hariIni()) ? `<br>Tempat bertugas: <b>${esc(labelTempat(tetapan, tempatHari(hariIni())))}</b>` : ''}</div></div>
    ${k.masihMasuk ? `${tamat ? `<button class="punch keluar" id="btnTamat">🌇 TAMAT SYIF<small>${caraPunch}</small></button><p class="muted center" style="margin:8px 0">Tekan semasa balik. Kerja selepas waktu tamat syif direkod sebagai OT. Jika terlupa tekan, tiada OT dikira.</p>`
        : `<div class="card center"><h3 style="margin:0">✅ Anda sudah punch in</h3><p class="muted" style="margin:6px 0 0">🕛 Punch out direkod automatik pada 12:00 malam. Jika balik awal, maklumkan pengurus.</p></div>`}`
      : malam ? `<div class="card center"><h3 style="margin:0">🕛 Punch out sudah direkod automatik</h3><p class="muted" style="margin:6px 0 0">Punch in dibuka semula pada 4:00 pagi.</p></div>`
      : k.keluar ? `<div class="card center"><h3 style="margin:0">✅ Syif tamat ${fJam(masaMs(k.keluar))}</h3><p class="muted" style="margin:6px 0 0">Terima kasih. Rekod hari ini sudah lengkap.</p>${ot ? `<p style="margin:6px 0 0"><b>⏱ OT ${fMinit(ot)}</b> direkod</p>` : ''}</div><button class="btn big" id="btnPunch">📸 Punch in semula (syif kedua)</button>`
      : `<button class="punch masuk" id="btnPunch">📸 PUNCH IN<small>${caraPunch}</small></button>`}
    <div class="card" style="margin-top:12px"><div class="between"><h3 style="margin:0">Hari ini</h3>${k.rekod.length ? `<span class="tag ok" id="jamHari">${fMinit(k.minit + k.berjalan)}${k.masihMasuk ? ' · sedang bekerja' : ''}</span>` : ''}</div>
      ${lw > 5 ? `<div class="notice" style="margin-top:8px">Lewat ${lw} minit</div>` : ''}
      ${k.rekod.map(r => `<div class="item"><div><b>${r.jenis === 'masuk' ? '🟢 MASUK' : '🔴 KELUAR'} ${fJam(masaMs(r))}</b><small>${r.stesenNama ? `🏷 ${esc(namaCaw(r.cawangan))} · ${esc(r.stesenNama)}${r.bukanJadual ? ' · <b style="color:var(--merah)">bukan stesen jadual</b>' : ''} · ` : r.cawangan ? esc(namaCaw(r.cawangan)) + ' · ' : ''}${r.gps ? `📍 ${r.jarak != null && !r.stesenNama ? r.jarak + 'm dari kedai' : 'lokasi direkod'} (±${r.gps.acc}m)` : '📍 tiada GPS'}${r.luarKawasan ? ' · <b style="color:var(--merah)">luar kawasan</b>' : ''}</small></div></div>`).join('') || '<p class="muted">Belum punch in hari ini.</p>'}</div>`;
  const tick = () => { const j = $('#jamBesar'); if(j) j.textContent = new Date().toLocaleTimeString('en-GB'); const h = $('#jamHari'); if(h && k.masihMasuk){ const k2 = jamKerja(hadirHariIni); h.textContent = `${fMinit(k2.minit + k2.berjalan)} · sedang bekerja`; } };
  tick(); clearInterval(window._jam); window._jam = setInterval(tick, 1000);
  if($('#btnPunch')) $('#btnPunch').onclick = () => mulaPunch('masuk');
  if($('#btnTamat')) $('#btnTamat').onclick = () => {
    const kini = new Date().toTimeString().slice(0, 5), habis = sy?.tamat || '18:00';
    if(kini < habis && !confirm(`Syif anda tamat pukul ${habis}. Sekarang ${kini}.\nTamat syif awal? Jam kerja dikira sehingga sekarang sahaja.`)) return;
    mulaPunch('keluar');
  };
}

let gpsJanji = null;
function dapatGPS(){
  return new Promise(res => {
    if(!navigator.geolocation) return res({ralat:'GPS tidak disokong'});
    navigator.geolocation.getCurrentPosition(p => res({lat:+p.coords.latitude.toFixed(6), lng:+p.coords.longitude.toFixed(6), acc:Math.round(p.coords.accuracy)}),
      e => res({ralat: e.code === 1 ? 'Kebenaran lokasi ditolak' : 'Lokasi tidak dapat dikesan'}), {enableHighAccuracy:true, timeout:15000, maximumAge:0});
  });
}
function bukaSelfie(jenis, stesen){
  const inp = $('#kamera'); inp.value = '';
  inp.onchange = () => { const f = inp.files[0]; if(f) prosesPunch(jenis, f, stesen); };
  inp.click();                           // buka kamera depan
}
async function mulaPunch(jenis){
  if(!navigator.onLine) return toast('⚠ Tiada internet. Punch perlu online supaya masa server direkod.');
  gpsJanji = dapatGPS();                 // mula cari lokasi serentak
  if(punchBebas()) return bukaSelfie(jenis, null);
  // Punch card di stesen: imbas QR yang ditampal di stesen bertugas
  const q = await imbasQR(`📷 Imbas QR stesen untuk ${jenis === 'masuk' ? 'PUNCH IN' : 'TAMAT SYIF'}`, t => bacaQRStesen(t));
  if(!q) return;
  const stesen = (tetapan.stesen || []).find(x => x.id === q.id);
  if(!stesen || stesen.kunci !== q.kunci) return toast('⚠ QR stesen tidak sah atau sudah ditukar. Minta pengurus cetak QR terkini.');
  const tp = tempatHari(hariIni()), lain = tp?.c && (tp.s ? tp.s !== stesen.id : tp.c !== stesen.c);
  $('#app').dataset.sibuk = '1';
  $('#app').innerHTML = `<div class="card center"><h3>✅ Stesen dikenal pasti</h3><div class="syif">${esc(namaCaw(stesen.c))} · ${esc(stesen.nama)}</div>
    ${lain ? `<div class="notice" style="margin-top:8px">Jadual anda hari ini: <b>${esc(labelTempat(tetapan, tp))}</b>. Punch di stesen ini akan ditanda "bukan stesen jadual".</div>` : ''}
    <button class="punch ${jenis}" id="btnSelfie" style="margin-top:12px">📸 AMBIL SELFIE<small>untuk ${jenis === 'masuk' ? 'PUNCH IN' : 'TAMAT SYIF'}</small></button>
    <button class="btn big" id="btnBatalP" style="margin-top:8px">Batal</button></div>`;
  $('#btnSelfie').onclick = () => bukaSelfie(jenis, stesen);
  $('#btnBatalP').onclick = () => { $('#app').dataset.sibuk = ''; render(); };
}
async function prosesPunch(jenis, fail, stesen){
  // gambar mesti baru diambil (bukan dari galeri lama)
  if(fail.lastModified && Date.now() - fail.lastModified > 3*60*1000) return toast('⚠ Gambar mesti diambil sekarang dengan kamera, bukan dari galeri.');
  $('#app').dataset.sibuk = '1';
  $('#app').innerHTML = `<div class="card center"><h3>${jenis === 'masuk' ? 'PUNCH IN' : 'TAMAT SYIF'}</h3><p class="muted" id="stat">📍 Mendapatkan lokasi…</p></div>`;
  try{
    const g = await gpsJanji;
    const gps = g && !g.ralat ? g : null;
    const kedai = tetapan.lokasi, jarak = gps && kedai ? jarakMeter(gps, kedai) : null;
    const luar = !stesen && !saya.punchBebas && jarak != null && jarak > (Number(tetapan.radius)||200);
    if(!gps && !confirm(`${g?.ralat || 'Lokasi tidak dapat dikesan'}.\nTeruskan tanpa GPS? Rekod akan ditanda "tiada GPS".`)) throw 'batal';
    if(luar && !confirm(`Anda berada kira-kira ${jarak}m dari kedai.\nTeruskan? Rekod akan ditanda "luar kawasan".`)) throw 'batal';
    $('#stat').textContent = '📷 Menyediakan gambar…';
    const sekarang = new Date(), cw = stesen?.c || cawKini(), caw = CAWANGAN.find(c => c.id === cw) || infoCaw();
    const tp = tempatHari(hariIni()), bukanJadual = !!(stesen && tp?.c && (tp.s ? tp.s !== stesen.id : tp.c !== stesen.c));
    const gambar = await capGambar(fail, [
      `${jenis === 'masuk' ? 'MASUK' : 'KELUAR'}  ${sekarang.toLocaleDateString('en-GB')} ${sekarang.toLocaleTimeString('en-GB')}`,
      `${saya.idStaf} ${saya.nama} · ${caw.nama}${stesen ? ' · ' + stesen.nama : ''}`,
      gps ? `GPS ${gps.lat}, ${gps.lng} ±${gps.acc}m${jarak != null ? ` · ${jarak}m dari kedai` : ''}` : 'GPS: tiada'
    ]);
    $('#stat').textContent = '☁ Menghantar…';
    const t = hariIni(), ref = doc(K(saya.c,'kehadiran'));
    const d = {stafId:saya.id, idStaf:saya.idStaf||'', nama:saya.nama, cawangan:cw, jenis, tarikh:t, bulan:t.slice(0,7),
      masa: serverTimestamp(), masaPeranti: sekarang.getTime(), gps, luarKawasan: luar, peranti: navigator.userAgent.slice(0,120),
      ...(() => { const p = perantiSaya(saya.id); return p.id ? {perantiId: p.id, perantiBaru: p.baru} : {}; })(),   // 📱 rekod peranti (12 Dis 2026)
      ...(stesen ? {stesenId: stesen.id, stesenNama: stesen.nama, bukanJadual} : {bebas: true})};
    if(jarak != null) d.jarak = jarak;
    await setDoc(ref, d);
    await setDoc(doc(K(saya.c,'kehadiran_gambar'), ref.id), {data:gambar, stafId:saya.id, tarikh:t, masa: serverTimestamp()});
    $('#app').innerHTML = `<div class="card center"><h3>✅ ${jenis === 'masuk' ? 'Punch in' : 'Tamat syif'} berjaya</h3><img class="prev" src="${gambar}"><button class="btn pri big" id="btnOk">OK</button></div>`;
    $('#btnOk').onclick = () => { $('#app').dataset.sibuk = ''; render(); };
  }catch(e){
    $('#app').dataset.sibuk = '';
    if(e !== 'batal'){ console.error(e); toast('⚠ Gagal: ' + (e.code === 'permission-denied' ? 'akses ditolak (rules)' : e.message || e)); }
    render();
  }
}

// ---------------- MOHON (advance / claim / OT / cuti / tukar syif) ----------------
const JENIS_SEG = () => [...Object.entries(JENIS_MOHON), ['pj', {label:'Perjalanan', ikon:'🧳', ket:'Pendahuluan & tuntutan perjalanan / urusan luar (bukan gaji)'}]];
const segMohon = () => `<div class="seg" style="grid-template-columns:repeat(3,1fr)">${JENIS_SEG().map(([k,v]) => `<button class="${k===mohonJenis?'on':''}" data-j="${k}" style="font-size:12px"><b>${v.ikon}</b>${v.label}</button>`).join('')}</div>`;
const labelMohon = m => JENIS_MOHON[m.jenis] || JENIS_PJ[m.jenis] || {};
function senaraiMohonSaya(){
  return `<div class="card"><h3>Permohonan saya</h3>${mohonSaya.map(m => { const v = labelMohon(m); return `<div class="item"><div><b>${v.ikon||''} ${v.label||m.jenis} · ${m.jenis === 'ot' ? `${m.jamLulus ?? m.jam} jam` : m.jenis === 'cuti' ? `${fTarikhPendek(m.tarikh)}${m.hingga && m.hingga !== m.tarikh ? ' – ' + fTarikhPendek(m.hingga) : ''}` : m.jenis === 'tukar' ? `dengan ${esc(m.denganNama||'')}` : RM(m.amaunLulus ?? m.amaun)}</b>
      <small>${m.tarikh ? fTarikhPendek(m.tarikh) + ' · ' : ''}${m.sub ? esc(m.sub) + ' · ' : ''}${esc(m.sebab||'')}${m.catatanLulus ? ' · ' + esc(m.catatanLulus) : ''}</small></div>
      <span class="tag ${m.status==='lulus'?'ok':m.status==='tolak'?'bad':'warn'}">${STATUS_MOHON[m.status]||m.status}</span></div>`; }).join('') || '<p class="muted">Belum ada permohonan.</p>'}</div>`;
}
// 🧳 Pendahuluan perjalanan / urusan luar — mohon pendahuluan & hantar tuntutan resit (lulus oleh Dato' / Datin di Apps Pentadbiran)
function viewPJPekerja(){
  const tunggu = id => mohonSaya.filter(m => m.jenis === 'pjTuntut' && m.pendId === id && m.status === 'menunggu');
  const L = pjSaya.map(p => ({p, k: kiraPJ(p)})), aktif = L.filter(x => x.k.status !== 'selesai');
  const pilih = aktif.find(x => x.p.id === pjTuntutId);
  const kend = [...new Set(CAW.flatMap(c => TKall[c.id]?.kenderaanSyarikat || []))];
  const unitOpt = sel => UNIT_PJ.map(u => `<option value="${u.id}" ${u.id === sel ? 'selected' : ''}>${esc(u.nama)}</option>`).join('');
  const kad = ({p, k}) => { const t = tunggu(p.id), jt = t.reduce((s,m) => s + (Number(m.amaun)||0), 0);
    return `<div class="item" style="align-items:flex-start"><div><b>${esc(p.tujuan || 'Urusan luar')}</b>
      <small>Diberi ${fTarikhPendek(p.tarikh)} · ${RM(k.diberi)} · dituntut ${RM(k.dituntut)}${t.length ? ` · ⏳ ${t.length} resit dalam semakan (${RM(jt)})` : ''}${k.lewat ? ` · <b style="color:var(--merah)">${k.umur} hari — sila selesaikan</b>` : ''}</small>
      ${k.status !== 'selesai' ? `<button class="btn" data-pjt="${p.id}" style="margin-top:6px">🧾 Hantar resit</button>` : ''}</div>
      <div style="text-align:right"><b>${RM(k.baki)}</b><br><span class="tag ${k.status === 'selesai' ? 'ok' : 'warn'}">${STATUS_PJ[k.status]}</span></div></div>`; };
  const borang = pilih ? `<div class="card"><h3>🧾 Tuntutan — ${esc(pilih.p.tujuan || '')}</h3>
      <div class="muted" style="margin-bottom:8px">Baki pendahuluan: <b>${RM(pilih.k.baki)}</b>. Satu resit setiap tuntutan.</div>
      <div class="grid2"><div><label>Tarikh resit</label><input id="pjTarikh" type="date" value="${hariIni()}"></div><div><label>Amaun (RM)</label><input id="pjAmaun" type="number" inputmode="decimal" step="0.01" placeholder="0.00"></div></div>
      <div class="grid2"><div><label>Jenis</label><select id="pjSub">${SUB_PJ.map(x => `<option>${x}</option>`).join('')}</select></div><div><label>Unit</label><select id="pjUnit">${unitOpt(pilih.p.unit || 'pejabat')}</select></div></div>
      <label>Kenderaan (wajib untuk Petrol & Tol)</label><select id="pjKend"><option value="">—</option>${kend.map(x => `<option>${esc(x)}</option>`).join('')}<option>Kenderaan sendiri / sewa</option></select>
      <label>Keterangan</label><input id="pjKet" placeholder="cth: Hotel 1 malam / Petronas Gambang / makan tengah hari">
      <label>Gambar resit</label><input id="pjResit" type="file" accept="image/*"><img id="pjPrev" class="prev hidden">
      <button class="btn pri big" id="pjHantarT">HANTAR TUNTUTAN</button><button class="btn" id="pjBatal" style="margin-top:6px;width:100%">Batal</button></div>`
    : `<div class="card"><h3>🧳 Mohon pendahuluan perjalanan</h3>
      <div class="muted" style="margin-bottom:8px">Untuk urusan luar syarikat (penginapan, petrol & tol, makan). Bukan advance gaji — tidak dipotong dari gaji. Selepas perjalanan, hantar semua resit di sini.</div>
      <div class="grid2"><div><label>Tarikh perjalanan</label><input id="pjTarikh" type="date" value="${hariIni()}"></div><div><label>Amaun (RM)</label><input id="pjAmaun" type="number" inputmode="decimal" step="0.01" placeholder="0.00"></div></div>
      <label>Unit</label><select id="pjUnit">${unitOpt('pejabat')}</select>
      <label>Tujuan / urusan</label><textarea id="pjKet" rows="2" placeholder="cth: ambil stok sabun di KL, 2 hari 1 malam"></textarea>
      <button class="btn pri big" id="pjHantarM">HANTAR PERMOHONAN</button></div>`;
  $('#app').innerHTML = `<div class="card"><h3>📝 Permohonan baru</h3>${segMohon()}<div class="muted">Pendahuluan & tuntutan perjalanan / urusan luar — diluluskan oleh Dato' / Datin.</div></div>
    ${borang}
    <div class="card"><h3>🧳 Pendahuluan saya</h3>${L.map(kad).join('') || '<p class="muted">Tiada pendahuluan perjalanan.</p>'}
      ${aktif.length ? '<p class="muted">Baki positif: pulangkan lebihan kepada pejabat. Baki negatif: syarikat akan bayar beza.</p>' : ''}</div>
    ${senaraiMohonSaya()}`;
  $$('[data-j]').forEach(b => b.onclick = () => { mohonJenis = b.dataset.j; pjTuntutId = ''; viewMohon(); });
  $$('[data-pjt]').forEach(b => b.onclick = () => { pjTuntutId = b.dataset.pjt; viewMohon(); scrollTo(0, 0); });
  if($('#pjBatal')) $('#pjBatal').onclick = () => { pjTuntutId = ''; $('#app').dataset.sibuk = ''; viewMohon(); };
  $$('#app input, #app textarea, #app select').forEach(x => { x.onfocus = () => $('#app').dataset.sibuk = '1'; });
  let resit = '';
  if($('#pjResit')) $('#pjResit').onchange = async e => { const f = e.target.files[0]; if(!f) return; try{ resit = await capGambar(f, null, 800, 0.6); $('#pjPrev').src = resit; $('#pjPrev').classList.remove('hidden'); }catch(_){ toast('Gagal baca gambar'); } };
  const hantar = async (b, d) => { b.disabled = true;
    try{ await setDoc(doc(K(saya.c,'permohonan')), {stafId:saya.id, idStaf:saya.idStaf||'', nama:saya.nama, cawangan:saya.c, bulan:d.tarikh.slice(0,7), status:'menunggu', masa: serverTimestamp(), ...d});
      $('#app').dataset.sibuk = ''; pjTuntutId = ''; toast('✅ Dihantar — menunggu kelulusan Dato\' / Datin'); viewMohon(); }
    catch(e){ b.disabled = false; onErr(e); } };
  if($('#pjHantarM')) $('#pjHantarM').onclick = () => {
    const d = {jenis:'pjMohon', tarikh: val('#pjTarikh'), amaun: num('#pjAmaun'), unit: val('#pjUnit'), sebab: val('#pjKet')};
    if(!d.tarikh) return toast('Sila pilih tarikh'); if(!(d.amaun > 0)) return toast('Sila isi amaun'); if(!d.sebab) return toast('Sila nyatakan tujuan');
    hantar($('#pjHantarM'), d); };
  if($('#pjHantarT')) $('#pjHantarT').onclick = () => {
    const d = {jenis:'pjTuntut', pendId: pilih.p.id, tujuan: pilih.p.tujuan || '', tarikh: val('#pjTarikh'), amaun: num('#pjAmaun'), sub: val('#pjSub'), unit: val('#pjUnit'), kenderaan: val('#pjKend'), sebab: val('#pjKet'), resit};
    if(!d.tarikh) return toast('Sila pilih tarikh'); if(!(d.amaun > 0)) return toast('Sila isi amaun');
    if(d.sub === 'Petrol & Tol' && !d.kenderaan) return toast('Sila pilih kenderaan');
    if(!resit) return toast('Sila sertakan gambar resit'); if(!d.sebab) return toast('Sila isi keterangan');
    hantar($('#pjHantarT'), d); };
}
function viewMohon(){
  if(mohonJenis === 'pj') return viewPJPekerja();
  const J = JENIS_MOHON[mohonJenis];
  $('#app').innerHTML = `<div class="card"><h3>📝 Permohonan baru</h3>
    ${segMohon()}
    <div class="muted" style="margin-bottom:8px">${J.ket}</div>
    ${mohonJenis === 'cuti' ? `<div class="grid2"><div><label>Mula</label><input id="mTarikh" type="date" value="${tambahHari(hariIni(),1)}"></div><div><label>Hingga</label><input id="mHingga" type="date" value="${tambahHari(hariIni(),1)}"></div></div>`
      : mohonJenis === 'tukar' ? `<div class="grid2"><div><label>Tarikh</label><input id="mTarikh" type="date" value="${tambahHari(hariIni(),1)}"></div><div><label>Tukar dengan</label><select id="mDengan"><option value="">— pilih rakan —</option>${(stafSemua[saya.c]||[]).filter(x => x.aktif !== false && x.id !== saya.id).map(x => `<option value="${x.id}">${esc(x.idStaf||'')} ${esc(x.nama)}</option>`).join('')}</select></div></div><div class="muted" style="margin:-4px 0 8px">Pastikan rakan sudah setuju. Bila diluluskan, syif anda berdua pada tarikh itu ditukar dalam roster.</div>`
      : mohonJenis === 'ot' ? `<div class="grid2"><div><label>Tarikh OT</label><input id="mTarikh" type="date" value="${hariIni()}"></div><div><label>Jam OT</label><input id="mJam" type="number" inputmode="decimal" step="0.5" placeholder="cth 2"></div></div>`
      : `<div class="grid2"><div><label>Tarikh</label><input id="mTarikh" type="date" value="${hariIni()}"></div><div><label>Amaun (RM)</label><input id="mAmaun" type="number" inputmode="decimal" step="0.01" placeholder="0.00"></div></div>`}
    ${mohonJenis === 'claim' ? `<label>Jenis claim</label><select id="mKat">${['Minyak / Tol','Barang kedai','Makan (tugasan)','Perubatan','Lain-lain'].map(x => `<option>${x}</option>`).join('')}</select>
      <label>Gambar resit</label><input id="mResit" type="file" accept="image/*"><img id="mPrev" class="prev hidden">` : ''}
    <label>${mohonJenis === 'ot' ? 'Kerja yang dibuat' : 'Sebab'}</label><textarea id="mSebab" rows="2" placeholder="${mohonJenis === 'advance' ? 'cth: kecemasan keluarga' : mohonJenis === 'ot' ? 'cth: cuci 3 kereta selepas tutup' : mohonJenis === 'cuti' ? 'cth: balik kampung, kenduri' : mohonJenis === 'tukar' ? 'cth: ada urusan pagi, Kamal setuju ganti' : 'cth: beli sabun di kedai ABC'}"></textarea>
    <button class="btn pri big" id="mHantar">HANTAR PERMOHONAN</button></div>
    ${senaraiMohonSaya()}`;
  $$('[data-j]').forEach(b => b.onclick = () => { mohonJenis = b.dataset.j; viewMohon(); });
  let resit = '';
  if($('#mResit')) $('#mResit').onchange = async e => { const f = e.target.files[0]; if(!f) return; try{ resit = await capGambar(f, null, 800, 0.6); $('#mPrev').src = resit; $('#mPrev').classList.remove('hidden'); }catch(_){ toast('Gagal baca gambar'); } };
  // jangan lukis semula borang ketika sedang menaip
  $$('#app input, #app textarea, #app select').forEach(x => { x.onfocus = () => $('#app').dataset.sibuk = '1'; });
  $('#mHantar').onclick = async () => {
    const tarikh = val('#mTarikh'); if(!tarikh) return toast('Sila pilih tarikh');
    const d = {stafId:saya.id, idStaf:saya.idStaf||'', nama:saya.nama, cawangan:saya.c, jenis:mohonJenis, tarikh, bulan:tarikh.slice(0,7), sebab:val('#mSebab'), status:'menunggu', masa: serverTimestamp()};
    if(mohonJenis === 'ot'){ d.jam = num('#mJam'); if(!(d.jam > 0)) return toast('Sila isi jam OT'); }
    else if(mohonJenis === 'cuti'){ d.hingga = val('#mHingga') || tarikh; if(d.hingga < tarikh) return toast('Tarikh hingga mesti selepas tarikh mula'); if(tambahHari(tarikh, 30) < d.hingga) return toast('Maksimum 31 hari setiap permohonan'); }
    else if(mohonJenis === 'tukar'){ d.denganId = val('#mDengan'); if(!d.denganId) return toast('Sila pilih rakan'); d.denganNama = (stafSemua[saya.c]||[]).find(x => x.id === d.denganId)?.nama || ''; }
    else { d.amaun = num('#mAmaun'); if(!(d.amaun > 0)) return toast('Sila isi amaun'); }
    if(mohonJenis === 'claim'){ d.kategori = val('#mKat'); if(!resit) return toast('Sila sertakan gambar resit'); d.resit = resit; }
    if(!d.sebab) return toast('Sila isi sebab / keterangan');
    $('#mHantar').disabled = true;
    d.perantiId = perantiSaya().id;   // 📱 bukti telefon pemohon (14 Dis 2026)
    try{ await setDoc(doc(K(saya.c,'permohonan')), d); $('#app').dataset.sibuk = ''; toast('✅ Permohonan dihantar'); viewMohon(); }
    catch(e){ $('#mHantar').disabled = false; onErr(e); }
  };
}

// ---------------- ROSTER ----------------
function viewRoster(){
  const hari = Array.from({length:14}, (_,i) => tambahHari(hariIni(), i));
  const rakan = t => { const sy = roster[t]?.syif || {}, kod = sy[saya.id]; if(!kod) return [];
    return Object.entries(sy).filter(([id,k]) => id !== saya.id && k === kod).map(([id]) => (stafSemua[saya.c]||[]).find(x => x.id === id)?.nama).filter(Boolean); };
  $('#app').innerHTML = `<div class="card"><h3>📅 Roster saya — 14 hari</h3>
    ${hari.map(t => { const sy = syifHari(t), r = rakan(t); return `<div class="rost ${t===hariIni()?'today':''}"><div><b>${fTarikhPendek(t)}</b>${t===hariIni()?' <span class="tag ok">Hari ini</span>':''}${r.length ? `<br><small class="muted">Bersama: ${r.map(esc).join(', ')}</small>` : ''}</div>
      <div style="text-align:right">${sy ? `<div class="syif">${esc(sy.nama)}</div><small class="muted">${sy.mula ? `${sy.mula} – ${sy.tamat}` : ''}${tempatHari(t) ? `<br><b style="color:var(--hijau)">${esc(labelTempat(tetapan, tempatHari(t)))}</b>` : ''}</small>` : '<span class="muted">—</span>'}</div></div>`; }).join('')}
    <p class="muted">Roster disusun oleh pengurus. Hubungi pengurus untuk sebarang pertukaran.</p></div>`;
}

// ---------------- REKOD SAYA ----------------
function viewRekod(){
  const hari = {}; hadirBulan.forEach(r => (hari[r.tarikh] ||= []).push(r));
  const baris = Object.entries(hari).sort(([a],[b]) => b.localeCompare(a)).map(([t,l]) => ({t, k: jamKerja(l), lw: minitLewat(jamKerja(l).masuk, t, syifDari(tetapan, (rosterBulan[t] || roster[t])?.syif?.[saya.id] || ''))}));
  const mH = b => pindaSaya[b.t] ? Number(pindaSaya[b.t].minit) || 0 : b.k.minit;   // ⏱ pindaan manager
  const otH = b => otAutomatik(b.t, b.k, syifDari(tetapan, (rosterBulan[b.t] || roster[b.t])?.syif?.[saya.id] || ''), pindaSaya[b.t]);
  const jumMinit = baris.reduce((s,b) => s + mH(b), 0);
  const lulus = mohonSaya.filter(m => m.status === 'lulus' && m.bulan === bulanRekod);
  const j = k => lulus.filter(m => m.jenis === k).reduce((s,m) => s + (Number(k === 'ot' ? (m.jamLulus ?? m.jam) : (m.amaunLulus ?? m.amaun))||0), 0);
  $('#app').innerHTML = `<div class="card"><div class="between"><h3 style="margin:0">📊 Rekod saya</h3><input type="month" id="rBulan" value="${bulanRekod}" style="width:auto;margin:0"></div></div>
    <div class="grid2"><div class="card"><div class="muted">Hari hadir</div><div class="metric">${baris.length}</div></div><div class="card"><div class="muted">Jam kerja</div><div class="metric">${fMinit(jumMinit)}</div></div>
      <div class="card"><div class="muted">OT diluluskan</div><div class="metric">${j('ot')} jam</div></div><div class="card"><div class="muted">Advance diluluskan</div><div class="metric">${RM(j('advance'))}</div></div></div>
    ${j('claim') ? `<div class="card"><div class="muted">Claim diluluskan</div><div class="metric">${RM(j('claim'))}</div></div>` : ''}
    <div class="card"><h3>Kehadiran harian</h3>${baris.map(b => `<div class="item"><div><b>${fTarikhPendek(b.t)}</b><small>${fJam(masaMs(b.k.masuk))} – ${b.k.keluar ? fJam(masaMs(b.k.keluar)) + (b.k.keluar.auto ? ' (auto)' : '') : '…'}${b.lw > 5 ? ` · <b style="color:var(--merah)">lewat ${b.lw} min</b>` : ''}${otH(b) ? ` · <b>⏱ OT ${fMinit(otH(b))}</b>` : ''}${pindaSaya[b.t] ? `<br>⏱ <b>Jam dipinda</b> dari ${fMinit(pindaSaya[b.t].minitAsal)} oleh ${esc(pindaSaya[b.t].oleh || '')} — ${esc(pindaSaya[b.t].sebab || '')}` : ''}</small></div><b>${fMinit(mH(b))}</b></div>`).join('') || '<p class="muted">Tiada rekod bulan ini.</p>'}</div>`;
  $('#rBulan').onchange = e => { if(e.target.value){ bulanRekod = e.target.value; langganBulan(); } };
  $('#app').insertAdjacentHTML('beforeend', '<div class="card" id="rDapur"></div><div class="card" id="rSlip"><h3 style="margin-top:0">🧾 Slip gaji saya</h3><div class="muted">Memuatkan…</div></div>');
  muatDapurSaya(); muatSlipSaya();
}
// 🍳 Tabung Dapur asrama (13 Dis 2026): bahagian saya bagi setiap belian + resit; sahkan / bantah dengan PIN (dapur_sah/{dapurId__stafId})
function borangSebab(tajuk, ket){
  return new Promise(res => {
    const w = document.createElement('div'); w.style.cssText = 'position:fixed;inset:0;background:#0008;z-index:95;display:flex;align-items:center;justify-content:center;padding:16px';
    w.innerHTML = `<div class="card" style="width:100%;max-width:380px;margin:0"><h3 style="margin-top:0">${esc(tajuk)}</h3><div class="muted" style="margin-bottom:6px">${esc(ket || '')}</div>
      <textarea id="bsT" rows="3" placeholder="Tulis sebab (sekurang-kurangnya 5 aksara)"></textarea>
      <div class="grid2" style="margin-top:10px"><button class="btn" id="bsBatal">Batal</button><button class="btn pri" id="bsOk">Seterusnya</button></div></div>`;
    document.body.appendChild(w);
    w.querySelector('#bsBatal').onclick = () => { w.remove(); res(null); };
    w.querySelector('#bsOk').onclick = () => { const t = w.querySelector('#bsT').value.trim(); if(t.length < 5) return toast('Sebab terlalu pendek'); w.remove(); res(t.slice(0, 500)); };
  });
}
async function muatDapurSaya(){
  const el = () => $('#rDapur'); if(!el()) return;
  try{
    const r = await getDocs(query(collection(store, 'dapur'), where('bulan', '==', bulanRekod)));
    const L = r.docs.map(d => ({id: d.id, ...d.data()})).filter(d => (d.peserta || []).includes(saya.id)).sort((a, b) => String(b.tarikh).localeCompare(String(a.tarikh)));
    if(!L.length){ el().remove(); return; }
    const sah = {}; await Promise.all(L.map(async d => { try{ const z = await getDoc(doc(store, 'dapur_sah', idDapurSah(d.id, saya.id))); if(z.exists()) sah[d.id] = z.data(); }catch(_){} }));
    const jum = Math.round(L.reduce((t, d) => t + bahagianDapur(d), 0) * 100) / 100;
    if(!el()) return;
    el().innerHTML = `<h3 style="margin-top:0">🍳 Belanja dapur asrama</h3><div class="muted" style="margin-bottom:6px">Bahagian saya bulan ini: <b>${RM(jum)}</b> (ditolak dalam gaji). Semak resit & sahkan setiap belian.</div>
      ${L.map(d => { const z = sah[d.id]; return `<div class="item"><div><b>${fTarikhPendek(d.tarikh)} · ${esc(d.perkara || '')}</b><small>${RM(d.amaun)} ÷ ${(d.peserta || []).length} orang = <b>${RM(bahagianDapur(d))}</b>${z ? (z.status === 'sah' ? ' · ✅ telah disahkan' : ' · ✍ dibantah: ' + esc(z.sebab || '')) : ''}</small>
        <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">${d.adaResit ? `<button class="btn" data-dpr="${d.id}" style="padding:6px 10px">🧾 Resit</button>` : ''}${z ? '' : `<button class="btn pri" data-dps="${d.id}" style="padding:6px 10px">✅ Sahkan</button><button class="btn" data-dpb="${d.id}" style="padding:6px 10px">✍ Bantah</button>`}</div></div></div>`; }).join('')}`;
    const tulis = async (d, status, sebab = '') => {
      if(!await sahkanPinPG(`${status === 'sah' ? 'Sahkan' : 'Bantah'} bahagian dapur ${RM(bahagianDapur(d))} (${d.tarikh})`)) return;
      try{ await setDoc(doc(store, 'dapur_sah', idDapurSah(d.id, saya.id)), {dapurId: d.id, stafId: saya.id, bulan: d.bulan, status, sebab, amaun: bahagianDapur(d), olehId: saya.id, perantiId: perantiSaya().id, masa: serverTimestamp()});
        toast(status === 'sah' ? '✅ Disahkan' : '✍ Bantahan dihantar'); muatDapurSaya(); }catch(e){ onErr(e); } };
    $$('[data-dps]').forEach(b => b.onclick = () => { const d = L.find(x => x.id === b.dataset.dps); if(d) tulis(d, 'sah'); });
    $$('[data-dpb]').forEach(b => b.onclick = async () => { const d = L.find(x => x.id === b.dataset.dpb); if(!d) return; const t = await borangSebab('✍ Bantah belanja dapur', `${d.perkara || ''} · ${RM(bahagianDapur(d))}`); if(t) tulis(d, 'bantah', t); });
    $$('[data-dpr]').forEach(b => b.onclick = async () => { try{ const z = await getDoc(doc(store, 'dapur_resit', b.dataset.dpr)); const src = z.data()?.data; if(!src) return toast('Resit tiada');
      const w = document.createElement('div'); w.style.cssText = 'position:fixed;inset:0;background:#000d;z-index:95;display:flex;align-items:center;justify-content:center;padding:10px'; w.innerHTML = `<img src="${src}" style="max-width:100%;max-height:100%">`; w.onclick = () => w.remove(); document.body.appendChild(w); }catch(e){ onErr(e); } });
  }catch(e){ if(el()) el().remove(); console.warn('dapur', e); }
}
// 🧾 Slip gaji yang telah diluluskan Dato' / Datin (akaun/mama-lion/gaji)
async function muatSlipSaya(){
  const el = () => $('#rSlip');
  try{
    const r = await getDocs(query(collection(store, 'akaun', 'mama-lion', 'gaji'), where('stafId', '==', saya.id), where('status', 'in', ['lulus', 'dibayar'])));
    const L = r.docs.map(d => ({id: d.id, ...d.data()})).sort((a, b) => b.bulan.localeCompare(a.bulan));
    if(!el()) return;
    el().innerHTML = '<h3 style="margin-top:0">🧾 Slip gaji saya</h3>' + (L.length ? L.map(x => { const t = jumlahGaji(x.baris), st = STATUS_GAJI[x.status]; return `<div class="item" data-slip="${x.id}" style="cursor:pointer"><div><b>${fBulanGaji(x.bulan)}</b><small>${st.label}${x.bayar ? ' · ' + esc(x.bayar.tarikh || '') : ''}</small></div><b>${RM(t.bersih)}</b></div>`; }).join('') : '<div class="muted">Belum ada slip gaji yang diluluskan.</div>');
    $$('[data-slip]').forEach(b => b.onclick = () => { const x = L.find(y => y.id === b.dataset.slip); if(!x) return;
      $('#app').dataset.sibuk = '1'; window.scrollTo(0, 0);
      $('#app').innerHTML = `<div class="card"><div class="between"><h3 style="margin:0">🧾 Slip gaji</h3><button class="btn" id="slipTutup" style="padding:8px 12px">✕</button></div></div>${htmlSlipGaji(x)}<div class="card" id="slipSah"><div class="muted">Memuatkan status pengesahan…</div></div><div class="card muted" style="font-size:13px">Ambil tangkapan skrin untuk simpanan. Pertanyaan gaji: hubungi Admin / Dato' / Datin.</div>`;
      $('#slipTutup').onclick = () => { $('#app').dataset.sibuk = ''; render(); };
      pasangSahSlip(x); });
  }catch(e){ if(el()) el().innerHTML = '<h3 style="margin-top:0">🧾 Slip gaji saya</h3><div class="muted">Slip gaji belum tersedia.</div>'; console.warn('slip', e); }
}

// ✅ Pengesahan slip (13 Dis 2026): pekerja tekan Terima atau Bantah (dengan sebab) + PIN → gaji_sah/{penyataId}
async function pasangSahSlip(x){
  const el = () => $('#slipSah'); let z = null;
  try{ const sn = await getDoc(doc(store, 'gaji_sah', x.id)); z = sn.exists() ? sn.data() : null; }catch(_){}
  if(!el()) return;
  const masaZ = z?.masa?.seconds ? new Date(z.masa.seconds * 1000).toLocaleString('en-GB', {day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'}) : '';
  el().innerHTML = z?.status === 'terima' ? `<b>✅ Anda telah menerima & mengesahkan slip ini</b><div class="muted">${esc(masaZ)}</div>`
    : `${z?.status === 'bantah' ? `<b style="color:var(--merah)">✍ Bantahan anda telah dihantar</b><div class="muted">${esc(masaZ)} · ${esc(z.sebab || '')}</div><div class="muted" style="margin:6px 0">Selepas pihak pengurusan menjelaskan, anda boleh tekan Terima.</div>` : '<b>Sila semak slip & lampiran harian di atas</b><div class="muted" style="margin:4px 0 8px">Tekan TERIMA jika betul, atau BANTAH dan nyatakan sebab.</div>'}
      <div class="grid2"><button class="btn pri" id="ssTerima">✅ TERIMA</button>${z?.status === 'bantah' ? '' : '<button class="btn" id="ssBantah">✍ BANTAH</button>'}</div>`;
  const tulis = async (status, sebab = '') => {
    if(!await sahkanPinPG(`${status === 'terima' ? 'Terima' : 'Bantah'} slip gaji ${fBulanGaji(x.bulan)}`)) return;
    try{ await setDoc(doc(store, 'gaji_sah', x.id), {penyataId: x.id, stafId: saya.id, bulan: x.bulan, status, sebab, olehId: saya.id, perantiId: perantiSaya().id, masa: serverTimestamp()});
      toast(status === 'terima' ? '✅ Slip diterima' : '✍ Bantahan dihantar'); pasangSahSlip(x); }catch(e){ onErr(e); } };
  if($('#ssTerima')) $('#ssTerima').onclick = () => tulis('terima');
  if($('#ssBantah')) $('#ssBantah').onclick = async () => { const t = await borangSebab('✍ Bantah slip gaji', fBulanGaji(x.bulan)); if(t) tulis('bantah', t); };
}

// ---------------- Pasang apps ----------------
let pasangPrompt = null;
const iOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pasangPrompt = e; });
function kadPasang(){
  if(standalone() || dalamAkaun || dariAkaun) return '';
  return `<div class="card"><div class="between"><b>📲 Pasang ${NAMA_APPS}</b><button class="btn emas" id="btnPasang" style="padding:9px 12px;font-size:13px">PASANG</button></div>
    <div class="muted" id="pasangInfo" style="margin-top:6px">${iOS ? 'iPhone: buka dalam Safari → Kongsi ⬆ → "Add to Home Screen".' : 'Android: tekan PASANG, atau menu ⋮ → "Install app".'} <a href="#" id="btnCaraPasang" onclick="return false">❓ Tidak boleh pasang?</a></div></div>`;
}
function pasangKadPasang(){
  if($('#btnPasang')) $('#btnPasang').onclick = async () => {
    if(pasangPrompt){ pasangPrompt.prompt(); await pasangPrompt.userChoice; pasangPrompt = null; }
    else panduanPasang({nama: NAMA_APPS});
  };
  if($('#btnCaraPasang')) $('#btnCaraPasang').onclick = () => panduanPasang({nama: NAMA_APPS});
}
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
mulaPengesahan().catch(() => dariAkaun ? skrinAksesAkaun('Sambungan tidak dapat disahkan. Cuba buka semula melalui Apps Pentadbiran.') : skrinDaftarTelefon('Sambungan tidak dapat dimulakan. Semak internet dan muat semula.'));
// Butang 🔄 Sync: hantar data tertunggak, tarik data terkini & pastikan versi apps sama di semua telefon
pasangSync({store, tempat: '#syncBox', awalan: CREW ? 'lioncrew-' : PAROL ? 'lionparol-' : 'pekerja-ml-', sebelum: () => $('#app').dataset.sibuk === '1' ? 'Anda sedang punch in/out atau mengisi borang.' : ''});
