// 🏛 Caruman berkanun — KWSP, PERKESO (Akta 4, termasuk LINDUNG 24 Jam / SKBBK) & SIP / EIS (Akta 800)
// Dikira automatik dalam penyata gaji Pentadbiran daripada gaji sebenar bulan itu (bukan RM tetap).
// Ujian: node --test caruman-lib.test.mjs
//
// Sumber kadar (disemak 16 Dis 2026 — sahkan dengan i-Akaun KWSP & ASSIST PERKESO pada bulan pertama):
// • PERKESO: Jadual Ketiga Akta 4, Lampiran 1 "Soalan Lazim LINDUNG 24 Jam" (perkeso.gov.my), siling gaji RM6,000 (1 Okt 2024).
//   LINDUNG 24 Jam (Skim Kemalangan Bukan Bencana Kerja) — syer pekerja, berkuat kuasa 1 Jun 2026.
// • SIP / EIS: Jadual Kedua Akta 800 — 0.2% pekerja + 0.2% majikan ikut kumpulan gaji, siling RM6,000, umur 18 hingga < 60.
// • KWSP: Jadual Ketiga Akta KWSP 1991 — pekerja 11%, majikan 13% (gaji ≤ RM5,000) / 12% (> RM5,000);
//   umur 60+: pekerja 0%, majikan 4%; bukan warganegara: 2% + 2%. Dikira pada had atas kumpulan gaji
//   (RM20 hingga RM5,000; RM100 hingga RM20,000) dan dibundarkan ke ringgit berikutnya.

// [had atas gaji, J1 majikan, J1 pekerja (keilatan), LINDUNG pekerja, J2 majikan]  (J1 = bawah 60 tahun; J2 = 60 tahun ke atas)
export const JADUAL_PERKESO = [
  [30, 0.40, 0.10, 0.20, 0.30], [50, 0.70, 0.20, 0.30, 0.50], [70, 1.10, 0.30, 0.50, 0.80], [100, 1.50, 0.40, 0.65, 1.10],
  [140, 2.10, 0.60, 0.90, 1.50], [200, 2.95, 0.85, 1.25, 2.10], [300, 4.35, 1.25, 1.85, 3.10], [400, 6.15, 1.75, 2.65, 4.40],
  [500, 7.85, 2.25, 3.35, 5.60], [600, 9.65, 2.75, 4.15, 6.90], [700, 11.35, 3.25, 4.85, 8.10], [800, 13.15, 3.75, 5.65, 9.40],
  [900, 14.85, 4.25, 6.35, 10.60], [1000, 16.65, 4.75, 7.15, 11.90], [1100, 18.35, 5.25, 7.85, 13.10], [1200, 20.15, 5.75, 8.65, 14.40],
  [1300, 21.85, 6.25, 9.35, 15.60], [1400, 23.65, 6.75, 10.15, 16.90], [1500, 25.35, 7.25, 10.85, 18.10], [1600, 27.15, 7.75, 11.65, 19.40],
  [1700, 28.85, 8.25, 12.35, 20.60], [1800, 30.65, 8.75, 13.15, 21.90], [1900, 32.35, 9.25, 13.85, 23.10], [2000, 34.15, 9.75, 14.65, 24.40],
  [2100, 35.85, 10.25, 15.35, 25.60], [2200, 37.65, 10.75, 16.15, 26.90], [2300, 39.35, 11.25, 16.85, 28.10], [2400, 41.15, 11.75, 17.65, 29.40],
  [2500, 42.85, 12.25, 18.35, 30.60], [2600, 44.65, 12.75, 19.15, 31.90], [2700, 46.35, 13.25, 19.85, 33.10], [2800, 48.15, 13.75, 20.65, 34.40],
  [2900, 49.85, 14.25, 21.35, 35.60], [3000, 51.65, 14.75, 22.15, 36.90], [3100, 53.35, 15.25, 22.85, 38.10], [3200, 55.15, 15.75, 23.65, 39.40],
  [3300, 56.85, 16.25, 24.35, 40.60], [3400, 58.65, 16.75, 25.15, 41.90], [3500, 60.35, 17.25, 25.85, 43.10], [3600, 62.15, 17.75, 26.65, 44.40],
  [3700, 63.85, 18.25, 27.35, 45.60], [3800, 65.65, 18.75, 28.15, 46.90], [3900, 67.35, 19.25, 28.85, 48.10], [4000, 69.15, 19.75, 29.65, 49.40],
  [4100, 70.85, 20.25, 30.35, 50.60], [4200, 72.65, 20.75, 31.15, 51.90], [4300, 74.35, 21.25, 31.85, 53.10], [4400, 76.15, 21.75, 32.65, 54.40],
  [4500, 77.85, 22.25, 33.35, 55.60], [4600, 79.65, 22.75, 34.15, 56.90], [4700, 81.35, 23.25, 34.85, 58.10], [4800, 83.15, 23.75, 35.65, 59.40],
  [4900, 84.85, 24.25, 36.35, 60.60], [5000, 86.65, 24.75, 37.15, 61.90], [5100, 88.35, 25.25, 37.85, 63.10], [5200, 90.15, 25.75, 38.65, 64.40],
  [5300, 91.85, 26.25, 39.35, 65.60], [5400, 93.65, 26.75, 40.15, 66.90], [5500, 95.35, 27.25, 40.85, 68.10], [5600, 97.15, 27.75, 41.65, 69.40],
  [5700, 98.85, 28.25, 42.35, 70.60], [5800, 100.65, 28.75, 43.15, 71.90], [5900, 102.35, 29.25, 43.85, 73.10], [6000, 104.15, 29.75, 44.65, 74.40]
];
export const MULA_LINDUNG = '2026-06';   // bulan gaji pertama syer pekerja LINDUNG 24 Jam

const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
const KOSONG = {kwsp: {p: 0, m: 0}, perkeso: {p: 0, m: 0}, sip: {p: 0, m: 0}, lindung: {p: 0, m: 0}};

// Baris jadual PERKESO bagi gaji (gaji > RM6,000 → baris RM6,000)
export function barisPerkeso(gaji){
  if(!(gaji > 0)) return null;
  return JADUAL_PERKESO.find(r => gaji <= r[0]) || JADUAL_PERKESO[JADUAL_PERKESO.length - 1];
}
// SIP / EIS (Akta 800) — setiap pihak
export function sipSatuPihak(gaji){
  if(!(gaji > 0)) return 0;
  const awal = [[30, 0.05], [50, 0.10], [70, 0.15], [100, 0.20], [140, 0.25], [200, 0.35]];
  const a = awal.find(r => gaji <= r[0]); if(a) return a[1];
  const had = Math.min(Math.ceil(gaji / 100) * 100, 6000);
  return r2((had - 50) * 0.002);
}
// KWSP — {p, m}
export function kwsp(gaji, {umur = 0, warganegara = true} = {}){
  if(!(gaji > 10)) return {p: 0, m: 0};
  const asas = gaji <= 5000 ? Math.ceil(gaji / 20) * 20 : gaji <= 20000 ? Math.ceil(gaji / 100) * 100 : gaji;
  let kp, km;
  if(!warganegara){ kp = 0.02; km = 0.02; }
  else if(umur >= 60){ kp = 0; km = 0.04; }
  else { kp = 0.11; km = gaji <= 5000 ? 0.13 : 0.12; }
  const naik = x => Math.ceil(r2(x) - 1e-9);   // bundar ke ringgit berikutnya
  return {p: kp ? naik(asas * kp) : 0, m: naik(asas * km)};
}

// Umur pada akhir bulan gaji. Tarikh lahir (YYYY-MM-DD) atau dari No. IC Malaysia (YYMMDD-PB-####).
export function tarikhLahirIC(ic){
  const m = String(ic || '').replace(/\D/g, '').match(/^(\d{2})(\d{2})(\d{2})\d{6}$/); if(!m) return '';
  const yy = +m[1], bln = +m[2], hr = +m[3]; if(bln < 1 || bln > 12 || hr < 1 || hr > 31) return '';
  const abad = yy + 2000 > new Date().getFullYear() ? 1900 : 2000;
  return `${abad + yy}-${String(bln).padStart(2, '0')}-${String(hr).padStart(2, '0')}`;
}
export function umurPada(lahir, bulan){
  if(!lahir || !bulan) return 0;
  const [y, m] = bulan.split('-').map(Number), [ly, lm] = lahir.split('-').map(Number);
  return y - ly - (m < lm ? 1 : 0);   // dikira pada bulan (anggaran akhir bulan)
}

// Gaji untuk caruman daripada baris penyata: pendapatan (+) kecuali claim operasi & tuntutan perubatan.
// OT: dikecualikan untuk KWSP & dimasukkan untuk PERKESO / SIP (lalai — boleh ditukar dalam tetapan).
export function gajiCaruman(baris = [], {otKwsp = false, otPerkeso = true} = {}){
  const tambah = baris.filter(b => b.jenis === '+' && b.kos !== 'claim' && b.k !== 'claimPerubatan');
  const jum = r2(tambah.reduce((t, b) => t + (Number(b.amaun) || 0), 0)), ot = r2(tambah.filter(b => b.k === 'ot').reduce((t, b) => t + (Number(b.amaun) || 0), 0));
  return {kwsp: r2(jum - (otKwsp ? 0 : ot)), perkeso: r2(jum - (otPerkeso ? 0 : ot))};
}

// Tetapan pekerja (borang pekerja → info): kwsp 'ya'|'', warganegara 'ya'|'bukan', perkeso 'ya'|'', sip 'ya'|'tidak'|'' (lalai ikut umur),
//   tarikhLahir, ic, carumanMod 'auto'|'manual', manual: perkesoPekerja, perkesoMajikan, kwspPekerja, kwspMajikan.
export function kiraCaruman(baris, info = {}, {bulan = '', otKwsp = false, otPerkeso = true} = {}){
  const g = gajiCaruman(baris, {otKwsp, otPerkeso}), lahir = info.tarikhLahir || tarikhLahirIC(info.ic), umur = umurPada(lahir, bulan);
  const out = JSON.parse(JSON.stringify(KOSONG));
  out.gajiKwsp = g.kwsp; out.gajiPerkeso = g.perkeso; out.umur = umur; out.lahir = lahir;
  if(info.carumanMod === 'manual'){
    out.mod = 'manual';
    if(info.kwsp === 'ya') out.kwsp = {p: r2(info.kwspPekerja), m: r2(info.kwspMajikan)};
    if(info.perkeso === 'ya') out.perkeso = {p: r2(info.perkesoPekerja), m: r2(info.perkesoMajikan)};
    return out;
  }
  out.mod = 'auto';
  if(info.kwsp === 'ya') out.kwsp = kwsp(g.kwsp, {umur, warganegara: info.warganegara !== 'bukan'});
  if(info.perkeso === 'ya' && g.perkeso > 0){
    const r = barisPerkeso(g.perkeso), tua = umur >= 60;
    out.perkeso = tua ? {p: 0, m: r[4]} : {p: r[2], m: r[1]};
    out.kategoriPerkeso = tua ? 'Jenis Kedua (60 tahun ke atas)' : 'Jenis Pertama';
    if(!bulan || bulan >= MULA_LINDUNG) out.lindung = {p: r[3], m: 0};
    const sipLayak = info.sip === 'ya' || (info.sip !== 'tidak' && (!lahir || (umur >= 18 && umur < 60)));
    if(sipLayak){ const s = sipSatuPihak(g.perkeso); out.sip = {p: s, m: s}; }
  }
  return out;
}
export const jumPekerja = c => r2((c?.kwsp?.p || 0) + (c?.perkeso?.p || 0) + (c?.sip?.p || 0) + (c?.lindung?.p || 0));
export const jumMajikanC = c => r2((c?.kwsp?.m || 0) + (c?.perkeso?.m || 0) + (c?.sip?.m || 0) + (c?.lindung?.m || 0));
// Caruman majikan sesuatu penyata (penyata lama: perkesoMajikan sahaja)
export const majikanPenyata = s => s?.caruman ? jumMajikanC(s.caruman) : r2(s?.perkesoMajikan || 0);

// Baris potongan auto dalam penyata
export const BARIS_CARUMAN = [
  {k: 'kwsp', label: 'KWSP (caruman pekerja)', agensi: 'KWSP'},
  {k: 'perkeso', label: 'PERKESO (caruman pekerja)', agensi: 'PERKESO'},
  {k: 'sip', label: 'SIP / EIS (caruman pekerja)', agensi: 'PERKESO'},
  {k: 'lindung', label: 'PERKESO LINDUNG 24 Jam (pekerja)', agensi: 'PERKESO'}
];
export const KOD_CARUMAN = BARIS_CARUMAN.map(x => x.k);
// Ganti baris caruman auto dalam penyata dengan kiraan terkini (baris yang dipinda manual dikekalkan). Pulangkan {baris, caruman}.
export function segarCaruman(baris = [], info = {}, opsyen = {}){
  const asas = baris.filter(b => !(b.auto && KOD_CARUMAN.includes(b.k)) || b.diubah);
  const c = kiraCaruman(asas.filter(b => !KOD_CARUMAN.includes(b.k)), info, opsyen);
  const baru = [];
  BARIS_CARUMAN.forEach(x => {
    if(asas.some(b => b.k === x.k)) return;   // dipinda manual — kekal
    const a = c[x.k]?.p || 0; if(!(a > 0)) return;
    baru.push({k: x.k, label: x.label, ket: x.k === 'kwsp' ? `gaji caruman RM${c.gajiKwsp.toFixed(2)}` : `gaji caruman RM${c.gajiPerkeso.toFixed(2)}${x.k === 'perkeso' && c.kategoriPerkeso ? ' · ' + c.kategoriPerkeso : ''}`, amaun: a, jenis: '-', auto: true});
  });
  // kemas kini syer pekerja ikut baris yang dipinda supaya liabiliti sepadan dengan slip
  asas.filter(b => KOD_CARUMAN.includes(b.k)).forEach(b => { c[b.k] = {...(c[b.k] || {}), p: r2(b.amaun)}; });
  return {baris: [...asas, ...baru], caruman: c};
}

// Agensi bagi setiap baris potongan (untuk liabiliti & laporan bayaran caruman)
export function agensiPotongan(b){
  const x = BARIS_CARUMAN.find(y => y.k === b.k); if(x) return x.agensi;
  const l = String(b.label || '');
  if(/kwsp|epf/i.test(l)) return 'KWSP';
  if(/perkeso|socso|sip|eis/i.test(l)) return 'PERKESO';
  if(/pcb|cukai|mtd/i.test(l)) return 'LHDN';
  return '';
}
// Ringkasan caruman sebulan (penyata lulus / dibayar) ikut agensi: {KWSP:{p,m}, PERKESO:{p,m}, LHDN:{p,m}}
export function ringkasCaruman(penyata = []){
  const R = {KWSP: {p: 0, m: 0, bil: 0}, PERKESO: {p: 0, m: 0, bil: 0}, LHDN: {p: 0, m: 0, bil: 0}};
  penyata.forEach(s => {
    const ada = new Set();
    (s.baris || []).filter(b => b.jenis === '-').forEach(b => { const a = agensiPotongan(b); if(a){ R[a].p = r2(R[a].p + (Number(b.amaun) || 0)); ada.add(a); } });
    const c = s.caruman;
    if(c){ R.KWSP.m = r2(R.KWSP.m + (c.kwsp?.m || 0)); R.PERKESO.m = r2(R.PERKESO.m + (c.perkeso?.m || 0) + (c.sip?.m || 0) + (c.lindung?.m || 0));
      if(c.kwsp?.m) ada.add('KWSP'); if(c.perkeso?.m || c.sip?.m) ada.add('PERKESO'); }
    else if(s.perkesoMajikan){ R.PERKESO.m = r2(R.PERKESO.m + Number(s.perkesoMajikan)); ada.add('PERKESO'); }
    ada.forEach(a => R[a].bil++);
  });
  return R;
}
// Tarikh akhir bayaran caruman: 15 haribulan bulan berikutnya
export function tarikhAkhirCaruman(bulan){
  const [y, m] = bulan.split('-').map(Number), d = new Date(y, m, 15);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-15`;
}
