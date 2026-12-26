// =====================================================================
// alat.js — alat MCP (BACA SAHAJA) untuk data Kaunter Lion Safari
//   Semua fungsi menerima `db` (Firestore Admin) supaya boleh diuji dengan Firestore palsu.
//   PDPA: token kad ahli (id dokumen ahli/*), IC, e-mel, tarikh lahir & alamat TIDAK pernah dipulangkan.
//         Nombor telefon disorok sebahagian. Data mod latihan (-latihan / latihan:true) diabaikan.
// =====================================================================

import { ringkasanAhli as kiraRingkasanAhli } from './ringkasan-ahli.js';

export const CAWANGAN = {'mama-lion': 'Mama Lion', 'lion-king': 'Lion King'};
export const SEMUA_CAW = Object.keys(CAWANGAN);
const STATUS_AKTIF = ['Menunggu', 'Cuci', 'Kering', 'QC', 'Siap'];
const POTONG_JAM = 4;   // hari operasi: 00:00–03:59 = semalam (sama seperti safari-lib.js)
const HARI_MS = 86400e3;

const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
const isoMY = ms => new Date(ms + 8 * 3600e3).toISOString().slice(0, 10);   // tarikh Malaysia (UTC+8)
export const hariOperasi = (ms = Date.now()) => isoMY(ms - POTONG_JAM * 3600e3);
export const normPlat = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const soroktel = t => { const d = String(t || '').replace(/\D/g, ''); return d.length < 7 ? (d ? '***' : '') : d.slice(0, 4) + '*'.repeat(d.length - 7) + d.slice(-3); };
const masaMY = ms => ms ? new Date(ms + 8 * 3600e3).toISOString().slice(0, 16).replace('T', ' ') : null;
const tarikhSah = t => /^\d{4}-\d{2}-\d{2}$/.test(t || '');

const senaraiCaw = c => (!c || c === 'semua') ? SEMUA_CAW : [c];
const col = (db, c, n) => db.collection('lionsafari').doc(c).collection(n);
const dok = s => s.docs.map(d => ({id: d.id, ...d.data()}));
const sah = o => o && o.status !== 'Batal' && !o.latihan;
const jumOrder = o => r2(o.jumlah);

function bahagiKaedah(senarai){
  const k = {};
  for(const o of senarai){ const x = o.bayar?.kaedah || 'Lain'; k[x] = r2((k[x] || 0) + jumOrder(o)); }
  return k;
}
function kiraPakej(senarai){
  const p = {};
  for(const o of senarai){ const x = o.pakej || '-'; p[x] = (p[x] || 0) + 1; }
  return Object.entries(p).sort((a, b) => b[1] - a[1]).map(([pakej, bil]) => ({pakej, bil}));
}

// ---------------------------------------------------------------------
// 1) Ringkasan jualan satu hari
export async function ringkasanHari(db, {cawangan, tarikh} = {}){
  const t = tarikhSah(tarikh) ? tarikh : hariOperasi();
  const hasil = [];
  for(const c of senaraiCaw(cawangan)){
    const [bayar, dibuat, tutup] = await Promise.all([
      col(db, c, 'order').where('tarikhBayar', '==', t).get().then(dok),
      col(db, c, 'order').where('tarikh', '==', t).get().then(dok),
      col(db, c, 'tutup').doc(t).get()
    ]);
    const paid = bayar.filter(sah), masuk = dibuat.filter(sah);
    const tp = tutup.exists ? tutup.data() : null;
    hasil.push({cawangan: CAWANGAN[c] || c, tarikh: t,
      jualan: r2(paid.reduce((s, o) => s + jumOrder(o), 0)), bilDibayar: paid.length, ikutKaedah: bahagiKaedah(paid),
      kenderaanMasuk: masuk.length, freeWash: masuk.filter(o => o.freeWash).length,
      dibatalkan: dibuat.filter(o => o.status === 'Batal' && !o.latihan).length,
      pakej: kiraPakej(masuk),
      tutupKaunter: tp ? (tp.status || 'draf') : 'belum'});
  }
  return hasil;
}

// ---------------------------------------------------------------------
// 2) Ringkasan jualan bagi julat tarikh (maks 62 hari)
export async function ringkasanJulat(db, {cawangan, dari, hingga} = {}){
  if(!tarikhSah(dari) || !tarikhSah(hingga)) throw new Error('Tarikh mesti dalam format YYYY-MM-DD');
  if(dari > hingga) throw new Error('"dari" mesti sebelum "hingga"');
  const hari = (Date.parse(hingga) - Date.parse(dari)) / HARI_MS + 1;
  if(hari > 62) throw new Error('Julat maksimum 62 hari');
  const hasil = [];
  for(const c of senaraiCaw(cawangan)){
    const s = await col(db, c, 'order').where('tarikhBayar', '>=', dari).where('tarikhBayar', '<=', hingga).get();
    const paid = dok(s).filter(sah);
    const ikutHari = {};
    for(const o of paid){ const h = ikutHari[o.tarikhBayar] || (ikutHari[o.tarikhBayar] = {tarikh: o.tarikhBayar, jualan: 0, bil: 0}); h.jualan = r2(h.jualan + jumOrder(o)); h.bil++; }
    const jualan = r2(paid.reduce((t, o) => t + jumOrder(o), 0));
    hasil.push({cawangan: CAWANGAN[c] || c, dari, hingga, jualan, bilDibayar: paid.length,
      purataSehari: r2(jualan / hari), ikutKaedah: bahagiKaedah(paid), pakej: kiraPakej(paid),
      ahli: paid.filter(o => o.ahli?.id).length, bukanAhli: paid.filter(o => !o.ahli?.id).length,
      ikutHari: Object.values(ikutHari).sort((a, b) => a.tarikh.localeCompare(b.tarikh))});
  }
  return hasil;
}

// ---------------------------------------------------------------------
// 3) Queue semasa (kenderaan aktif di kaunter)
export async function queueSemasa(db, {cawangan} = {}, kini = Date.now()){
  const hasil = [];
  for(const c of senaraiCaw(cawangan)){
    const aktif = dok(await col(db, c, 'order').where('aktif', '==', true).get()).filter(o => !o.latihan);
    const q = aktif.sort((a, b) => (a.masaDibuat || 0) - (b.masaDibuat || 0)).map(o => ({
      no: o.no || '', plat: o.plat || '', pakej: o.pakej || '', kenderaan: o.kenderaan || '', status: o.status || '', bay: o.bay || '',
      jumlah: jumOrder(o), ahli: !!o.ahli?.id, masuk: masaMY(o.masaDibuat), minitDalamQueue: o.masaDibuat ? Math.round((kini - o.masaDibuat) / 60e3) : null,
      tarikhOrder: o.tarikh || ''}));
    const ikutStatus = {}; for(const s of STATUS_AKTIF) ikutStatus[s] = q.filter(o => o.status === s).length;
    hasil.push({cawangan: CAWANGAN[c] || c, jumlahDalamQueue: q.length, ikutStatus, queue: q.slice(0, 60)});
  }
  return hasil;
}

// ---------------------------------------------------------------------
// 4) Order tertunggak: order aktif dari hari operasi sebelumnya (boleh menyekat Tutup Kaunter)
export async function orderTertunggak(db, {cawangan} = {}, kini = Date.now()){
  const hari = hariOperasi(kini), hasil = [];
  for(const c of senaraiCaw(cawangan)){
    const aktif = dok(await col(db, c, 'order').where('aktif', '==', true).get()).filter(o => !o.latihan && (o.tarikh || '') < hari);
    hasil.push({cawangan: CAWANGAN[c] || c, hariOperasiKini: hari, bil: aktif.length,
      order: aktif.map(o => ({no: o.no || '', plat: o.plat || '', tarikhOrder: o.tarikh || '', status: o.status || '', jumlah: jumOrder(o), dibuatOleh: o.dibuatOleh || '', masuk: masaMY(o.masaDibuat)}))});
  }
  return hasil;
}

// ---------------------------------------------------------------------
// 5) Status Tutup Kaunter (jumlah sahaja; tiada butiran bayaran staf)
export async function statusTutup(db, {cawangan, dari, hingga} = {}, kini = Date.now()){
  const h = tarikhSah(hingga) ? hingga : hariOperasi(kini);
  const d = tarikhSah(dari) ? dari : isoMY(Date.parse(h) - 6 * HARI_MS);
  if((Date.parse(h) - Date.parse(d)) / HARI_MS > 62) throw new Error('Julat maksimum 62 hari');
  const hasil = [];
  for(const c of senaraiCaw(cawangan)){
    const s = await col(db, c, 'tutup').where('tarikh', '>=', d).where('tarikh', '<=', h).get();
    const rekod = dok(s).sort((a, b) => a.tarikh.localeCompare(b.tarikh)).map(r => {
      const L = r.laporan || {};
      return {tarikh: r.tarikh, status: r.status || 'draf', ditutupOleh: r.ditutupOleh || '', masaTutup: masaMY(r.masaTutup), lewat: !!r.lewat,
        jumlahJualan: L.jumlah ?? null, kereta: L.kereta ?? null, tunai: L.tunai ?? null, qr: L.qr ?? null, kad: L.kad ?? null, transfer: L.tf ?? null,
        keluarLaci: L.keluar ?? null, bakiDijangka: L.bop ?? null, tunaiDikira: L.dikira ?? null, beza: L.beza ?? null,
        catatan: r.catatan || '', catatanSemak: r.catatanSemak || ''};
    });
    const ada = new Set(rekod.map(r => r.tarikh)), belum = [];
    for(let t = Date.parse(d); t <= Date.parse(h); t += HARI_MS){ const x = isoMY(t); if(!ada.has(x)) belum.push(x); }
    hasil.push({cawangan: CAWANGAN[c] || c, dari: d, hingga: h, rekod, tiadaRekod: belum});
  }
  return hasil;
}

// ---------------------------------------------------------------------
// 6) Cari ahli Safari Members ikut plat (PDPA: tiada token/IC/e-mel; telefon disorok)
export async function cariAhli(db, {plat} = {}, kini = Date.now()){
  const p = normPlat(plat);
  if(p.length < 3) throw new Error('Masukkan nombor plat penuh (sekurang-kurangnya 3 aksara)');
  const s = await db.collection('ahli').where('plat', 'array-contains', p).limit(5).get();
  return s.docs.map(x => {
    const a = x.data();
    const cop = (a.cop || []).filter(c => c.t >= kini - 365 * HARI_MS);
    const fw = (a.freeWash || []).filter(f => !f.guna && f.tamat > kini);
    const lw = (a.lawatan || []).slice().sort((m, n) => n.t - m.t);
    return {kod: a.kod || '', nama: a.nama || '', telefon: soroktel(a.telefon), plat: a.plat || [], cawanganUtama: CAWANGAN[a.cawanganUtama] || a.cawanganUtama || '',
      cop: cop.length, freeWashSedia: fw.length, jumlahServis: a.jumlahServis || 0, kadSelesai: a.kadSelesai || 0,
      lawatanTerakhir: lw[0] ? masaMY(lw[0].t) : null, lawatan12Bulan: lw.filter(l => l.t > kini - 365 * HARI_MS).length,
      belanja12Bulan: r2(lw.filter(l => l.t > kini - 365 * HARI_MS).reduce((t, l) => t + (Number(l.rm) || 0), 0)),
      setujuPromosi: !!a.setujuPromosi, ahliSejak: a.daftarMasa ? masaMY(a.daftarMasa).slice(0, 10) : null};
  });
}

// ---------------------------------------------------------------------
// 7) Ringkasan apps Akaun bagi julat tarikh: jualan, pembelian & belanja (jumlah ikut hari & kategori sahaja)
//    Sama seperti kira() dalam akaun/index.html: belanja = jenis 'belanja' + petty cash keluar.
//    Entri 'pindahan' (dipindah ke Pejabat) tidak dikira di cawangan. Tiada nama pembekal / penerima / perkara (PDPA).
const colAkaun = (db, c) => db.collection('akaun').doc(c).collection('entri');
const amaun = e => r2(e.amaun);
export async function ringkasanAkaun(db, {cawangan, dari, hingga} = {}){
  if(!tarikhSah(dari) || !tarikhSah(hingga)) throw new Error('Tarikh mesti dalam format YYYY-MM-DD');
  if(dari > hingga) throw new Error('"dari" mesti sebelum "hingga"');
  if((Date.parse(hingga) - Date.parse(dari)) / HARI_MS + 1 > 62) throw new Error('Julat maksimum 62 hari');
  const hasil = [];
  for(const c of senaraiCaw(cawangan)){
    const semua = dok(await colAkaun(db, c).where('tarikh', '>=', dari).where('tarikh', '<=', hingga).get());
    const jualan = semua.filter(e => e.jenis === 'jualan');
    const beli = semua.filter(e => e.jenis === 'pembelian');
    const belanja = semua.filter(e => e.jenis === 'belanja' || (e.jenis === 'petty' && e.petty_arah === 'keluar'));
    const jum = l => r2(l.reduce((t, e) => t + amaun(e), 0));
    const ikutKat = l => { const k = {}; for(const e of l){ const x = e.kategori || 'Lain-lain'; k[x] = r2((k[x] || 0) + amaun(e)); }
      return Object.entries(k).sort((a, b) => b[1] - a[1]).map(([kategori, jumlah]) => ({kategori, jumlah})); };
    const hari = {};
    const h = t => hari[t] || (hari[t] = {tarikh: t, jualan: 0, pembelian: 0, belanja: 0});
    for(const e of jualan){ const x = h(e.tarikh); x.jualan = r2(x.jualan + amaun(e)); }
    for(const e of beli){ const x = h(e.tarikh); x.pembelian = r2(x.pembelian + amaun(e)); }
    for(const e of belanja){ const x = h(e.tarikh); x.belanja = r2(x.belanja + amaun(e)); }
    const J = jum(jualan), P = jum(beli), B = jum(belanja);
    hasil.push({cawangan: CAWANGAN[c] || c, dari, hingga, jualan: J, pembelian: P, belanja: B,
      untungKasar: r2(J - P), untungBersih: r2(J - P - B),
      pembelianIkutKategori: ikutKat(beli), belanjaIkutKategori: ikutKat(belanja),
      hutangPembekal: r2(beli.filter(e => e.hutang && !e.lunas).reduce((t, e) => t + amaun(e), 0)),
      bilEntri: {jualan: jualan.length, pembelian: beli.length, belanja: belanja.length},
      ikutHari: Object.values(hari).sort((a, b) => a.tarikh.localeCompare(b.tarikh))});
  }
  return hasil;
}

// ---------------------------------------------------------------------
// 8) Kad ahli belum dihantar (bilangan sahaja — tiada nama, telefon atau kod ahli)
//    Sama seperti senarai "📋 Belum terima kad" di kaunter (pelanggan-lib.js) & kotak Akaun → Pelanggan:
//    didaftar oleh kaunter / Akaun / import rekod lama (bukan daftar sendiri), belum ditanda kadDihantar, telefon sah.
//    Bilangan cawangan termasuk ahli tanpa cawangan utama (seperti kaunter), jadi Mama Lion + Lion King boleh bertindih.
const telefonSah = t => /^601\d{8,9}$/.test(t || '');   // sama seperti safari-lib.js
export const kadBelumHantar = a => !a.kadDihantar && !!a.daftarOleh && a.daftarOleh !== 'pelanggan' && telefonSah(a.telefon);
const HARI_KAD = 7, LEWAT_KAD_MS = 2 * 3600e3;   // sama seperti akaun/index.html
export async function kadBelumDihantar(db, {cawangan} = {}, kini = Date.now()){
  let q = db.collection('ahli');
  if(typeof q.select === 'function') q = q.select('kadDihantar', 'daftarOleh', 'telefon', 'cawanganUtama', 'daftarMasa', 'sumber');
  const belum = (await q.get()).docs.map(d => d.data()).filter(kadBelumHantar);
  const pecah = l => {
    const baru = l.filter(a => (a.daftarMasa || 0) >= kini - HARI_KAD * HARI_MS);
    return {jumlah: l.length, baharu7Hari: baru.length, baharuLewatLebih2Jam: baru.filter(a => kini - a.daftarMasa > LEWAT_KAD_MS).length,
      rekodLamaMONZ: l.filter(a => a.sumber === 'monz').length, daftarDiKaunterAtauAkaun: l.filter(a => a.sumber !== 'monz').length,
      tanpaCawanganUtama: l.filter(a => !a.cawanganUtama).length};
  };
  const ikutCawangan = senaraiCaw(cawangan).map(c => ({cawangan: CAWANGAN[c] || c, ...pecah(belum.filter(a => !a.cawanganUtama || a.cawanganUtama === c))}));
  return {semasa: masaMY(kini), keseluruhanTanpaBertindih: pecah(belum), ikutCawangan,
    nota: 'Bilangan cawangan termasuk ahli tanpa cawangan utama (sama seperti butang Belum terima kad di kaunter), jadi jumlah dua cawangan boleh bertindih.'};
}

// ---------------------------------------------------------------------
// 9) Ringkasan Safari Members (📊 sama seperti Dashboard di kaunter — bilangan sahaja, tiada nama/telefon/kod)
//    Jumlah ahli, ahli baharu (hari ini / 7 hari / bulan ini), kad belum dihantar, aktif 30 hari vs senyap,
//    hampir Free Wash (tinggal 1 cop), Free Wash belum ditebus & ditebus bulan ini ikut cawangan.
export async function ringkasanAhli(db, {cawangan} = {}, kini = Date.now()){
  let q = db.collection('ahli');
  if(typeof q.select === 'function') q = q.select('daftarMasa', 'cawanganUtama', 'sumber', 'kadAktif', 'jumlahServis', 'cop', 'freeWash', 'lawatan', 'kadDihantar', 'daftarOleh', 'telefon', 'latihan');
  const [s, t] = await Promise.all([q.get(), db.collection('tetapan_ahli').doc('kad').get().catch(() => null)]);
  const kad = t?.exists ? (t.data() || {}) : {};
  const r = kiraRingkasanAhli(s.docs.map(d => d.data()), {kini, kad});
  if(cawangan && cawangan !== 'semua') r.ikutCawangan = r.ikutCawangan.filter(c => c.id === cawangan || c.id === 'tiada');
  return r;
}
