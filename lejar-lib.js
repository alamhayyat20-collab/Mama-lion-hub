// 📒 Lejar catatan bergu (Fasa B perakaunan) — Petunjuk Pictures Sdn. Bhd.
// Jurnal DITERBITKAN daripada data sedia ada (akaun/{unit}/entri, bank-in, pendahuluan perjalanan, daftar aset)
// tanpa mengubah data asal, ditambah jurnal manual (akaun/syarikat/jurnal). Tiada Firebase di sini: semua fungsi tulen & diuji
// (node --test lejar-lib.test.mjs). Amaun dikira dalam sen (integer) supaya Imbangan Duga sentiasa tepat.
export const VERSI_LEJAR = '2026.12.15-1';

// ---------- Carta akaun (ringkas, ikut susunan MPERS) ----------
// jenis: aset | liabiliti | ekuiti | hasil | kos | belanja · normal: baki biasa (dr / cr)
export const AKAUN = [
  {kod: '1010', nama: 'Tunai di tangan (laci & tunai)', jenis: 'aset'},
  {kod: '1020', nama: 'Petty Cash', jenis: 'aset'},
  {kod: '1030', nama: 'Bank', jenis: 'aset'},
  {kod: '1050', nama: 'Pendahuluan perjalanan', jenis: 'aset'},
  {kod: '1060', nama: 'Pendahuluan gaji kakitangan', jenis: 'aset'},
  {kod: '1070', nama: 'Deposit & prabayar', jenis: 'aset'},
  {kod: '1080', nama: 'Penghutang', jenis: 'aset'},
  {kod: '1500', nama: 'Hartanah, loji & peralatan — kos', jenis: 'aset'},
  {kod: '1590', nama: 'Susut nilai terkumpul', jenis: 'aset', normal: 'cr'},
  {kod: '1900', nama: 'Akaun antara unit', jenis: 'aset'},
  {kod: '2010', nama: 'Pemiutang perdagangan', jenis: 'liabiliti'},
  {kod: '2020', nama: 'Akruan & belanja belum bayar', jenis: 'liabiliti'},
  {kod: '2030', nama: 'PERKESO / KWSP / PCB belum bayar', jenis: 'liabiliti'},
  {kod: '2040', nama: 'Pinjaman TEKUN', jenis: 'liabiliti'},
  {kod: '2050', nama: 'Hutang sewa beli', jenis: 'liabiliti'},
  {kod: '2060', nama: 'Amaun terhutang kepada pengarah (Datin)', jenis: 'liabiliti'},
  {kod: '2061', nama: 'Amaun terhutang kepada Dato\' (pihak berkaitan)', jenis: 'liabiliti'},
  {kod: '2062', nama: 'Amaun terhutang kepada syarikat berkaitan', jenis: 'liabiliti'},
  {kod: '2999', nama: 'Akaun penggantung (belum dipadan)', jenis: 'liabiliti'},
  {kod: '3010', nama: 'Modal saham', jenis: 'ekuiti'},
  {kod: '3020', nama: 'Untung tertahan', jenis: 'ekuiti'},
  {kod: '3990', nama: 'Penyelarasan Pembukaan (sementara)', jenis: 'ekuiti'},
  {kod: '4010', nama: 'Jualan cucian & detailing', jenis: 'hasil'},
  {kod: '4020', nama: 'Hasil pengiklanan & media', jenis: 'hasil'},
  {kod: '4090', nama: 'Pendapatan lain', jenis: 'hasil'},
  {kod: '5010', nama: 'Sabun & Kimia', jenis: 'kos'},
  {kod: '5020', nama: 'Wax & Polish', jenis: 'kos'},
  {kod: '5030', nama: 'Peralatan & Mesin (kecil)', jenis: 'kos'},
  {kod: '5040', nama: 'Tuala & Span', jenis: 'kos'},
  {kod: '5050', nama: 'Barang Jualan (Minuman/Snek)', jenis: 'kos'},
  {kod: '5060', nama: 'Alat Ganti', jenis: 'kos'},
  {kod: '5070', nama: 'Barang Guna Habis (Laci)', jenis: 'kos'},
  {kod: '5090', nama: 'Lain-lain kos jualan', jenis: 'kos'},
  {kod: '6010', nama: 'Gaji & Upah', jenis: 'belanja'},
  {kod: '6015', nama: 'Elaun pengurusan (pengarah / pihak berkaitan)', jenis: 'belanja'},
  {kod: '6020', nama: 'Komisen Staff', jenis: 'belanja'},
  {kod: '6030', nama: 'Sewa Premis', jenis: 'belanja'},
  {kod: '6040', nama: 'Elektrik', jenis: 'belanja'},
  {kod: '6050', nama: 'Air', jenis: 'belanja'},
  {kod: '6060', nama: 'Internet & Telefon', jenis: 'belanja'},
  {kod: '6070', nama: 'Penyelenggaraan', jenis: 'belanja'},
  {kod: '6080', nama: 'Pemasaran & Iklan', jenis: 'belanja'},
  {kod: '6090', nama: 'Pengangkutan & Minyak', jenis: 'belanja'},
  {kod: '6100', nama: 'Perjalanan & Urusan Luar', jenis: 'belanja'},
  {kod: '6110', nama: 'Makan & Minum Staff', jenis: 'belanja'},
  {kod: '6120', nama: 'Lesen & Permit', jenis: 'belanja'},
  {kod: '6130', nama: 'Yuran Bank / Caj Online', jenis: 'belanja'},
  {kod: '6140', nama: 'Alat Tulis', jenis: 'belanja'},
  {kod: '6150', nama: 'Barang Kecil / Runcit', jenis: 'belanja'},
  {kod: '6900', nama: 'Susut nilai', jenis: 'belanja'},
  {kod: '6910', nama: 'Kerugian pelupusan aset', jenis: 'belanja'},
  {kod: '6990', nama: 'Lain-lain belanja', jenis: 'belanja'}
].map(a => ({...a, normal: a.normal || (['aset', 'kos', 'belanja'].includes(a.jenis) ? 'dr' : 'cr')}));
export const PETA_AKAUN = Object.fromEntries(AKAUN.map(a => [a.kod, a]));
export const namaAkaun = kod => PETA_AKAUN[kod]?.nama || kod;
export const akaunUntungRugi = kod => ['hasil', 'kos', 'belanja'].includes(PETA_AKAUN[kod]?.jenis);
export const JENIS_LABEL = {aset: 'Aset', liabiliti: 'Liabiliti', ekuiti: 'Ekuiti', hasil: 'Hasil', kos: 'Kos jualan', belanja: 'Belanja operasi'};

// ---------- Padanan kategori & cara bayar → akaun ----------
export const PETA_KATEGORI = {
  'Sabun & Kimia': '5010', 'Wax & Polish': '5020', 'Peralatan & Mesin': '5030', 'Tuala & Span': '5040', 'Barang Jualan (Minuman/Snek)': '5050',
  'Alat Ganti': '5060', 'Barang Guna Habis (Laci)': '5070',
  'Gaji & Upah': '6010', 'Elaun Pengurusan': '6015', 'Komisen Staff': '6020', 'Sewa Premis': '6030', 'Elektrik': '6040', 'Air': '6050', 'Internet & Telefon': '6060',
  'Penyelenggaraan': '6070', 'Penyelenggaraan Kecil': '6070', 'Pemasaran & Iklan': '6080', 'Pengangkutan & Minyak': '6090',
  'Perjalanan & Urusan Luar': '6100', 'Makan & Minum Staff': '6110', 'Lesen & Permit': '6120', 'Yuran Bank / Caj Online': '6130',
  'Alat Tulis': '6140', 'Barang Kecil / Runcit': '6150'
};
// Kategori → akaun. Tidak dikenali: pembelian → 5090, lain → 6990 (dipapar dalam "Perlu perhatian").
export function akaunKategori(jenis, kategori){
  const k = PETA_KATEGORI[(kategori || '').trim()];
  if(k) return {kod: k, dikenali: true};
  return {kod: jenis === 'pembelian' ? '5090' : '6990', dikenali: !kategori || kategori === 'Lain-lain'};
}
// Cara bayar → akaun kredit. Tidak dikenali → 2999 (akaun penggantung).
export function akaunBayar(bayar){
  const b = String(bayar || '').toLowerCase();
  if(/belum bayar|akruan/.test(b)) return {kod: '2020', dikenali: true};   // 🧾 kos gaji diakru bila penyata diluluskan
  // 🤝 Dibayar pihak berkaitan bagi pihak syarikat (17 Dis 2026) → syarikat berhutang kepada pembayar
  if(/syarikat berkaitan/.test(b)) return {kod: '2062', dikenali: true};
  if(/datin/.test(b)) return {kod: '2060', dikenali: true};
  if(/\bdato/.test(b)) return {kod: '2061', dikenali: true};
  if(/pengarah/.test(b)) return {kod: '2060', dikenali: true};
  if(/petty/.test(b)) return {kod: '1020', dikenali: true};
  if(/kredit|hutang/.test(b)) return {kod: '2010', dikenali: true};
  if(/pendahuluan/.test(b)) return {kod: '1050', dikenali: true};
  if(/bank|transfer|online|duitnow|fpx|\bqr\b|kad/.test(b)) return {kod: '1030', dikenali: true};
  if(/tunai|cash|laci/.test(b)) return {kod: '1010', dikenali: true};
  return {kod: '2999', dikenali: false};
}
// Kaedah jualan → akaun debit (kad & e-wallet dianggap masuk bank)
export const AKAUN_KAEDAH_JUALAN = {tunai: '1010', qr: '1030', kad: '1030', ewallet: '1030', lain: '1030'};

// ---------- Utiliti ----------
export const sen = n => Math.round((Number(n) || 0) * 100);
export const rm = s => Math.round(s) / 100;
const UNIT_KEDAI = ['mama-lion', 'lion-king'];

// Jurnal: {id, tarikh, sumber, rujukan, perkara, baris:[{kod, unit, dr, cr}] (sen), isu?: [teks]}
function jurnal(id, tarikh, sumber, perkara, baris, isu = []){
  return {id, tarikh, sumber, perkara: perkara || '', baris: imbangUnit(baris.filter(b => b.dr || b.cr)), isu};
}
// Setiap unit mesti seimbang: beza ditutup dengan 1900 Akaun antara unit (jumlah syarikat = 0)
export function imbangUnit(baris){
  const beza = {};
  baris.forEach(b => { beza[b.unit] = (beza[b.unit] || 0) + (b.dr || 0) - (b.cr || 0); });
  const tambah = Object.entries(beza).filter(([, v]) => v !== 0).map(([unit, v]) => ({kod: '1900', unit, dr: v < 0 ? -v : 0, cr: v > 0 ? v : 0}));
  return tambah.length ? [...baris, ...tambah] : baris;
}
export const seimbang = j => j.baris.reduce((t, b) => t + (b.dr || 0) - (b.cr || 0), 0) === 0;

// ---------- Jurnal terbitan ----------
// Satu entri Akaun (jualan / pembelian / belanja / petty / pindahan) → jurnal.
export function jurnalEntri(e, unit){
  if(!e || !e.tarikh || e.batal) return [];
  const id = `${unit}/${e.id}`, amaun = sen(e.amaun), perkara = e.perkara || e.catatan || e.kategori || e.jenis;
  if(e.jenis === 'jualan'){
    const hasil = unit === 'media' ? '4020' : '4010';
    let pecah = Object.entries(AKAUN_KAEDAH_JUALAN).map(([k, kod]) => ({kod, unit, dr: sen(e[k]), cr: 0})).filter(b => b.dr > 0);
    const jum = pecah.reduce((t, b) => t + b.dr, 0), isu = [];
    const total = amaun || jum;
    if(total <= 0) return [];
    if(jum !== total){
      const beza = total - jum;
      if(!jum) isu.push('Tiada pecahan cara bayar — dianggap tunai');
      else isu.push(`Pecahan cara bayar (RM ${(jum / 100).toFixed(2)}) tidak sama dengan jumlah — beza ke tunai`);
      pecah.push({kod: '1010', unit, dr: beza > 0 ? beza : 0, cr: beza < 0 ? -beza : 0});
    }
    return [jurnal(id, e.tarikh, 'jualan', perkara, [...pecah, {kod: hasil, unit, dr: 0, cr: total}], isu)];
  }
  if(!(amaun > 0)) return [];
  if(e.jenis === 'petty'){
    if(e.petty_arah === 'masuk') return [jurnal(id, e.tarikh, 'petty', perkara || 'Top-up petty cash', [{kod: '1020', unit, dr: amaun, cr: 0}, {kod: '1010', unit, dr: 0, cr: amaun}])];
    const k = akaunKategori('belanja', e.kategori), isu = k.dikenali ? [] : [`Kategori "${e.kategori}" belum dipetakan`];
    return [jurnal(id, e.tarikh, 'petty', perkara, [{kod: k.kod, unit, dr: amaun, cr: 0}, {kod: '1020', unit, dr: 0, cr: amaun}], isu)];
  }
  // 🧾 Jurnal auto (gaji: liabiliti caruman, pendahuluan & bayaran; caruman dibayar; bayaran staf dari laci)
  //    e.baris = [{kod, dr, cr, unit?}] dalam RM. Tidak seimbang → beza ke 2999 (dipapar dalam "Perlu perhatian").
  if(e.jenis === 'jurnal'){
    const bs = (e.baris || []).map(b => ({kod: b.kod, unit: b.unit || unit, dr: sen(b.dr), cr: sen(b.cr)})).filter(b => b.kod && (b.dr || b.cr));
    if(!bs.length) return [];
    const isu = [], beza = bs.reduce((t, b) => t + b.dr - b.cr, 0);
    bs.filter(b => !PETA_AKAUN[b.kod]).forEach(b => isu.push(`Akaun ${b.kod} tidak wujud`));
    if(beza){ isu.push(`Jurnal tidak seimbang RM ${(beza / 100).toFixed(2)} — beza ke akaun penggantung`); bs.push({kod: '2999', unit, dr: beza < 0 ? -beza : 0, cr: beza > 0 ? beza : 0}); }
    return [jurnal(id, e.tarikh, e.sumber || 'jurnal', perkara, bs, isu)];
  }
  // 💼 Tunai kedai diambil Dato' / Datin (Tutup Kaunter): kurangkan akaun semasa pengarah, bukan untung rugi
  if(e.jenis === 'pengarah'){
    const b = akaunBayar(e.bayar || 'Tunai');
    const dt = (e.butiran || []).filter(x => /dato/i.test(x.pengambil || '') && !/datin/i.test(x.pengambil || '')).reduce((t, x) => t + sen(x.amaun), 0), dn = amaun - Math.min(dt, amaun);
    return [jurnal(id, e.tarikh, 'pengarah', perkara, [...(dn ? [{kod: '2060', unit, dr: dn, cr: 0}] : []), ...(amaun - dn ? [{kod: '2061', unit, dr: amaun - dn, cr: 0}] : []), {kod: b.kod, unit, dr: 0, cr: amaun}], b.dikenali ? [] : [`Cara bayar "${e.bayar || '—'}" tidak dikenali`])];
  }
  if(!['pembelian', 'belanja', 'pindahan'].includes(e.jenis)) return [];
  const k = akaunKategori(e.jenis, e.kategori), b = akaunBayar(e.bayar), isu = [];
  if(!k.dikenali) isu.push(`Kategori "${e.kategori}" belum dipetakan`);
  if(!b.dikenali) isu.push(`Cara bayar "${e.bayar || '—'}" tidak dikenali — masuk akaun penggantung`);
  const unitKos = e.jenis === 'pindahan' ? (e.keUnit || 'pejabat') : unit;
  const out = [jurnal(id, e.tarikh, e.jenis, perkara, [{kod: k.kod, unit: unitKos, dr: amaun, cr: 0}, {kod: b.kod, unit, dr: 0, cr: amaun}], isu)];
  // Hutang pembekal yang ditanda lunas → bayaran (dianggap melalui bank)
  if(b.kod === '2010' && e.lunas){
    const t = e.tarikh_lunas || e.tarikh;
    const bl = akaunBayar(e.bayar_lunas || 'Bank / Transfer');   // cara bayar sebenar semasa "Tanda lunas" (lama: dianggap bank)
    out.push(jurnal(id + '/lunas', t, 'lunas', `Bayar hutang: ${perkara}`, [{kod: '2010', unit, dr: amaun, cr: 0}, {kod: bl.kod === '2010' ? '1030' : bl.kod, unit, dr: 0, cr: amaun}],
      e.bayar_lunas ? [] : ['Bayaran hutang dianggap melalui bank']));
  }
  return out;
}
// Bank-in tunai yang disahkan: tunai laci → bank
export function jurnalBankin(x, unit){
  if(!x || x.status !== 'disahkan' || !x.tarikh) return [];
  const a = sen(x.amaun); if(!(a > 0)) return [];
  return [jurnal(`bankin/${unit}/${x.id}`, x.tarikh, 'bankin', `Bank-in tunai ${x.bank || ''} ${x.rujukan || ''}`.trim(), [{kod: '1030', unit, dr: a, cr: 0}, {kod: '1010', unit, dr: 0, cr: a}])];
}
// Pendahuluan perjalanan: wang diberi (aset 1050), lebihan dipulang, bayaran tambahan syarikat. Tuntutan diluluskan datang dari entri pj-*.
export function jurnalPendahuluan(p){
  if(!p || !p.tarikh) return [];
  const unit = p.unit || 'pejabat', out = [], a = sen(p.amaun), nm = p.penerimaNama || '';
  if(a > 0){ const s = akaunBayar(p.sumber); out.push(jurnal(`pj/${p.id}`, p.tarikh, 'pendahuluan', `Pendahuluan perjalanan ${nm}${p.tujuan ? ' — ' + p.tujuan : ''}`,
    [{kod: '1050', unit, dr: a, cr: 0}, {kod: s.kod, unit, dr: 0, cr: a}], s.dikenali ? [] : [`Sumber wang "${p.sumber || '—'}" tidak dikenali`])); }
  (p.selesai || []).forEach(g => {
    const v = sen(g.amaun); if(!(v > 0)) return;
    const c = akaunBayar(g.cara || 'Tunai'), pulang = g.arah === 'pulang';
    out.push(jurnal(`pj/${p.id}/${g.id}`, g.tarikh || p.tarikh, 'pendahuluan', `${pulang ? 'Lebihan dipulang' : 'Bayaran tambahan'} — pendahuluan ${nm}`,
      pulang ? [{kod: c.kod, unit, dr: v, cr: 0}, {kod: '1050', unit, dr: 0, cr: v}] : [{kod: '1050', unit, dr: v, cr: 0}, {kod: c.kod, unit, dr: 0, cr: v}]));
  });
  return out;
}
// Daftar aset: kos (kredit akaun penggantung sehingga sumber bayaran dipadan — Fasa C), susut nilai setiap TK, pelupusan.
// susut(a, fy) → {caj, ...} ialah fungsi susutAset dalam Akaun (garis lurus bulanan) supaya angka sama dengan Laporan Tahunan.
export function jurnalAset(a, fyAkhir, susut){
  if(!a || !a.tarikhBeli || !(+a.kos > 0)) return [];
  const unit = a.unit || 'pejabat', kos = sen(a.kos), out = [], nm = a.nama || 'Aset';
  out.push(jurnal(`aset/${a.id}`, a.tarikhBeli, 'aset', `Kos aset: ${nm}`, [{kod: '1500', unit, dr: kos, cr: 0}, {kod: '2999', unit, dr: 0, cr: kos}],
    ['Sumber bayaran aset belum dipadan (bank / sewa beli / pengarah) — Fasa C']));
  const [y, m] = a.tarikhBeli.split('-').map(Number), fyMula = m > 3 ? y + 1 : y;
  let terkumpul = 0;
  for(let fy = fyMula; fy <= fyAkhir; fy++){
    const caj = sen(susut(a, fy).caj);
    if(caj > 0){ terkumpul += caj; out.push(jurnal(`aset/${a.id}/susut/${fy}`, `${fy}-03-31`, 'susut', `Susut nilai TK ${fy}: ${nm}`, [{kod: '6900', unit, dr: caj, cr: 0}, {kod: '1590', unit, dr: 0, cr: caj}])); }
  }
  if(a.tarikhLupus){
    const rugi = kos - terkumpul;
    out.push(jurnal(`aset/${a.id}/lupus`, a.tarikhLupus, 'aset', `Pelupusan aset: ${nm}`,
      [{kod: '1590', unit, dr: terkumpul, cr: 0}, {kod: '6910', unit, dr: rugi > 0 ? rugi : 0, cr: rugi < 0 ? -rugi : 0}, {kod: '1500', unit, dr: 0, cr: kos}],
      ['Hasil jualan aset (jika ada) perlu direkod dengan jurnal manual']));
  }
  return out;
}
// Jurnal manual (akaun/syarikat/jurnal/{id}): baris {kod, unit, dr, cr} dalam RM
export function jurnalManual(j){
  if(!j || !j.tarikh || !Array.isArray(j.baris)) return [];
  return [{id: `manual/${j.id}`, tarikh: j.tarikh, sumber: 'manual', perkara: j.perkara || '', rujukan: j.rujukan || '',
    baris: j.baris.map(b => ({kod: String(b.kod), unit: b.unit || 'pejabat', dr: sen(b.dr), cr: sen(b.cr), nota: b.nota || ''})).filter(b => b.dr || b.cr), isu: []}];
}
// Semak borang jurnal manual sebelum disimpan
export function semakManual(j){
  const ralat = [];
  if(!j.tarikh) ralat.push('Tarikh wajib');
  if(!(j.perkara || '').trim()) ralat.push('Perkara wajib');
  const baris = (j.baris || []).filter(b => sen(b.dr) || sen(b.cr));
  if(baris.length < 2) ralat.push('Sekurang-kurangnya 2 baris');
  baris.forEach((b, i) => { if(!PETA_AKAUN[b.kod]) ralat.push(`Baris ${i + 1}: pilih akaun`); if(sen(b.dr) && sen(b.cr)) ralat.push(`Baris ${i + 1}: isi debit ATAU kredit sahaja`); if(sen(b.dr) < 0 || sen(b.cr) < 0) ralat.push(`Baris ${i + 1}: amaun negatif`); });
  const dr = baris.reduce((t, b) => t + sen(b.dr), 0), cr = baris.reduce((t, b) => t + sen(b.cr), 0);
  if(dr !== cr) ralat.push(`Debit (RM ${(dr / 100).toFixed(2)}) tidak sama dengan kredit (RM ${(cr / 100).toFixed(2)})`);
  return ralat;
}

// Bina semua jurnal daripada data mentah
// D = {entri: {unit: [e]}, bankin: {unit: [x]}, pendahuluan: [p], aset: [a], manual: [j]}, fyAkhir, susut
export function binaJurnal(D, fyAkhir, susut, {mula, pembukaan} = {}){
  if(mula) return [...pembukaanAuto(D, mula, susut, pembukaan), ...binaJurnal(D, fyAkhir, susut).filter(j => j.tarikh >= mula)]
    .sort((a, b) => a.tarikh.localeCompare(b.tarikh) || a.id.localeCompare(b.id));
  const out = [];
  Object.entries(D.entri || {}).forEach(([u, l]) => l.forEach(e => out.push(...jurnalEntri(e, u))));
  Object.entries(D.bankin || {}).forEach(([u, l]) => l.forEach(x => out.push(...jurnalBankin(x, u))));
  (D.pendahuluan || []).forEach(p => out.push(...jurnalPendahuluan(p)));
  if(susut) (D.aset || []).forEach(a => out.push(...jurnalAset(a, fyAkhir, susut)));
  (D.manual || []).forEach(j => out.push(...jurnalManual(j)));
  return out.sort((a, b) => a.tarikh.localeCompare(b.tarikh) || a.id.localeCompare(b.id));
}

// ---------- Laporan ----------
// Imbangan Duga bagi tempoh {mula, akhir} (YYYY-MM-DD). Akaun Kunci Kira-kira kumulatif; Untung Rugi sebelum `mula` ditutup ke 3020 Untung tertahan.
// unit: tapis satu unit (pilihan). Hasil: {baris:[{kod, nama, jenis, dr, cr, baki}], jumDr, jumCr, seimbang, untungBersih}
export function imbanganDuga(J, {mula, akhir, unit} = {}){
  const baki = {};
  J.forEach(j => {
    if(akhir && j.tarikh > akhir) return;
    const lama = mula && j.tarikh < mula;
    j.baris.forEach(b => {
      if(unit && b.unit !== unit) return;
      const kod = lama && akaunUntungRugi(b.kod) ? '3020' : b.kod;
      baki[kod] = (baki[kod] || 0) + (b.dr || 0) - (b.cr || 0);
    });
  });
  const baris = Object.entries(baki).filter(([, v]) => v !== 0).sort(([a], [b]) => a.localeCompare(b))
    .map(([kod, v]) => ({kod, nama: namaAkaun(kod), jenis: PETA_AKAUN[kod]?.jenis || 'aset', dr: v > 0 ? v : 0, cr: v < 0 ? -v : 0, baki: v}));
  const jumDr = baris.reduce((t, r) => t + r.dr, 0), jumCr = baris.reduce((t, r) => t + r.cr, 0);
  const untungBersih = -baris.filter(r => akaunUntungRugi(r.kod)).reduce((t, r) => t + r.baki, 0);
  return {baris, jumDr, jumCr, seimbang: jumDr === jumCr, untungBersih};
}
// Lejar Am satu akaun: baki bawa ke hadapan + baris dalam tempoh, dengan baki berjalan (sen)
export function lejarAm(J, kod, {mula, akhir, unit} = {}){
  let bawa = 0; const baris = [];
  J.forEach(j => {
    if(akhir && j.tarikh > akhir) return;
    j.baris.forEach(b => {
      if(b.kod !== kod || (unit && b.unit !== unit)) return;
      const v = (b.dr || 0) - (b.cr || 0);
      if(mula && j.tarikh < mula){ if(!akaunUntungRugi(kod)) bawa += v; return; }
      baris.push({tarikh: j.tarikh, id: j.id, sumber: j.sumber, perkara: j.perkara, unit: b.unit, dr: b.dr || 0, cr: b.cr || 0});
    });
  });
  let b = bawa; baris.forEach(r => { b += r.dr - r.cr; r.baki = b; });
  return {bawa, baris, akhir: b};
}
// Jurnal yang perlu perhatian dalam tempoh (isu padanan)
export function senaraiIsu(J, {mula, akhir} = {}){
  return J.filter(j => j.isu?.length && (!mula || j.tarikh >= mula) && (!akhir || j.tarikh <= akhir));
}
export const UNIT_LEJAR = [...UNIT_KEDAI, 'pejabat', 'media'];

// ================================================================
// Fasa C — tarikh potong (cut-over), baki pembukaan, Kunci Kira-kira, kunci bulan
// Tetapan: akaun/syarikat/lejar/tetapan {mula: 'YYYY-04-01', pembukaan: {baris:[{kod, unit, dr, cr, nota}]}, kunciHingga: 'YYYY-MM', cap: {bulan: {bil, jum}}}
// Rekod sebelum `mula` tidak masuk lejar. Baki pembukaan = angka yang boleh dibuktikan (bank ikut penyata, tunai ikut kiraan);
// aset Daftar Aset & hutang pembekal yang belum lunas pada tarikh potong dimasukkan automatik; bezanya ke 3990 Penyelarasan Pembukaan.
// ================================================================
export const AKAUN_PENYELARAS = '3990';
// Tarikh potong mesti awal tahun kewangan (1 April) supaya susut nilai tahunan tidak bertindih
export const mulaSah = t => /^\d{4}-04-01$/.test(t || '');
export function pembukaanAuto(D, mula, susut, pembukaan){
  const out = [];
  // Baki pembukaan yang diisi (bank, tunai, petty cash, liabiliti diketahui)
  const B = (pembukaan?.baris || []).map(b => ({kod: String(b.kod), unit: b.unit || 'pejabat', dr: sen(b.dr), cr: sen(b.cr)})).filter(b => (b.dr || b.cr) && PETA_AKAUN[b.kod]);
  if(B.length) out.push(jurnalPenyelaras('pembukaan', mula, 'Baki pembukaan (diisi)', B));
  // Aset dibeli sebelum tarikh potong: kos & susut nilai terkumpul hingga tarikh potong
  if(susut) (D.aset || []).forEach(a => {
    if(!a.tarikhBeli || a.tarikhBeli >= mula || !(+a.kos > 0) || (a.tarikhLupus && a.tarikhLupus < mula)) return;
    const unit = a.unit || 'pejabat', lama = jurnalAset(a, +mula.slice(0, 4), susut).filter(j => j.sumber === 'susut' && j.tarikh < mula);
    const terkumpul = lama.reduce((t, j) => t + j.baris.find(b => b.kod === '6900').dr, 0);
    out.push(jurnalPenyelaras(`pembukaan/aset/${a.id}`, mula, `Baki pembukaan aset: ${a.nama || 'Aset'}`, [{kod: '1500', unit, dr: sen(a.kos), cr: 0}, {kod: '1590', unit, dr: 0, cr: terkumpul}]));
  });
  // Hutang pembekal (Kredit) sebelum tarikh potong yang belum lunas pada tarikh potong
  Object.entries(D.entri || {}).forEach(([u, l]) => l.forEach(e => {
    if(!e.tarikh || e.tarikh >= mula || e.batal || akaunBayar(e.bayar).kod !== '2010' || !['pembelian', 'belanja'].includes(e.jenis)) return;
    if(e.lunas && (e.tarikh_lunas || e.tarikh) < mula) return;
    const a = sen(e.amaun); if(!(a > 0)) return;
    out.push(jurnalPenyelaras(`pembukaan/hutang/${u}/${e.id}`, mula, `Baki pembukaan hutang: ${e.perkara || e.pembekal || ''}`, [{kod: '2010', unit: u, dr: 0, cr: a}]));
  }));
  return out;
}
// Jurnal pembukaan: beza debit/kredit setiap unit ditutup dengan 3990
function jurnalPenyelaras(id, tarikh, perkara, baris){
  const beza = {};
  baris.forEach(b => { beza[b.unit] = (beza[b.unit] || 0) + b.dr - b.cr; });
  const tutup = Object.entries(beza).filter(([, v]) => v).map(([unit, v]) => ({kod: AKAUN_PENYELARAS, unit, dr: v < 0 ? -v : 0, cr: v > 0 ? v : 0}));
  return {id, tarikh, sumber: 'pembukaan', perkara, baris: [...baris, ...tutup], isu: []};
}
// Kunci Kira-kira daripada Imbangan Duga (T dari imbanganDuga pada akhir tempoh). Amaun dalam sen, positif ikut baki biasa.
export const SUSUNAN_KK = [
  {id: 'abs', tajuk: 'Aset bukan semasa', kod: ['1500', '1590'], tanda: 1},
  {id: 'as', tajuk: 'Aset semasa', kod: ['1010', '1020', '1030', '1050', '1060', '1070', '1080', '1900'], tanda: 1},
  {id: 'ls', tajuk: 'Liabiliti semasa', kod: ['2010', '2020', '2030', '2060', '2061', '2062', '2999'], tanda: -1},   // amaun terhutang kepada pihak berkaitan: tanpa faedah, dibayar balik atas permintaan
  {id: 'lbs', tajuk: 'Liabiliti bukan semasa', kod: ['2040', '2050'], tanda: -1},
  {id: 'ek', tajuk: 'Ekuiti', kod: ['3010', '3020', '3990'], tanda: -1}
];
export function kunciKiraKira(T){
  const baki = Object.fromEntries(T.baris.map(r => [r.kod, r.baki]));
  const bah = SUSUNAN_KK.map(s => { const baris = s.kod.filter(k => baki[k]).map(k => ({kod: k, nama: namaAkaun(k), amaun: s.tanda * baki[k]}));
    return {...s, baris, jumlah: baris.reduce((t, b) => t + b.amaun, 0)}; });
  const ek = bah.find(b => b.id === 'ek');
  if(T.untungBersih){ ek.baris.push({kod: '', nama: 'Untung / (rugi) tahun semasa', amaun: T.untungBersih}); ek.jumlah += T.untungBersih; }
  const J = id => bah.find(b => b.id === id).jumlah;
  const jumAset = J('abs') + J('as'), jumLiab = J('ls') + J('lbs');
  return {bahagian: bah, jumAset, jumLiab, jumEkuiti: J('ek'), seimbang: jumAset === jumLiab + J('ek')};
}
// 🔒 Kunci bulan: cap jari setiap bulan (bilangan jurnal & jumlah debit) disimpan semasa dikunci; perubahan kemudian dikesan
export const bulanDikunci = (tarikh, kunciHingga) => !!(kunciHingga && tarikh && tarikh.slice(0, 7) <= kunciHingga);
export function capBulan(J, hingga, mula){
  const cap = {};
  J.forEach(j => { const b = j.tarikh.slice(0, 7); if(b > hingga || (mula && j.tarikh < mula)) return;
    (cap[b] ||= {bil: 0, jum: 0}); cap[b].bil++; cap[b].jum += j.baris.reduce((t, x) => t + (x.dr || 0), 0); });
  return cap;
}
export function bandingCap(capLama, J, hingga, mula){
  if(!capLama || !hingga) return [];
  const kini = capBulan(J, hingga, mula), bulan = [...new Set([...Object.keys(capLama), ...Object.keys(kini)])].sort();
  return bulan.filter(b => (capLama[b]?.bil || 0) !== (kini[b]?.bil || 0) || (capLama[b]?.jum || 0) !== (kini[b]?.jum || 0))
    .map(b => ({bulan: b, lama: capLama[b] || {bil: 0, jum: 0}, kini: kini[b] || {bil: 0, jum: 0}}));
}
