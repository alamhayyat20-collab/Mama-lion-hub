// =====================================================================
// ringkasan-ahli.js — 📊 Dashboard Safari Members (kira sahaja, tiada Firebase, tiada import)
//   Dikongsi oleh:  • Apps Kaunter (lionsafari/index.html → tab Safari Members → 📊 Dashboard)
//                   • Pelayan MCP Kaunter (alat ringkasan_ahli, untuk laporan dalam Claude)
//   Fail ini sengaja tiada import supaya boleh dimuat oleh pelayar (GitHub Pages) DAN Cloud Run.
//
//   Peraturan sama seperti safari-lib.js / pelanggan-lib.js / alat.js:
//   • Kad belum dihantar = didaftar oleh kaunter / Akaun / import rekod lama (bukan daftar sendiri),
//     belum ditanda kadDihantar, telefon sah.  Lewat = didaftar > 2 jam lalu.
//   • Cop luput 12 bulan. "Hampir Free Wash" = tinggal 1 cop lagi ke ganjaran seterusnya (lalai cop ke-4 & ke-9).
//   • Hari operasi: 00:00–03:59 dikira hari sebelumnya (waktu Malaysia).
//   PDPA: ringkasan() memulangkan BILANGAN sahaja. senaraiHampirFW() (untuk kaunter sahaja) memulangkan
//         nama, telefon disorok & plat — tiada token, IC, e-mel atau tarikh lahir.
// =====================================================================

export const CAW_DASH = {'mama-lion': 'Mama Lion', 'lion-king': 'Lion King', tiada: 'Tiada cawangan utama'};
const HARI = 864e5, POTONG = 4 * 3600e3, LEWAT_KAD = 2 * 3600e3;
const isoMY = ms => new Date(ms + 8 * 3600e3).toISOString().slice(0, 10);
export const hariOp = ms => isoMY(ms - POTONG);
const telefonSah = t => /^601\d{8,9}$/.test(t || '');
export const kadBelumHantar = a => !a.kadDihantar && !!a.daftarOleh && a.daftarOleh !== 'pelanggan' && telefonSah(a.telefon);
const cawAhli = a => CAW_DASH[a.cawanganUtama] && a.cawanganUtama !== 'tiada' ? a.cawanganUtama : 'tiada';
const kadAktif = a => a.kadAktif === true || (a.kadAktif === undefined && ((a.jumlahServis || 0) > 0 || (a.cop || []).length > 0 || (a.freeWash || []).length > 0));

// Lawatan terakhir (ms) dari rekod lawatan, cop & Free Wash yang ditebus. null = tiada rekod dalam apps.
export function lawatanTerakhir(a){
  const t = [...(a.lawatan || []).map(l => l.t), ...(a.cop || []).map(c => c.t), ...(a.freeWash || []).map(f => f.guna?.t)].filter(n => Number(n) > 0);
  return t.length ? Math.max(...t) : null;
}
// Keadaan kad ringkas: bilangan cop sah & berapa cop lagi ke Free Wash seterusnya
export function copKad(a, kad = {}, kini = Date.now()){
  const saiz = kad.saiz || 10, ganjaran = (kad.ganjaranPada && kad.ganjaranPada.length) ? kad.ganjaranPada : [5, 10];
  const bil = (a.cop || []).filter(c => c.t >= kini - (kad.tempohCopHari || 365) * HARI).length;
  const seterusnya = ganjaran.find(n => n > bil) || saiz;
  return {bil, seterusnya, lagi: Math.max(0, seterusnya - bil)};
}

const kosong = () => ({ahli: 0, baharuHariIni: 0, baharu7Hari: 0, baharuBulanIni: 0, rekodLamaMONZ: 0, kadAktif: 0,
  kadBelumDihantar: 0, kadBelumBaharu7Hari: 0, kadBelumLewat2Jam: 0,
  aktif30Hari: 0, senyap31hingga60Hari: 0, senyapLebih60Hari: 0, tiadaRekodLawatan: 0,
  hampirFreeWash: 0, freeWashBelumTebus: 0});

// Ringkasan semua ahli (bilangan sahaja). list = dokumen ahli/* ({id, ...data}); kad = tetapan KAD (safari-lib.js)
export function ringkasanAhli(list, {kini = Date.now(), kad = {}} = {}){
  const hariIni = hariOp(kini), bulan = hariIni.slice(0, 7);
  const ikut = {'mama-lion': kosong(), 'lion-king': kosong(), tiada: kosong()}, jum = kosong();
  const tebus = {'mama-lion': 0, 'lion-king': 0, lain: 0};
  for(const a of list || []){
    if(!a || a.latihan) continue;
    const g = ikut[cawAhli(a)], tambah = k => { g[k]++; jum[k]++; };
    tambah('ahli');
    const d = Number(a.daftarMasa) || 0;
    if(d){ const hd = hariOp(d);
      if(hd === hariIni) tambah('baharuHariIni');
      if(d >= kini - 7 * HARI) tambah('baharu7Hari');
      if(hd.slice(0, 7) === bulan) tambah('baharuBulanIni'); }
    if(a.sumber === 'monz') tambah('rekodLamaMONZ');
    if(kadAktif(a)) tambah('kadAktif');
    if(kadBelumHantar(a)){ tambah('kadBelumDihantar');
      if(d >= kini - 7 * HARI){ tambah('kadBelumBaharu7Hari'); if(kini - d > LEWAT_KAD) tambah('kadBelumLewat2Jam'); } }
    const lt = lawatanTerakhir(a);
    if(lt == null) tambah('tiadaRekodLawatan');
    else if(lt >= kini - 30 * HARI) tambah('aktif30Hari');
    else if(lt >= kini - 60 * HARI) tambah('senyap31hingga60Hari');
    else tambah('senyapLebih60Hari');
    if(copKad(a, kad, kini).lagi === 1) tambah('hampirFreeWash');
    for(const f of a.freeWash || []){
      if(!f.guna && f.tamat > kini) tambah('freeWashBelumTebus');
      if(f.guna?.t && hariOp(f.guna.t).slice(0, 7) === bulan) tebus[tebus[f.guna.c] != null && f.guna.c !== 'lain' ? f.guna.c : 'lain']++;
    }
  }
  return {semasa: isoMY(kini) + ' ' + new Date(kini + 8 * 3600e3).toISOString().slice(11, 16), hariOperasi: hariIni, bulan,
    jumlah: jum, ikutCawangan: Object.entries(ikut).map(([id, v]) => ({id, cawangan: CAW_DASH[id], ...v})),
    freeWashDitebusBulanIni: {'Mama Lion': tebus['mama-lion'], 'Lion King': tebus['lion-king'], 'Lain / tidak direkod': tebus.lain,
      jumlah: tebus['mama-lion'] + tebus['lion-king'] + tebus.lain},
    nota: 'Cawangan ikut cawangan utama ahli. Free Wash ditebus dikira ikut cawangan tempat ditebus. Lawatan sebelum apps (rekod lama MONZ) tidak dikira dalam aktif / senyap.'};
}

// Telefon disorok (sama gaya kaunter): 012-3xx xx89
export const sorokTel = t => { let d = String(t || '').replace(/\D/g, ''); if(d.startsWith('60')) d = '0' + d.slice(2); return d.length >= 8 ? `${d.slice(0,3)}-${d.slice(3,4)}xx xx${d.slice(-2)}` : (d ? '***' : ''); };

// Senarai ahli tinggal 1 cop ke Free Wash (untuk kaunter, di belakang PIN Safari Members). Terbaru datang dahulu.
export function senaraiHampirFW(list, {kini = Date.now(), kad = {}, cawangan = '', had = 30} = {}){
  return (list || []).filter(a => a && !a.latihan && (!cawangan || !a.cawanganUtama || a.cawanganUtama === cawangan))
    .map(a => ({a, k: copKad(a, kad, kini)})).filter(x => x.k.lagi === 1)
    .map(({a, k}) => ({id: a.id, nama: a.nama || '', telefon: sorokTel(a.telefon), plat: a.plat || [], kod: a.kod || '',
      cop: k.bil, keFreeWash: k.seterusnya, lawatanTerakhir: lawatanTerakhir(a), cawangan: CAW_DASH[cawAhli(a)]}))
    .sort((x, y) => (y.lawatanTerakhir || 0) - (x.lawatanTerakhir || 0)).slice(0, had);
}
