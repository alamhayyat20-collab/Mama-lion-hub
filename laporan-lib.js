import { bukaPaparan, bukaCetak, BAR_KEMBALI_CETAK, htmlNaikLampiran, htmlSenaraiLampiran, pasangSenaraiLampiran, bacaLampiran, simpanFail } from './paparan-lib.js?v=2026.12.05-1';
import { hariOperasi } from './safari-lib.js?v=2026.12.27-1';
import { lengkapKeluar, idPinda, jamHarian, fMinit } from './pekerja-lib.js?v=2026.12.31-1';   // 🕛 punch out automatik 12 malam
import { KAEDAH_PENUH, kaedahBaris, padanOrder, pindaKaedahLaporan, angkaLaporan, jualanHariDariOrder } from './pembetulan-lib.js?v=2026.12.23-1';
// =====================================================================
// laporan-lib.js — Tutup Kaunter / Daily Sales Report (format borang manual Mama Lion & Lion King)
// Data: lionsafari/{c}/tutup/{YYYY-MM-DD}      (rekod tutup kaunter + snapshot laporan)
//       lionsafari/{c}/tutup_foto/{YYYY-MM-DD} (gambar wang tunai — diambil dalam Apps Pekerja, kuasa 🔐 Tutup)
// Aliran: Apps Pekerja (kuasa Tutup) ambil gambar tunai & kiraan → Apps Kaunter semak & "Tutup & Hantar"
//         → Apps Pekerja (kuasa Semak) / Akaun sahkan. Cetak A4 & salin ke WhatsApp di mana-mana.
// =====================================================================
const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
const pad = n => String(n).padStart(2, '0');
const tarikhLocal = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export const hariIniT = () => hariOperasi();   // hari operasi (cut-off 4 pagi)
export const tambahHariT = (t, n) => { const d = new Date(t + 'T00:00:00'); d.setDate(d.getDate() + n); return tarikhLocal(d); };
const HARI = ['AHAD','ISNIN','SELASA','RABU','KHAMIS','JUMAAT','SABTU'];
export const namaHari = t => HARI[new Date(t + 'T00:00:00').getDay()];
const fT = t => { const [y,m,d] = t.split('-'); return `${d}/${m}/${y}`; };
const RMx = n => (Number(n) || 0).toLocaleString('en-MY', {minimumFractionDigits:2, maximumFractionDigits:2});
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const masaJ = ms => ms ? new Date(ms).toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'}) : '';
const masaMs = x => x?.masa?.toMillis ? x.masa.toMillis() : (x?.masa?.seconds ? x.masa.seconds * 1000 : (x?.masaPeranti || 0));

export const NAMA_CAW = {'mama-lion': 'MAMA LION PREMIUM CAR WASH', 'lion-king': 'LION KING PREMIUM CAR WASH'};
export const MODAL_FLOAT = 150;
export const KAEDAH_BAYAR_STAF = {bulanan: 'Bulanan (bersama gaji)', mingguan: 'Mingguan (tunai dari laci)', harian: 'Harian (tunai dari laci)'};
export const STATUS_TUTUP = {draf: 'Belum ditutup', dihantar: 'Menunggu semakan', disahkan: 'Disahkan'};
export const LAJUR = [['luar','LUAR'],['ld','LUAR & DALAM'],['promo','PROMO'],['polish','POLISH'],['lain','LAIN-LAIN SERVICES']];
const JAM_MAKS_MINIT = 8 * 60;

// Lajur borang: Luar = Cuci Luar; Luar & Dalam = pakej L&D; Promo = Promo A/B & Premium; Polish = Polish, Seat & Enjin Detail; Lain-lain = selebihnya & add-on
export function lajurPakej(o){
  const id = String(o.pakejId || ''), n = String(o.pakej || '').toLowerCase();
  if(id === 'p-cuci-luar') return 'luar';
  if(id.startsWith('p-ld-') || /luar\s*&\s*dalam|luar dan dalam/.test(n)) return 'ld';
  if(/^p-(promo|premium)/.test(id) || /promo|premium/.test(n)) return 'promo';
  if(/^p-(polish|seat|enjin-detail)/.test(id) || /polish|seat|deep clean|enjin.*detail/.test(n)) return 'polish';
  if(/^cuci luar$|^luar$/.test(n.trim())) return 'luar';
  return 'lain';
}
const kaedahPendek = k => ({'Tunai':'CASH', 'QR / eWallet':'QR', 'Kad':'CARD', 'Transfer':'TRANSFER'})[k] || (k || '');

// ---------------------------------------------------------------------
// Kira laporan harian daripada data mentah
// d = {tarikh, c, orders, ordersMinggu, petty, staf, tetapanPK, kehadiran, kehadiranMinggu, advance, rekod}
// ---------------------------------------------------------------------
export function kiraLaporan(d){
  const rekod = d.rekod || {}, float = Number(d.tetapanPK?.modalFloatCaw?.[d.c] ?? d.tetapanPK?.modalFloat ?? MODAL_FLOAT);   // 💵 float ikut cawangan (Akaun → Laporan Harian → kad Float)
  const hariBayar = Number(d.tetapanPK?.hariBayarMingguan ?? 0), hariIni = new Date(d.tarikh + 'T00:00:00').getDay() === hariBayar;
  const sah = (d.orders || []).filter(o => o.status !== 'Batal' && (o.bayar || o.freeWash)).sort((a,b) => (a.masaBayar||a.masaDibuat||0) - (b.masaBayar||b.masaDibuat||0));
  const baris = sah.map((o, i) => {
    const addon = r2([...(o.addon || []), ...(o.itemManual || [])].reduce((t,a) => t + (Number(a.harga)||0), 0)), jumlah = r2(o.jumlah);   // item manual → lajur Lain-lain
    const lj = lajurPakej(o), nilai = {luar:0, ld:0, promo:0, polish:0, lain:0};
    const pakejAmt = o.freeWash ? 0 : r2(Math.max(0, jumlah - addon));
    nilai[lj] = r2(nilai[lj] + pakejAmt); nilai.lain = r2(nilai.lain + (o.freeWash ? Math.min(addon, jumlah) : Math.min(addon, jumlah)));
    return {bil: i + 1, id: o.id || '', masa: masaJ(o.masaBayar || o.masaDibuat), kend: `${o.kenderaan || ''} ${o.plat || ''}`.trim(), pakej: o.pakej || '', rm: jumlah, nilai, lajur: lj,
      kaedah: o.freeWash ? (jumlah ? kaedahPendek(o.bayar?.kaedah) + ' + FOC' : 'FOC / LC') : kaedahPendek(o.bayar?.kaedah), tf: o.bayar?.rujukan || '',
      serve: o.mo?.nama || String(o.dibuatOleh || '').replace(/\s*\(.*\)\s*$/, ''), foc: o.freeWash ? r2(o.freeWash.nilai) : 0, ahli: o.ahli?.kod || ''};
  });
  const ikutK = k => r2(sah.filter(o => o.bayar?.kaedah === k).reduce((t,o) => t + (Number(o.jumlah)||0), 0));
  const tunai = ikutK('Tunai'), qr = ikutK('QR / eWallet'), kad = ikutK('Kad'), tf = ikutK('Transfer');
  const jumLajur = Object.fromEntries(LAJUR.map(([k]) => [k, r2(baris.reduce((t,b) => t + b.nilai[k], 0))]));
  const foc = baris.filter(b => b.foc).map(b => ({plat: b.kend, rm: b.foc, ahli: b.ahli}));

  // Bayaran staf dari laci (ikut tetapan setiap pekerja)
  const staf = d.staf || [], bayaran = [];
  const kaedahStaf = s => s.kaedahBayar || 'bulanan';
  const dari7 = tambahHariT(d.tarikh, -6);
  for(const s of staf){
    const k = kaedahStaf(s); if(k === 'bulanan') continue;
    if(k === 'mingguan' && !hariIni) continue;
    const oList = k === 'harian' ? sah : (d.ordersMinggu || []).filter(o => o.status !== 'Batal' && o.bayar && o.tarikhBayar >= dari7 && o.tarikhBayar <= d.tarikh);
    const kom = r2(oList.filter(o => o.mo?.id === s.id).reduce((t,o) => t + (Number(o.komisen)||0), 0));
    const ket = k === 'harian' ? 'harian' : `mingguan ${fT(dari7).slice(0,5)}–${fT(d.tarikh).slice(0,5)}`;
    if(kom > 0) bayaran.push({k: `kom-${s.id}`, stafId: s.id, nama: s.nama, idStaf: s.idStaf || '', jenis: 'Komisen', amaun: kom, ket});
    if(s.jenisPekerja === 'parttime' && Number(s.kadarJamPT) > 0){
      const hadir = (k === 'harian' ? d.kehadiran : d.kehadiranMinggu) || [];
      const ikutHari = {};
      hadir.filter(h => h.stafId === s.id && h.tarikh >= (k === 'harian' ? d.tarikh : dari7) && h.tarikh <= d.tarikh)
        .forEach(h => (ikutHari[h.tarikh] = ikutHari[h.tarikh] || []).push(h));
      let minit = 0;
      for(const [tH, l] of Object.entries(ikutHari)){ const pd = (d.pinda || []).find(p => p.stafId === s.id && p.tarikh === tH); const x0 = lengkapKeluar(l, {semasa: true});
        if(pd){ if((x0[0]?.cawangan || 'mama-lion') === d.c) minit += Math.min(Number(pd.minit) || 0, JAM_MAKS_MINIT); continue; }   // ⏱ pindaan jam: dibayar sekali, di cawangan punch pertama
        const x = x0.filter(h => (h.cawangan || 'mama-lion') === d.c); let buka = null, m = 0;
        for(const r of x){ if(r.jenis === 'masuk'){ if(!buka) buka = r; } else if(r.jenis === 'keluar' && buka){ m += (masaMs(r) - masaMs(buka)) / 60000; buka = null; } }
        minit += Math.min(m, JAM_MAKS_MINIT); }
      const jam = r2(minit / 60), amaun = r2(jam * Number(s.kadarJamPT));
      if(amaun > 0) bayaran.push({k: `pt-${s.id}`, stafId: s.id, nama: s.nama, idStaf: s.idStaf || '', jenis: 'Part-time', amaun, ket: `${ket} · ${jam} jam × RM${RMx(s.kadarJamPT)}`});
    }
  }
  const pilih = rekod.bayar || {};
  bayaran.forEach(b => b.dibayar = pilih[b.k] !== undefined ? !!pilih[b.k] : true);
  const advance = (d.advance || []).map(a => ({k: `adv-${a.id}`, id: a.id, stafId: a.stafId, nama: a.nama || '', amaun: r2(a.amaunLulus || a.amaun), tarikh: a.tarikh || ''}));
  advance.forEach(a => a.dibayar = !!pilih[a.k]);
  const belanjaLaci = (rekod.belanjaLaci || []).map(x => ({...x, amaun: r2(x.amaun)}));
  const minyakLaci = (rekod.minyakLaci || []).map(x => ({...x, amaun: r2(x.amaun)}));   // ⛽ minyak kenderaan syarikat → kos Pejabat / HQ
  // 💼 Duit diambil Dato' / Datin dari laci (bukan minyak, bukan kos kedai) → Akaun semasa pengarah (2060)
  const pengarahLaci = (rekod.pengarahLaci || []).map(x => ({...x, amaun: r2(x.amaun)}));
  // 💼 Elaun harian pengurusan Dato' / Datin (17 Dis 2026): RM100 seorang bagi setiap cawangan, setiap kali bertugas → Belanja "Elaun Pengurusan"
  const elaunLaci = (rekod.elaunLaci || []).map(x => ({...x, amaun: r2(x.amaun)}));
  const petty = (d.petty || []).filter(p => p.jenis === 'Belanja');

  const jumBayaranStaf = r2(bayaran.filter(b => b.dibayar).reduce((t,b) => t + b.amaun, 0));
  const jumKomisen = r2(bayaran.filter(b => b.dibayar && b.jenis === 'Komisen').reduce((t,b) => t + b.amaun, 0));
  const jumPT = r2(bayaran.filter(b => b.dibayar && b.jenis !== 'Komisen').reduce((t,b) => t + b.amaun, 0));
  const jumAdvance = r2(advance.filter(a => a.dibayar).reduce((t,a) => t + a.amaun, 0));
  const jumBelanja = r2(belanjaLaci.reduce((t,x) => t + x.amaun, 0));
  const jumMinyak = r2(minyakLaci.reduce((t,x) => t + x.amaun, 0));
  const jumPengarah = r2(pengarahLaci.reduce((t,x) => t + x.amaun, 0)), jumElaun = r2(elaunLaci.reduce((t,x) => t + x.amaun, 0));
  const keluar = r2(jumBayaranStaf + jumAdvance + jumBelanja + jumMinyak + jumPengarah + jumElaun);
  const bop = r2(float + tunai - keluar);
  const dikira = rekod.tunaiDikira != null && rekod.tunaiDikira !== '' ? r2(rekod.tunaiDikira) : null;
  return {tarikh: d.tarikh, hari: namaHari(d.tarikh), c: d.c, namaKedai: NAMA_CAW[d.c] || d.c, baris, jumLajur, jumlah: r2(tunai + qr + kad + tf), kereta: baris.length,
    tunai, qr, kad, tf, foc, jumFoc: r2(foc.reduce((t,x) => t + x.rm, 0)), bayaran, advance, belanjaLaci, minyakLaci, jumMinyak, pengarahLaci, jumPengarah, elaunLaci, jumElaun, petty, jumPetty: r2(petty.reduce((t,p) => t + (Number(p.amaun)||0), 0)),
    jumKomisen, jumPT, jumAdvance, jumBelanja, keluar, float, bop, dikira, beza: dikira == null ? null : r2(dikira - bop), bersih: dikira == null ? null : r2(dikira - float),
    hariBayarMingguan: hariIni};
}

// ---------------------------------------------------------------------
// Teks WhatsApp
// ---------------------------------------------------------------------
export function teksWhatsApp(L, rekod = {}){
  const b = [];
  b.push(`*${L.namaKedai}*`, `*DAILY SALES REPORT* — ${L.hari}, ${fT(L.tarikh)}`, ...(rekod.percubaan ? [`🧪 *REKOD PERCUBAAN*${rekod.catatanPemilik ? ' — ' + rekod.catatanPemilik : ''}`] : []), '');
  b.push(`🚗 Kenderaan: ${L.kereta}`);
  LAJUR.forEach(([k, n]) => { if(L.jumLajur[k]) b.push(`• ${n}: RM ${RMx(L.jumLajur[k])}`); });
  b.push('', `💰 *TOTAL SALES: RM ${RMx(L.jumlah)}*`, `• Cash: RM ${RMx(L.tunai)}`, `• QR / E-Wallet: RM ${RMx(L.qr)}`, `• Transfer: RM ${RMx(L.tf)}`, `• Card: RM ${RMx(L.kad)}`);
  if(L.foc.length){ b.push('', `🎁 FOC / Loyalty Card: ${L.foc.length} (RM ${RMx(L.jumFoc)})`); L.foc.forEach((f,i) => b.push(`${i+1}) ${f.plat} — RM ${RMx(f.rm)}`)); }
  const kom = L.bayaran.filter(x => x.dibayar && x.jenis === 'Komisen'), pt = L.bayaran.filter(x => x.dibayar && x.jenis !== 'Komisen');
  if(kom.length){ b.push('', '👷 Commission staff:'); kom.forEach((x,i) => b.push(`${i+1}) ${x.nama} — RM ${RMx(x.amaun)} (${x.ket})`)); }
  if(pt.length){ b.push('', '⏱ Part-time / OT:'); pt.forEach((x,i) => b.push(`${i+1}) ${x.nama} — RM ${RMx(x.amaun)}`)); }
  const adv = L.advance.filter(a => a.dibayar);
  if(adv.length){ b.push('', '💸 Advance staff:'); adv.forEach((x,i) => b.push(`${i+1}) ${x.nama} — RM ${RMx(x.amaun)}`)); }
  if(L.belanjaLaci.length){ b.push('', '🧾 Consumables / supplier (dari laci):'); L.belanjaLaci.forEach((x,i) => b.push(`${i+1}) ${x.perkara} — RM ${RMx(x.amaun)}`)); }
  if(L.minyakLaci?.length){ b.push('', '⛽ Minyak kenderaan syarikat (dari laci → Pejabat):'); L.minyakLaci.forEach((x,i) => b.push(`${i+1}) ${x.kenderaan} — ${x.pengambil} — RM ${RMx(x.amaun)}`)); }
  if(L.elaunLaci?.length){ b.push('', "💼 Elaun harian pengurusan (bertugas):"); L.elaunLaci.forEach((x,i) => b.push(`${i+1}) ${x.pengambil} — RM ${RMx(x.amaun)}`)); }
  if(L.pengarahLaci?.length){ b.push('', "💸 Pengeluaran lain Dato' / Datin (bukan elaun):"); L.pengarahLaci.forEach((x,i) => b.push(`${i+1}) ${x.pengambil}${x.tujuan ? ' — ' + x.tujuan : ''} — RM ${RMx(x.amaun)}`)); }
  b.push('', `📤 Cash paid out: RM ${RMx(L.keluar)}`, `🏦 Float: RM ${RMx(L.float)}`, `📊 Balance of payment (BOP): RM ${RMx(L.bop)}`);
  if(L.dikira != null){ b.push(`💵 Cash counted: RM ${RMx(L.dikira)}`, `${L.beza >= 0 ? '➕ Surplus' : '➖ Shortage'}: RM ${RMx(Math.abs(L.beza))}`, `*NET CASH BALANCE: RM ${RMx(L.bersih)}*`); }
  else b.push('💵 Cash counted: (belum)');
  b.push('', `Closed by: ${rekod.ditutupOleh || '-'}`, `Checked by: ${rekod.disemakOleh || '-'}`, `Status: ${STATUS_TUTUP[rekod.status || 'draf']}`);
  if(rekod.catatan) b.push('', `📝 ${rekod.catatan}`);
  if(rekod.pembetulan?.length){ b.push('', `✏️ Dibetulkan selepas ditutup:`); rekod.pembetulan.forEach(p => (p.perubahan || []).forEach(x => b.push(`• ${x.kend} RM ${RMx(x.rm)}: ${x.dari} → ${x.ke} (${p.oleh || ''}${p.sebab ? ' — ' + p.sebab : ''})`))); }
  return b.join('\n');
}

// ---------------------------------------------------------------------
// Cetakan A4 (format borang Daily Sales)
// ---------------------------------------------------------------------
export function htmlCetak(L, rekod = {}, foto = '', pra = null){
  const sel = (v, kosong = '') => v ? RMx(v) : kosong;
  const senarai = (l, f, min = 2) => { const a = l.map(f); while(a.length < min) a.push('______________________'); return `<div class="senarai">${a.map((x,i) => `<div>${i+1}) ${x}</div>`).join('')}</div>`; };
  const kom = L.bayaran.filter(x => x.dibayar && x.jenis === 'Komisen'), pt = L.bayaran.filter(x => x.dibayar && x.jenis !== 'Komisen');
  const baris = [...L.baris]; while(baris.length < 8) baris.push(null);
  const pendek = n => String(n || '').trim().split(/\s+/).filter(w => !/^(bin|binti|bt|b\.?|a\/l|a\/p)$/i.test(w)).slice(0, 2).join(' ');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Daily Sales ${L.tarikh} ${esc(L.namaKedai)}</title><style>
  @page{size:A4 landscape;margin:7mm 8mm}*{box-sizing:border-box}html,body{background:#fff}body{font-family:Arial,Helvetica,sans-serif;font-size:8pt;color:#111;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  h1{font-size:12.5pt;text-align:center;margin:0 0 2px;letter-spacing:.04em}.top{display:flex;justify-content:center;gap:28px;font-weight:700;font-size:9pt;margin-bottom:4px}
  table{border-collapse:collapse;width:100%;table-layout:fixed}th,td{border:.6pt solid #222;padding:1.5pt 3pt;vertical-align:middle;line-height:1.15;overflow:hidden}
  th{background:#f4dc8c;font-size:6.8pt;line-height:1.1}td{font-size:7.6pt}td.r{text-align:right;white-space:nowrap}td.c{text-align:center;white-space:nowrap}
  td.sat{white-space:nowrap;text-overflow:ellipsis}td.sat span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  thead{display:table-header-group}tr{page-break-inside:avoid;break-inside:avoid}
  .tot td{font-weight:700;background:#fff7d6}.grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:5px;page-break-inside:avoid;break-inside:avoid}
  .box{border:.6pt solid #222;padding:4px 6px;font-size:7.6pt}.box p{margin:4px 0 1px!important}.box b{display:inline}.ln{display:flex;justify-content:space-between;gap:6px;border-bottom:.5pt dotted #999;padding:1px 0}
  .big{font-size:8.6pt;font-weight:700}.sig{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:8px;text-align:center;font-size:7pt;page-break-inside:avoid;break-inside:avoid}
  .sig div{margin-top:24px;padding-top:2px;border-top:.6pt solid #222}.foto{page-break-inside:avoid;break-inside:avoid}.foto img{max-width:100%;max-height:150px;display:block;margin:3px auto 0;border:.5pt solid #999}
  .pos{color:#166534}.neg{color:#b91c1c}.small{font-size:6.6pt;color:#444}.senarai div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  @media screen{body{padding:10px;width:1080px;margin:auto}}
  </style></head><body>
  ${rekod.percubaan ? `<div style="border:2px dashed #b91c1c;color:#b91c1c;text-align:center;font-weight:800;padding:4px;margin-bottom:6px">REKOD PERCUBAAN — BUKAN JUALAN SEBENAR${rekod.catatanPemilik ? ' · ' + esc(rekod.catatanPemilik) : ''}</div>` : ''}
  ${pra ? `<div style="border:2px solid #92400e;background:#fffbeb;color:#92400e;text-align:center;font-weight:800;padding:5px;margin-bottom:6px;letter-spacing:.03em">LAPORAN PRA-TUTUP — DRAF, BELUM DITUTUP · Cetakan No. ${pra.no} · ${new Date(pra.masa).toLocaleString('en-GB')} · Oleh: ${esc(pra.oleh || '')}</div>` : ''}
  <h1>${esc(L.namaKedai)}</h1><div class="top"><span>TARIKH : ${fT(L.tarikh)}</span><span>HARI : ${L.hari}</span><span>DAILY SALES REPORT</span></div>
  <table><colgroup><col style="width:3.2%"><col style="width:4.6%"><col style="width:22%"><col style="width:6.2%">${LAJUR.map(() => '<col style="width:6.2%">').join('')}<col style="width:7.4%"><col style="width:7.4%"><col style="width:18.2%"></colgroup>
  <thead><tr><th>BIL.</th><th>MASA</th><th>JENIS KENDERAAN &amp; NO. PLAT</th><th>RM</th>${LAJUR.map(([,n]) => `<th>${n}</th>`).join('')}<th>CASH/QR/<br>TRANSFER</th><th>TF. NO</th><th>NAME SERVE</th></tr></thead><tbody>
  ${baris.map((b, i) => b ? `<tr><td class="c">${b.bil}</td><td class="c">${b.masa}</td><td class="sat"><span><b>${esc(b.kend)}</b> <span class="small" style="display:inline">· ${esc(b.pakej)}</span></span></td><td class="r">${RMx(b.rm)}</td>${LAJUR.map(([k]) => `<td class="r">${sel(b.nilai[k])}</td>`).join('')}<td class="c">${esc(b.kaedah)}</td><td class="sat"><span>${esc(b.tf)}</span></td><td class="sat"><span title="${esc(b.serve)}">${esc(pendek(b.serve))}</span></td></tr>`
    : `<tr><td class="c">${i+1}</td><td></td><td>&nbsp;</td><td></td>${LAJUR.map(() => '<td></td>').join('')}<td></td><td></td><td></td></tr>`).join('')}
  <tr class="tot"><td colspan="3" class="r">JUMLAH :</td><td class="r">${RMx(L.jumlah + L.jumFoc * 0)}</td>${LAJUR.map(([k]) => `<td class="r">${sel(L.jumLajur[k], '-')}</td>`).join('')}<td colspan="3">${L.kereta} kenderaan</td></tr></tbody></table>
  <div class="grid">
    <div class="box"><div class="ln big"><span>TOTAL SALES (RM)</span><span>${RMx(L.jumlah)}</span></div>
      <div class="ln"><span>QR / E-WALLET (RM)</span><span>${RMx(L.qr)}</span></div><div class="ln"><span>TRANSFER (RM)</span><span>${RMx(L.tf)}</span></div>
      <div class="ln"><span>CARD DEBIT/CREDIT (RM)</span><span>${RMx(L.kad)}</span></div><div class="ln"><span>CASH (RM)</span><span>${RMx(L.tunai)}</span></div>
      <p style="margin:8px 0 2px"><b>FREE OF CHARGE (FOC) / LOYALTY CARD (LC): (PLAT NO &amp; RM)</b></p>${senarai(L.foc, f => `${esc(f.plat)} — RM ${RMx(f.rm)}`)}</div>
    <div class="box"><p style="margin:0 0 2px"><b>COMMISSIONS STAFF: (NAME &amp; RM)</b></p>${senarai(kom, x => `${esc(x.nama)} — RM ${RMx(x.amaun)} <span class="small">(${esc(x.ket)})</span>`)}
      <p style="margin:8px 0 2px"><b>PARTIME / OVERTIME: (NAME &amp; RM)</b></p>${senarai(pt, x => `${esc(x.nama)} — RM ${RMx(x.amaun)} <span class="small">(${esc(x.ket)})</span>`)}
      <p style="margin:8px 0 2px"><b>ADVANCE STAFF: (NAME &amp; RM)</b></p>${senarai(L.advance.filter(a => a.dibayar), x => `${esc(x.nama)} — RM ${RMx(x.amaun)}`, 2)}</div>
    <div class="box"><p style="margin:0 0 2px"><b>CONSUMABLES / SUPPLIER PRODUCT</b> <span class="small">*attach with receipt*</span></p>${senarai(L.belanjaLaci, x => `${esc(x.perkara)} — RM ${RMx(x.amaun)}`, 2)}
      ${L.minyakLaci?.length ? `<p style="margin:6px 0 2px"><b>FUEL — COMPANY VEHICLES</b> <span class="small">*receipt attached · charged to HQ*</span></p>${senarai(L.minyakLaci, x => `${esc(x.kenderaan)} · ${esc(x.pengambil)} — RM ${RMx(x.amaun)}`, 1)}` : ''}
      ${L.elaunLaci?.length ? `<p style="margin:6px 0 2px"><b>MANAGEMENT DAILY ALLOWANCE</b></p>${senarai(L.elaunLaci, x => `${esc(x.pengambil)} — RM ${RMx(x.amaun)}`, 1)}` : ''}
      ${L.pengarahLaci?.length ? `<p style="margin:6px 0 2px"><b>DIRECTOR WITHDRAWAL</b> <span class="small">*director's current account · not a shop expense*</span></p>${senarai(L.pengarahLaci, x => `${esc(x.pengambil)}${x.tujuan ? ' · ' + esc(x.tujuan) : ''} — RM ${RMx(x.amaun)}`, 1)}` : ''}
      <div class="ln" style="margin-top:6px"><span>CASH PAID OUT (RM)</span><span>${RMx(L.keluar)}</span></div><div class="ln"><span>FLOAT / MODAL (RM)</span><span>${RMx(L.float)}</span></div>
      <div class="ln"><span>BALANCE OF PAYMENT (BOP) (RM)</span><span>${pra?.buta ? '________' : RMx(L.bop)}</span></div>
      <div class="ln"><span>KIRAAN 1 — JURUWANG (RM)</span><span>${rekod.kiraan1 ? RMx(rekod.kiraan1.jumlah) : '________'}</span></div>
      <div class="ln"><span>KIRAAN 2 — PENYELIA (RM)</span><span>${rekod.kiraan2 ? RMx(rekod.kiraan2.jumlah) : '________'}</span></div>
      <div class="ln"><span>CASH COUNTED (RM)</span><span>${L.dikira == null ? '________' : RMx(L.dikira)}</span></div>
      <div class="ln"><span>SURPLUS (+) / SHORTAGE (−) (RM)</span><span class="${L.beza >= 0 ? 'pos' : 'neg'}">${L.beza == null || pra?.buta ? '________' : (L.beza >= 0 ? '+' : '−') + RMx(Math.abs(L.beza))}</span></div>
      <div class="ln big"><span>NET CASH BALANCE (RM)</span><span>${L.bersih == null || pra?.buta ? '________' : RMx(L.bersih)}</span></div>
      ${L.petty.length ? `<div class="small" style="margin-top:4px">Petty cash hari ini (dana berasingan): RM ${RMx(L.jumPetty)}</div>` : ''}</div>
  </div>
  ${foto ? `<div class="box foto" style="margin-top:8px;page-break-inside:avoid"><b>GAMBAR WANG TUNAI SEMASA TUTUP KAUNTER</b> <span class="small">— diambil oleh ${esc(rekod.fotoOleh || '')} ${rekod.fotoMasa ? new Date(rekod.fotoMasa).toLocaleString('en-GB') : ''}</span><img src="${foto}"></div>` : ''}
  ${rekod.catatan ? `<div class="box" style="margin-top:8px"><b>NOTE / REMARKS:</b> ${esc(rekod.catatan)}</div>` : ''}
  ${rekod.catatanSemak ? `<div class="box" style="margin-top:8px"><b>CATATAN SEMAKAN:</b> ${esc(rekod.catatanSemak)}</div>` : ''}
  ${rekod.pembetulan?.length ? `<div class="box" style="margin-top:8px"><b>PEMBETULAN SELEPAS DITUTUP:</b> ${rekod.pembetulan.map(p => (p.perubahan || []).map(x => `${esc(x.kend)} RM ${RMx(x.rm)}: ${esc(x.dari)} → ${esc(x.ke)}`).join('; ') + ` — ${esc(p.oleh || '')}, ${new Date(p.masa).toLocaleString('en-GB')}${p.sebab ? ' (' + esc(p.sebab) + ')' : ''}`).join('<br>')}</div>` : ''}
  <div class="sig" ${pra ? 'style="grid-template-columns:repeat(6,1fr)"' : ''}>${pra ? `<div>KIRAAN 1 — JURUWANG<br><b>${esc(rekod.kiraan1?.oleh || '')}</b></div><div>KIRAAN 2 — PENYELIA<br><b>${esc(rekod.kiraan2?.oleh || '')}</b></div>` : ''}<div>CLOSED BY / CASHIER STAFF<br><b>${esc(rekod.ditutupOleh || '')}</b><br>${rekod.masaTutup ? new Date(rekod.masaTutup).toLocaleString('en-GB') : ''}</div>
    <div>CHECKED BY / ADMIN FINANCIAL<br><b>${esc(rekod.disemakOleh || '')}</b><br>${rekod.masaSemak ? new Date(rekod.masaSemak).toLocaleString('en-GB') : ''}</div>
    <div>APPROVED BY<br><b>DATIN NUR SAFARINI</b><br>DIRECTOR</div><div>APPROVED BY<br><b>DATO' MUHAMMAD ARIS</b><br>CHAIRMAN</div></div>
  <div class="small" style="margin-top:6px;text-align:right">Dijana oleh apps Mama Lion · Status: ${STATUS_TUTUP[rekod.status || 'draf']}</div>
  <script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`;
}
export function cetak(html, nama){
  const t = (String(html).match(/<title>([^<]*)<\/title>/i)?.[1] || 'Laporan').trim();
  return bukaCetak(html, {tajuk: t, nama: nama || t.replace(/[^\w\- ]+/g, '').replace(/\s+/g, '-')});
}
export async function kongsiWhatsApp(teks){
  try{ if(navigator.share){ await navigator.share({text: teks}); return; } }catch(e){ if(e.name === 'AbortError') return; }
  try{ await navigator.clipboard.writeText(teks); }catch(_){}
  window.open('https://wa.me/?text=' + encodeURIComponent(teks), '_blank');
}

// ---------------------------------------------------------------------
// Modul UI kongsi: mod 'kaunter' (Apps Kaunter: tutup & hantar), 'foto' (Apps Pekerja: gambar tunai),
// 'semak' (sahkan), 'lihat' (baca sahaja). ctx = {store, fs, cawangan(), pengguna(), tanda?(), toast, refresh, capGambar, mod, bolehSemak?, bolehBetul?() (Akaun: betulkan kaedah bayaran selepas ditutup)}
// ---------------------------------------------------------------------
export const KENDERAAN_SYARIKAT = ['Toyota Fortuner', 'Isuzu D-Max', 'Mercedes-Benz'];
export const PENGAMBIL_MINYAK = ["Dato'", 'Datin / Madam', 'Office', 'Lain-lain'];
export const PENGAMBIL_PENGARAH = ["Dato'", 'Datin / Madam'];
export const KADAR_ELAUN = 100;   // RM seorang, setiap cawangan, setiap kali bertugas (keputusan Dato' 17 Dis 2026)
// ✍️ Jaga teks yang sedang ditaip: paparan dilukis semula setiap kali data berubah (order, lampiran, rekod),
// jadi nilai medan disimpan dalam draf & fokus/kursor dipulihkan selepas lukis semula.
function jagaMedan(st, pemilih){
  st.tdraf = st.tdraf || {};
  pemilih.forEach(sel => document.querySelectorAll(sel).forEach(el => {
    if(el.disabled) return;
    if(st.tdraf[sel] !== undefined && el.value !== st.tdraf[sel]) el.value = st.tdraf[sel];
    const simpan = () => { st.tdraf[sel] = el.value; };
    el.addEventListener('input', simpan); el.addEventListener('change', simpan);
    el.addEventListener('focus', () => { st.tfokus = sel; });
    el.addEventListener('blur', () => setTimeout(() => { if(st.tfokus === sel && !document.activeElement?.matches?.(sel)) st.tfokus = null; }, 0));
    if(st.tfokus === sel && document.activeElement !== el){ el.focus({preventScroll: true}); try{ const n = el.value.length; el.setSelectionRange?.(n, n); }catch(_){} }
  }));
}
const buangDraf = (st, ...sel) => sel.forEach(k => { if(st.tdraf) delete st.tdraf[k]; if(st.tfokus === k) st.tfokus = null; });
const MEDAN_TUTUP = ['[data-lt-btlsebab]', '[data-lt-catatan]', '[data-lt-csemak]', '[data-lt-bperkara]', '[data-lt-bamaun]', '[data-lt-mamaun]', '[data-lt-mkend]', '[data-lt-mambil]', '[data-lt-pamaun]', '[data-lt-ptujuan]', '[data-lt-pambil]', '[data-lt-k1jum]', '[data-lt-k2jum]'];

export function modulTutup(ctx){
  const {store, fs} = ctx;
  const st = {tarikh: hariIniT(), data: null, rekod: null, foto: '', muat: false, ralat: '', unsub: [], c: null, lampiran: [], queue: null, k2oleh: null, k1ubah: false, draf: {}, fokus: null};
  const PECAHAN = [100, 50, 20, 10, 5, 1, 0.5, 0.2, 0.1, 0.05];
  const jumPecahan = pc => r2(PECAHAN.reduce((t, d) => t + d * (Number(pc?.[d]) || 0), 0));
  const T = () => ctx.tanda ? ctx.tanda() : {};
  // 16 Dis 2026 (Dato'): BOP & beza tunai tidak dipapar kepada juruwang / penyelia dan TIDAK menyekat Tutup Kaunter.
  // Juruwang isi tunai dalam laci; BOP & beza dikira sistem dan disemak di Pentadbiran.
  const sorokBOP = ctx.mod === 'kaunter' || ctx.mod === 'foto';
  const col = (c, n) => fs.collection(store, 'lionsafari', c, n);
  const K = n => fs.collection(store, 'kakitangan', 'mama-lion', n);
  const stop = () => { st.unsub.forEach(f => f && f()); st.unsub = []; };

  function mula(tarikh){
    stop(); if(tarikh) st.tarikh = tarikh; st.c = ctx.cawangan(); st.rekod = null; st.betul = null; st.foto = ''; st.data = null; st.ralat = ''; st.tdraf = {}; st.tfokus = null;
    st.unsub.push(fs.onSnapshot(fs.doc(col(st.c, 'tutup'), st.tarikh), s => { st.rekod = s.exists() ? s.data() : null; ctx.refresh(); }, e => { st.ralat = e.code || e.message; ctx.refresh(); }));
    st.unsub.push(fs.onSnapshot(fs.doc(col(st.c, 'tutup_foto'), st.tarikh), s => { st.foto = s.exists() ? s.data().data : ''; ctx.refresh(); }, () => {}));
    st.lampiran = [];
    st.unsub.push(fs.onSnapshot(fs.query(col(st.c, 'tutup_lampiran'), fs.where('tarikh', '==', st.tarikh)), s => { st.lampiran = s.docs.map(d => ({id: d.id, ...d.data()})).sort((a,b) => (a.masa||0) - (b.masa||0)); ctx.refresh(); }, () => {}));
    st.queue = null;
    st.k2oleh = null; st.k1ubah = false;
    if(ctx.mod === 'kaunter') st.unsub.push(fs.onSnapshot(fs.query(col(st.c, 'order'), fs.where('tarikhBayar', '==', st.tarikh)), s => {
      const k = s.docs.length + '|' + s.docs.reduce((t, d) => t + (Number(d.data().jumlah) || 0) + (d.data().status === 'Batal' ? 0.001 : 0), 0);
      if(st._kunciO != null && k !== st._kunciO && !st.muat){ st._kunciO = k; muatData(); } else st._kunciO = k; }, () => {}));
    if(ctx.mod === 'kaunter') st.unsub.push(fs.onSnapshot(fs.query(col(st.c, 'order'), fs.where('tarikh', '==', st.tarikh)), s => { st.queue = s.docs.map(d => d.data()).filter(o => o.status !== 'Batal' && !o.bayar).length; ctx.refresh(); }, () => {}));
    if(ctx.mod === 'kaunter' || ctx.mod === 'lihat' || ctx.mod === 'foto') muatData();
  }
  async function muatData(){
    st.muat = true; ctx.refresh();
    try{
      const t = st.tarikh, c = st.c, dari7 = tambahHariT(t, -6);
      const g = async q => (await fs.getDocs(q)).docs.map(x => ({id: x.id, ...x.data()}));
      const [orders, petty, staf, tp, kehadiran, adv, pinda, rosterHari] = await Promise.all([
        g(fs.query(col(c, 'order'), fs.where('tarikhBayar', '==', t))),
        g(fs.query(col(c, 'petty'), fs.where('tarikh', '==', t))).catch(() => []),
        g(col('mama-lion', 'staf')),
        fs.getDoc(fs.doc(K('tetapan'), 'umum')).then(s => s.exists() ? s.data() : {}).catch(() => ({})),
        g(fs.query(K('kehadiran'), fs.where('tarikh', '==', t))).catch(() => []),
        g(fs.query(K('permohonan'), fs.where('jenis', '==', 'advance'))).catch(() => []),
        g(fs.query(K('pinda_jam'), fs.where('bulan', 'in', [...new Set([dari7.slice(0,7), t.slice(0,7)])]))).catch(() => []),
        fs.getDoc(fs.doc(K('roster'), t)).then(s => s.exists() ? s.data() : {}).catch(() => ({}))
      ]);
      const mingguan = new Date(t + 'T00:00:00').getDay() === Number(tp.hariBayarMingguan ?? 0) && staf.some(s => s.kaedahBayar === 'mingguan');
      const [ordersMinggu, kehadiranMinggu] = mingguan ? await Promise.all([
        g(fs.query(col(c, 'order'), fs.where('tarikhBayar', '>=', dari7), fs.where('tarikhBayar', '<=', t))),
        g(fs.query(K('kehadiran'), fs.where('tarikh', '>=', dari7), fs.where('tarikh', '<=', t))).catch(() => [])]) : [[], []];
      const namaStaf = id => staf.find(s => s.id === id)?.nama || '';
      const advance = adv.filter(a => a.status === 'lulus' && (!a.dibayar || (a.dibayar.tarikh === t && a.dibayar.cawangan === c))).map(a => ({...a, nama: a.nama || namaStaf(a.stafId)}));
      st.data = {tarikh: t, c, orders, ordersMinggu, petty, staf: staf.filter(s => s.aktif !== false), tetapanPK: tp, kehadiran, kehadiranMinggu, advance, pinda, rosterHari};
    }catch(e){ console.error(e); st.ralat = 'Gagal memuat data: ' + (e.code || e.message); }
    st.muat = false; ctx.refresh();
  }
  const laporan = () => st.rekod?.laporan && st.rekod.status !== 'draf' ? st.rekod.laporan : (st.data ? kiraLaporan({...st.data, rekod: st.rekod || {}}) : null);
  // 👷 Jam pekerja hari ini (semua pekerja, kedua-dua kedai) — tiada kadar / RM di kaunter
  const jamHari = d => d ? jamHarian({tarikh: d.tarikh, staf: d.staf, kehadiran: d.kehadiran, pinda: d.pinda, syifStaf: d.rosterHari?.syif || {}, tetapan: d.tetapanPK}) : [];
  function htmlJamHari(){
    const J = jamHari(st.data); if(!J.length) return '';
    const belum = J.filter(x => x.belumTamat);
    return `<div class="lt-card"><h3>👷 Jam pekerja hari ini (${J.length})</h3><div class="lt-muted">Direkod ke Pentadbiran semasa kaunter ditutup & dikunci selepas kedua-dua kaunter ditutup. Semak sebelum tutup. Pengurusan disahkan berasingan oleh Dato' / Datin.</div>
      ${belum.length ? `<div class="lt-notice">⚠ Syif pagi belum tekan TAMAT SYIF: ${belum.map(x => esc(x.nama)).join(', ')}</div>` : ''}
      ${J.map(x => `<div class="lt-chk"><span><b>${esc(x.idStaf)} ${esc(x.nama)}</b> <small>${x.masuk ? masaJ(x.masuk) : ''}–${x.semasa ? 'sedang bekerja' : x.keluar ? masaJ(x.keluar) : ''}${x.auto ? ' (auto)' : ''}${x.dipinda ? ' · jam dipinda' : ''}</small></span><b>${fMinit(x.biasa)}${x.ot ? ` + OT ${fMinit(x.ot)}` : ''}</b></div>`).join('')}</div>`;
  }
  async function rekodJamHari(){
    const d = st.data; if(!d) return;
    const kh = await fs.getDocs(fs.query(K('kehadiran'), fs.where('tarikh', '==', d.tarikh))).then(s => s.docs.map(x => ({id: x.id, ...x.data()}))).catch(() => d.kehadiran);   // punch terkini
    await fs.setDoc(fs.doc(K('gaji_harian'), d.tarikh), {tarikh: d.tarikh, bulan: d.tarikh.slice(0,7), jam: jamHari({...d, kehadiran: kh}), tutup: {[d.c]: {oleh: ctx.pengguna(), masa: Date.now()}}, dikemaskini: fs.serverTimestamp(), ...T()}, {merge: true});
  }
  // 🔒 Kunci rekod jam hari itu bila KEDUA-DUA kaunter sudah ditutup (Firestore Rules menghalang pindaan selepas ini kecuali pemilik)
  async function kunciHari(){
    const t = st.tarikh, lain = Object.keys(NAMA_CAW).filter(c => c !== st.c), ref = fs.doc(K('kunci_hari'), t);
    if(st.rekod?.percubaan || (await fs.getDoc(ref)).exists()) return false;
    for(const c of lain){ const s = await fs.getDoc(fs.doc(col(c, 'tutup'), t)); if(!s.exists() || s.data().percubaan || !['dihantar', 'disahkan'].includes(s.data().status)) return false; }
    await fs.setDoc(ref, {tarikh: t, bulan: t.slice(0,7), oleh: ctx.pengguna(), masa: Date.now(), ...T()}); return true;
  }
  const kunci = () => ['dihantar', 'disahkan'].includes(st.rekod?.status);
  const simpanRekod = async d => fs.setDoc(fs.doc(col(st.c, 'tutup'), st.tarikh), {tarikh: st.tarikh, bulan: st.tarikh.slice(0,7), cawangan: st.c, ...d, dikemaskini: Date.now(), ...T()}, {merge: true});

  function html(){
    const r = st.rekod || {}, L = laporan(), status = r.status || 'draf', e = esc;
    const kepala = `<div class="lt-card"><div class="lt-between"><h3 style="margin:0">🔐 Tutup Kaunter — ${e(NAMA_CAW[st.c] || st.c)}</h3><span class="lt-tag lt-${status}">${STATUS_TUTUP[status]}</span></div>
      <div class="lt-row" style="margin-top:8px"><label style="margin:0">Tarikh</label><input type="date" data-lt-tarikh value="${st.tarikh}" max="${hariIniT()}" style="width:auto;margin:0"><b>${namaHari(st.tarikh)}</b></div>
      ${st.ralat ? `<div class="lt-notice">⚠ ${e(st.ralat)}</div>` : ''}${r.catatanSemak && status === 'draf' ? `<div class="lt-notice">↩ Dipulangkan oleh ${e(r.disemakOleh || '')}: ${e(r.catatanSemak)}</div>` : ''}${r.pembetulan?.length ? `<div class="lt-notice">✏️ Laporan ini dibetulkan selepas ditutup (${r.pembetulan.length} kali). Lihat "Rekod pembetulan" di bawah.</div>` : ''}</div>`;
    const fotoBox = `<div class="lt-card"><h3>📸 Gambar wang + Laporan Pra-Tutup</h3>${st.foto ? `<img src="${st.foto}" class="lt-foto" data-lt-besar><button class="lt-btn" data-lt-turunfoto style="width:100%;margin-top:6px">⬇ Muat turun gambar</button>` : '<p class="lt-muted">Belum ada gambar. Gambar diambil oleh pekerja yang diberi kuasa 🔐 Tutup dalam Apps Pekerja.</p>'}
      ${r.fotoOleh ? `<div class="lt-muted">Oleh ${e(r.fotoOleh)} · ${r.fotoMasa ? new Date(r.fotoMasa).toLocaleString('en-GB') : ''}</div>` : ''}
      ${r.tunaiDikira != null ? `<div class="lt-big">Tunai dikira: RM ${RMx(r.tunaiDikira)}</div>` : ''}
      ${(ctx.mod === 'foto' || ctx.mod === 'kaunter') && !kunci() && r.kiraan2 ? `<div class="lt-muted" style="margin-top:8px">Ikat wang yang dikira bersama <b>Laporan Pra-Tutup yang sudah ditandatangani</b>, kemudian ambil gambar dalam satu bingkai${st.foto ? ' (ambil semula jika perlu)' : ''}:</div>
        <div class="lt-row"><label class="lt-btn lt-pri" style="flex:1;text-align:center">📷 Kamera<input type="file" accept="image/*" capture="environment" data-lt-ambil style="display:none"></label><label class="lt-btn" style="flex:1;text-align:center">🖼 Galeri<input type="file" accept="image/*" data-lt-ambil style="display:none"></label></div>`
        : (ctx.mod === 'foto' || ctx.mod === 'kaunter') && !kunci() ? '<div class="lt-muted" style="margin-top:6px">Gambar diambil selepas Kiraan 2 (penyelia) disimpan.</div>' : ''}</div>`;
    const kiraanBox = (ctx.mod === 'kaunter' || ctx.mod === 'foto') && !kunci() ? htmlKiraan(L, r) : (r.kiraan1 || r.kiraan2 ? htmlKiraanRingkas(r) : '');
    const bolehLampir = !kunci() || ctx.bolehSemak;
    const lampiranBox = `<div class="lt-card"><h3>📎 Lampiran & dokumen (${st.lampiran.length})</h3><div class="lt-muted">Resit supplier, slip bank, penyata QR, invois atau dokumen lain berkaitan tutup kaunter hari ini.</div>
      ${htmlSenaraiLampiran(st.lampiran, {padam: bolehLampir, kosong: 'Belum ada lampiran.'})}${bolehLampir ? htmlNaikLampiran('tutup') : ''}</div>`;
    if(ctx.mod === 'foto') return kepala + kiraanBox + fotoBox + lampiranBox + (L ? ringkasHtml(L, r) : '') + butangKongsi(L);
    if(!L) return kepala + (st.muat ? '<div class="lt-card lt-muted">Memuatkan data jualan…</div>' : '<div class="lt-card lt-muted">Laporan belum ditutup oleh kaunter.</div>') + fotoBox + lampiranBox;
    const ed = ctx.mod === 'kaunter' && !kunci();
    const jadual = `<div class="lt-card lt-scroll"><h3>🚗 Senarai kenderaan (${L.kereta})</h3><table class="lt-t"><tr><th>#</th><th>Masa</th><th>Kenderaan & plat</th><th>RM</th>${LAJUR.map(([,n]) => `<th>${n}</th>`).join('')}<th>Bayar</th><th>TF No</th><th>Serve</th></tr>
      ${L.baris.map(b => `<tr><td>${b.bil}</td><td>${b.masa}</td><td>${e(b.kend)}<br><small>${e(b.pakej)}</small></td><td class="r">${RMx(b.rm)}</td>${LAJUR.map(([k]) => `<td class="r">${b.nilai[k] ? RMx(b.nilai[k]) : ''}</td>`).join('')}<td>${e(b.kaedah)}</td><td>${e(b.tf)}</td><td>${e(b.serve)}</td></tr>`).join('') || `<tr><td colspan="13" class="lt-muted">Tiada jualan.</td></tr>`}
      <tr class="lt-tot"><td colspan="3">JUMLAH</td><td class="r">${RMx(L.jumlah)}</td>${LAJUR.map(([k]) => `<td class="r">${L.jumLajur[k] ? RMx(L.jumLajur[k]) : '-'}</td>`).join('')}<td colspan="3"></td></tr></table></div>`;
    const bayaranHtml = `<div class="lt-card"><h3>👷 Bayaran staf dari laci</h3>${L.hariBayarMingguan ? '<div class="lt-muted">Hari bayaran mingguan — termasuk komisen & part-time 7 hari.</div>' : ''}
      ${L.bayaran.map(b => `<label class="lt-chk"><input type="checkbox" data-lt-bayar="${b.k}" ${b.dibayar ? 'checked' : ''} ${ed ? '' : 'disabled'}> <span><b>${e(b.nama)}</b> · ${b.jenis} <small>(${e(b.ket)})</small></span><b>RM ${RMx(b.amaun)}</b></label>`).join('') || '<p class="lt-muted">Tiada bayaran harian/mingguan hari ini. (Pekerja "Bulanan" dibayar bersama gaji.)</p>'}
      ${L.advance.length ? `<h4>💸 Advance diluluskan</h4>${L.advance.map(a => `<label class="lt-chk"><input type="checkbox" data-lt-bayar="${a.k}" ${a.dibayar ? 'checked' : ''} ${ed ? '' : 'disabled'}> <span><b>${e(a.nama)}</b> <small>dibayar dari laci hari ini?</small></span><b>RM ${RMx(a.amaun)}</b></label>`).join('')}` : ''}
      <h4>🧾 Consumables / supplier (dibayar dari laci)</h4>${L.belanjaLaci.map((x,i) => `<div class="lt-chk"><span>${e(x.perkara)}${x.resit ? ' 🧾' : ''}</span><b>RM ${RMx(x.amaun)}</b>${ed ? `<button class="lt-btn lt-x" data-lt-buang="${i}">✕</button>` : ''}</div>`).join('') || '<p class="lt-muted">Tiada.</p>'}
      ${ed ? `<div class="lt-row"><input data-lt-bperkara placeholder="Perkara (cth Sabun 20L)" style="flex:2;margin:0"><input data-lt-bamaun type="number" inputmode="decimal" step="0.01" placeholder="RM" style="flex:1;margin:0"></div>
        <div class="lt-row"><label class="lt-btn" style="flex:1;text-align:center">📷 Resit<input type="file" accept="image/*" capture="environment" data-lt-bresit style="display:none"></label><label class="lt-btn" style="flex:1;text-align:center">🖼 Galeri<input type="file" accept="image/*" data-lt-bresit style="display:none"></label><button class="lt-btn" data-lt-btambah style="flex:1">+ Tambah</button></div>` : ''}
      <h4>⛽ Minyak kenderaan syarikat (dari laci)</h4><div class="lt-muted">Petrol / diesel kenderaan syarikat yang diambil tunai dari laci. Kos masuk ke <b>Pejabat / HQ</b>, bukan kos kedai. Resit & PIN penyelia wajib.</div>
      ${(L.minyakLaci || []).map((x,i) => `<div class="lt-chk"><span>⛽ <b>${e(x.kenderaan)}</b> · ${e(x.pengambil)}${x.resit ? ' 🧾' : ''}<small> · lulus ${e(x.lulus || '')}</small></span><b>RM ${RMx(x.amaun)}</b>${ed ? `<button class="lt-btn lt-x" data-lt-mbuang="${i}">✕</button>` : ''}</div>`).join('') || '<p class="lt-muted">Tiada.</p>'}
      ${ed ? `<div class="lt-row"><select data-lt-mkend style="flex:2;margin:0">${kenderaanSenarai().map(k => `<option>${e(k)}</option>`).join('')}</select><select data-lt-mambil style="flex:1;margin:0">${PENGAMBIL_MINYAK.map(k => `<option>${e(k)}</option>`).join('')}</select></div>
        <div class="lt-row"><input data-lt-mamaun type="number" inputmode="decimal" step="0.01" placeholder="RM" style="flex:1;margin:0"><label class="lt-btn" style="flex:1;text-align:center">📷 Resit *<input type="file" accept="image/*" capture="environment" data-lt-mresit style="display:none"></label><label class="lt-btn" style="flex:1;text-align:center">🖼 Galeri<input type="file" accept="image/*" data-lt-mresit style="display:none"></label><button class="lt-btn" data-lt-mtambah style="flex:1">+ Tambah</button></div>` : ''}
      <h4>💼 Elaun harian pengurusan — Dato' / Datin bertugas</h4><div class="lt-muted">RM ${RMx(KADAR_ELAUN)} seorang bagi cawangan ini, setiap kali bertugas (mengurus, mencuci, ambil order, jaga kaunter). Diambil dari laci & direkod sebagai belanja kedai. PIN penyelia wajib.</div>
      ${(L.elaunLaci || []).map((x,i) => `<div class="lt-chk"><span>💼 <b>${e(x.pengambil)}</b> bertugas<small> · lulus ${e(x.lulus || '')}</small></span><b>RM ${RMx(x.amaun)}</b>${ed ? `<button class="lt-btn lt-x" data-lt-ebuang="${i}">✕</button>` : ''}</div>`).join('') || '<p class="lt-muted">Tiada.</p>'}
      ${ed ? `<div class="lt-row">${PENGAMBIL_PENGARAH.map(k => `<button class="lt-btn" data-lt-elaun="${e(k)}" style="flex:1" ${(L.elaunLaci || []).some(x => x.pengambil === k) ? 'disabled' : ''}>+ ${e(k)} bertugas (RM ${RMx(KADAR_ELAUN)})</button>`).join('')}</div>` : ''}
      <h4>💸 Pengeluaran lain Dato' / Datin (selain elaun)</h4><div class="lt-muted">Hanya jika diambil LEBIH daripada elaun, untuk kegunaan sendiri atau urusan lain. Masuk ke <b>akaun semasa pengarah</b> — bukan kos kedai. Jika untuk minyak kenderaan syarikat, rekod di ⛽ di atas (dengan resit). PIN penyelia wajib.</div>
      ${(L.pengarahLaci || []).map((x,i) => `<div class="lt-chk"><span>💼 <b>${e(x.pengambil)}</b>${x.tujuan ? ' · ' + e(x.tujuan) : ''}<small> · lulus ${e(x.lulus || '')}</small></span><b>RM ${RMx(x.amaun)}</b>${ed ? `<button class="lt-btn lt-x" data-lt-pbuang="${i}">✕</button>` : ''}</div>`).join('') || '<p class="lt-muted">Tiada.</p>'}
      ${ed ? `<div class="lt-row"><select data-lt-pambil style="flex:1;margin:0">${PENGAMBIL_PENGARAH.map(k => `<option>${e(k)}</option>`).join('')}</select><input data-lt-ptujuan placeholder="Untuk apa? (pilihan)" style="flex:2;margin:0"></div>
        <div class="lt-row"><input data-lt-pamaun type="number" inputmode="decimal" step="0.01" placeholder="RM" style="flex:1;margin:0"><button class="lt-btn" data-lt-ptambah style="flex:1">+ Tambah</button></div>` : ''}
      ${L.petty.length ? `<div class="lt-muted" style="margin-top:6px">Petty cash hari ini (dana berasingan, sudah direkod): RM ${RMx(L.jumPetty)}</div>` : ''}</div>`;
    const sk = semakan(L, r), siap = sk.every(x => x.ok || !x.wajib);
    const semakHtml = ed ? `<div class="lt-card lt-semak"><h3>✅ Senarai semak tutup kaunter</h3>${sk.map((x, i) => `<div class="lt-langkah ${x.ok ? 'ok' : x.wajib ? 'belum' : 'info'}"><span class="lt-no">${x.ok ? '✓' : i + 1}</span><div><b>${x.t}</b>${x.k ? `<small>${x.k}</small>` : ''}</div></div>`).join('')}</div>` : '';
    return kepala + semakHtml + jadual + htmlPembetulan(L, r) + ringkasHtml(L, r) + (ctx.mod === 'kaunter' ? htmlJamHari() : '') + bayaranHtml + kiraanBox + fotoBox + lampiranBox +
      `<div class="lt-card"><label>Nota / catatan${L.beza != null && Math.abs(L.beza) >= 1 && !sorokBOP ? ' (terangkan beza tunai jika tahu)' : ''}</label>${ed ? `<textarea data-lt-catatan rows="3" placeholder="Catatan juruwang / supervisor">${e(r.catatan || '')}</textarea>` : `<div class="lt-nota">${r.catatan ? e(r.catatan) : '<span class="lt-muted">Tiada nota daripada kaunter.</span>'}</div>`}
      ${ed ? `<button class="lt-btn lt-pri lt-bigbtn" data-lt-hantar ${siap ? '' : 'disabled'}>✅ TUTUP KAUNTER & HANTAR</button>${siap ? '' : '<div class="lt-muted" style="text-align:center">Lengkapkan langkah bertanda dalam senarai semak dahulu.</div>'}` : ''}
      ${r.lewat ? `<div class="lt-notice">🕐 Ditutup lewat${r.lewatSebab ? ' — ' + e(r.lewatSebab) : ''}</div>` : ''}
      ${ctx.mod === 'kaunter' && status === 'dihantar' ? '<div class="lt-muted">Sudah dihantar — menunggu semakan.</div>' : ''}</div>` + butangKongsi(L);
  }
  // ✏️ Pembetulan kaedah bayaran selepas laporan ditutup / disahkan (23 Dis 2026, Dato')
  //    Hanya Apps Akaun (mod 'lihat') & pengguna ctx.bolehBetul(). Order dibetulkan, laporan dikira semula,
  //    laporan asal disimpan sekali (laporanAsal) & setiap pembetulan direkod dalam rekod.pembetulan (siapa, bila, sebab, sebelum/selepas).
  const bolehBetul = () => ctx.mod === 'lihat' && kunci() && !!(ctx.bolehBetul && ctx.bolehBetul());
  const fK = k => ({'Tunai': 'Tunai', 'QR / eWallet': 'QR', 'Kad': 'Kad', 'Transfer': 'Transfer'})[k] || k;
  const fBeza = v => v == null ? '—' : (v >= 0 ? '+' : '−') + RMx(Math.abs(v));
  function htmlPembetulan(L, r){
    const e = esc, sej = r.pembetulan || [];
    const rekodHtml = sej.length ? `<h4>📜 Rekod pembetulan</h4>${sej.map(p => `<div class="lt-chk" style="display:block"><div><b>${new Date(p.masa).toLocaleString('en-GB')}</b> · oleh ${e(p.oleh || '')}</div>
      ${(p.perubahan || []).map(x => `<div>#${x.bil} ${e(x.kend)} RM ${RMx(x.rm)}: ${e(fK(x.dari))} → <b>${e(fK(x.ke))}</b></div>`).join('')}
      <div class="lt-muted">Cash ${RMx(p.sebelum?.tunai)} → ${RMx(p.selepas?.tunai)} · QR ${RMx(p.sebelum?.qr)} → ${RMx(p.selepas?.qr)} · BOP ${RMx(p.sebelum?.bop)} → ${RMx(p.selepas?.bop)} · Beza ${fBeza(p.sebelum?.beza)} → ${fBeza(p.selepas?.beza)}</div>
      <div class="lt-muted">Sebab: ${e(p.sebab || '')}</div></div>`).join('')}` : '';
    if(!bolehBetul()) return rekodHtml ? `<div class="lt-card">${rekodHtml}</div>` : '';
    if(!st.betul) return `<div class="lt-card"><h3>✏️ Betulkan kaedah bayaran</h3><div class="lt-muted">Jika kaunter tersalah pilih kaedah bayaran (cth pelanggan bayar QR tetapi direkod Tunai), betulkan di sini walaupun laporan sudah ${r.status === 'disahkan' ? 'disahkan' : 'dihantar'}. Cash, QR, BOP & beza dikira semula, dan setiap pembetulan direkod.</div>
      <button class="lt-btn" data-lt-betul style="width:100%;margin-top:8px">✏️ Betulkan kaedah bayaran</button>${rekodHtml}</div>`;
    const rows = L.baris.filter(b => kaedahBaris(b) && b.rm > 0);
    let pratonton = '';
    try{ const h = pindaKaedahLaporan(L, Object.entries(st.betul).map(([bil, ke]) => ({bil: Number(bil), ke})));
      if(h.butiran.length){ const A = angkaLaporan(L), B = angkaLaporan(h.L);
        pratonton = `<div class="lt-notice">Selepas pembetulan: Cash ${RMx(A.tunai)} → <b>${RMx(B.tunai)}</b> · QR ${RMx(A.qr)} → <b>${RMx(B.qr)}</b>${A.kad !== B.kad ? ` · Kad ${RMx(A.kad)} → <b>${RMx(B.kad)}</b>` : ''}${A.tf !== B.tf ? ` · Transfer ${RMx(A.tf)} → <b>${RMx(B.tf)}</b>` : ''} · BOP ${RMx(A.bop)} → <b>${RMx(B.bop)}</b> · Beza ${fBeza(A.beza)} → <b>${fBeza(B.beza)}</b></div>`; } }
    catch(err){ pratonton = `<div class="lt-notice">⚠ ${e(err.message)}</div>`; }
    return `<div class="lt-card"><h3>✏️ Betulkan kaedah bayaran</h3><div class="lt-muted">Tukar kaedah bayaran kereta yang tersalah. Jumlah jualan tidak berubah.</div>
      ${rows.map(b => { const kini = st.betul[b.bil] || kaedahBaris(b); return `<div class="lt-chk"><span>#${b.bil} <b>${e(b.kend)}</b> <small>${e(b.pakej)}</small></span><b>RM ${RMx(b.rm)}</b>
        <select data-lt-btlkaedah="${b.bil}" style="width:auto;margin:0">${KAEDAH_PENUH.map(k => `<option value="${e(k)}" ${k === kini ? 'selected' : ''}>${e(fK(k))}</option>`).join('')}</select></div>`; }).join('') || '<p class="lt-muted">Tiada bayaran yang boleh dibetulkan.</p>'}
      ${pratonton}
      <label>Sebab pembetulan *</label><textarea data-lt-btlsebab rows="2" placeholder="cth: Pelanggan bayar QR, kaunter tersalah tekan Tunai"></textarea>
      <div class="lt-row"><button class="lt-btn lt-pri" data-lt-btlsimpan style="flex:1">💾 Simpan pembetulan</button><button class="lt-btn" data-lt-btlbatal style="flex:1">Batal</button></div>${rekodHtml}</div>`;
  }
  async function simpanBetul(){
    const r = st.rekod || {}, L = laporan(); if(!L || !bolehBetul()) return;
    let h; try{ h = pindaKaedahLaporan(L, Object.entries(st.betul || {}).map(([bil, ke]) => ({bil: Number(bil), ke}))); }catch(err){ return ctx.toast('⚠ ' + err.message); }
    if(!h.butiran.length) return ctx.toast('Tiada kaedah bayaran yang ditukar');
    const sebab = String(document.querySelector('[data-lt-btlsebab]')?.value || st.tdraf?.['[data-lt-btlsebab]'] || '').trim();
    if(sebab.length < 5) return ctx.toast('Tulis sebab pembetulan (cth: pelanggan bayar QR, tersalah tekan Tunai)');
    if(!st.data?.orders) return ctx.toast('Data order belum dimuatkan — cuba sebentar lagi');
    const padan = padanOrder(L, st.data.orders), tiada = h.butiran.filter(b => !padan[b.bil]);
    if(tiada.length) return ctx.toast(`Order ${tiada.map(b => b.kend).join(', ')} tidak dijumpai — tiada apa-apa dibetulkan`);
    const A = angkaLaporan(L), B = angkaLaporan(h.L);
    if(!confirm(`Betulkan laporan ${fT(st.tarikh)} — ${NAMA_CAW[st.c] || st.c}?\n\n${h.butiran.map(b => `#${b.bil} ${b.kend} RM ${RMx(b.rm)}: ${fK(b.dari)} → ${fK(b.ke)}`).join('\n')}\n\nCash: ${RMx(A.tunai)} → ${RMx(B.tunai)}\nQR: ${RMx(A.qr)} → ${RMx(B.qr)}\nBOP: ${RMx(A.bop)} → ${RMx(B.bop)}\nBeza: ${fBeza(A.beza)} → ${fBeza(B.beza)}\n\nSebab: ${sebab}\n\nPembetulan ini direkod dengan nama anda.`)) return;
    const oleh = ctx.pengguna(), masa = Date.now();
    try{
      for(const b of h.butiran) await fs.updateDoc(fs.doc(col(st.c, 'order'), padan[b.bil].id), {'bayar.kaedah': b.ke,
        kaedahDibetulkan: {dari: b.dari, ke: b.ke, oleh, masa, sebab, tutup: st.tarikh}, dikemaskiniOleh: oleh});
      await simpanRekod({laporan: h.L, ...(r.laporanAsal ? {} : {laporanAsal: L}),
        pembetulan: [...(r.pembetulan || []), {masa, oleh, sebab, perubahan: h.butiran.map(b => ({...b, orderId: padan[b.bil].id})), sebelum: A, selepas: B}]});
      // Jualan harian di tab Jualan Akaun (akaun/{c}/entri/ls-{tarikh}) ikut kaedah baru — hanya jika rekod auto dari kaunter wujud
      const ref = fs.doc(fs.collection(store, 'akaun', st.c, 'entri'), 'ls-' + st.tarikh), lama = await fs.getDoc(ref).catch(() => null);
      if(lama?.exists?.() && lama.data().sumber === 'lionsafari'){
        const s = await fs.getDocs(fs.query(col(st.c, 'order'), fs.where('tarikhBayar', '==', st.tarikh)));
        await fs.setDoc(ref, {...jualanHariDariOrder(s.docs.map(d => d.data())), dibetulkanOleh: oleh, dibetulkanMasa: masa, dikemaskini: fs.serverTimestamp()}, {merge: true}).catch(err => console.warn('jualan akaun', err));
      }
      st.betul = null; buangDraf(st, '[data-lt-btlsebab]'); ctx.toast('✅ Pembetulan disimpan & direkod'); muatData();
    }catch(err){ console.error(err); ctx.toast('⚠ Gagal: ' + (err.code || err.message)); }
  }
  const tandaL = L => `${L.kereta}|${RMx(L.jumlah)}|${RMx(L.keluar)}`;
  const kenderaanSenarai = () => { const l = (ctx.kenderaan && ctx.kenderaan()) || []; return [...(l.length ? l : KENDERAAN_SYARIKAT), 'Lain-lain (tulis dalam Nota)']; };
  let resitMinyak = '';
  const praTerkini = (L, r) => !!(L && r.praCetak && r.praCetak.tanda === tandaL(L));
  function gridPecahan(id, pc = {}){
    pc = st.draf[id] || pc || {};
    return `<div class="lt-pc" data-lt-pcgrid="${id}">${PECAHAN.map(d => `<label><span>${d >= 1 ? 'RM' + d : (d * 100) + ' sen'}</span><input type="number" inputmode="numeric" min="0" step="1" data-lt-pc="${id}|${d}" value="${pc[d] ?? ''}" placeholder="0"></label>`).join('')}</div>
      <div class="lt-big" style="margin-top:6px">Jumlah: RM <span data-lt-pcjum="${id}">${RMx(jumPecahan(pc))}</span></div>`;
  }
  function htmlKiraanRingkas(r){
    return `<div class="lt-card"><h3>🧮 Kiraan tunai</h3>${r.kiraan1 ? `<div class="lt-ln"><span>Kiraan 1 — juruwang (${esc(r.kiraan1.oleh || '')})</span><b>RM ${RMx(r.kiraan1.jumlah)}</b></div>` : ''}
      ${r.kiraan2 ? `<div class="lt-ln"><span>Kiraan 2 — penyelia (${esc(r.kiraan2.oleh || '')})</span><b>RM ${RMx(r.kiraan2.jumlah)}</b></div>${r.kiraan2.sebab ? `<div class="lt-muted">Sebab beza kiraan: ${esc(r.kiraan2.sebab)}</div>` : ''}` : ''}</div>`;
  }
  function htmlKiraan(L, r){
    const k1 = r.kiraan1, k2 = r.kiraan2, pr = r.praCetak, terkini = praTerkini(L, r);
    const praH = ctx.mod === 'kaunter' ? `<div class="lt-langkah ${pr && terkini ? 'ok' : 'belum'}"><span class="lt-no">${pr && terkini ? '✓' : 'A'}</span><div><b>Laporan Pra-Tutup</b>
      <small>${pr ? `Cetakan No. ${pr.no} · ${new Date(pr.masa).toLocaleString('en-GB')} · ${esc(pr.oleh || '')}` : 'Belum dicetak.'}</small>
      ${pr && !terkini ? '<small style="color:#b91c1c;font-weight:700">⚠ Ada transaksi / wang keluar baru selepas cetakan — sila cetak semula.</small>' : ''}
      <button class="lt-btn lt-pri" data-lt-pracetak style="margin-top:6px">🖨 ${pr ? 'Cetak semula' : 'Cetak'} Laporan Pra-Tutup</button></div></div>` : '';
    let h1;
    if(k1 && !st.k1ubah) h1 = `<div class="lt-langkah ok"><span class="lt-no">✓</span><div><b>Kiraan 1 — juruwang: RM ${RMx(k1.jumlah)}</b><small>${esc(k1.oleh || '')} · ${new Date(k1.masa).toLocaleString('en-GB')}</small>
      ${ctx.mod === 'kaunter' && !k2 ? '<button class="lt-btn" data-lt-k1ulang style="margin-top:6px">↺ Kira semula</button>' : ''}</div></div>`;
    else if(ctx.mod === 'kaunter') h1 = `<div class="lt-langkah belum"><span class="lt-no">B</span><div style="flex:1"><b>Kiraan 1 — juruwang (kiraan buta)</b><small>Kira semua wang tunai yang ada dalam laci sekarang (termasuk float), kemudian isi <b>jumlah keseluruhan</b>. Tidak perlu isi bilangan keping.</small>
      <label style="margin-top:6px">Jumlah tunai dalam laci (RM)</label><input data-lt-k1jum type="number" inputmode="decimal" step="0.01" min="0" placeholder="cth: 715.50" style="font-size:20px;font-weight:700" value="${esc(st.draf.k1jum ?? (k1 ? k1.jumlah : ''))}">
      <button class="lt-btn lt-pri" data-lt-k1simpan style="width:100%;margin-top:6px">💾 Simpan Kiraan 1</button></div></div>`;
    else h1 = `<div class="lt-langkah belum"><span class="lt-no">B</span><div><b>Menunggu Kiraan 1 oleh juruwang di kaunter</b><small>Kiraan penyelia dibuat selepas juruwang menyimpan kiraannya.</small></div></div>`;
    let h2 = '';
    if(k1 && !st.k1ubah){
      const bolehK2 = ctx.mod === 'foto' || st.k2oleh;
      if(k2 && !st.k2oleh) h2 = `<div class="lt-langkah ok"><span class="lt-no">✓</span><div><b>Kiraan 2 — penyelia: RM ${RMx(k2.jumlah)}</b><small>${esc(k2.oleh || '')} · ${new Date(k2.masa).toLocaleString('en-GB')}${Math.abs(k2.jumlah - k1.jumlah) >= 0.01 ? ` · beza dengan Kiraan 1: ${k2.jumlah - k1.jumlah >= 0 ? '+' : '−'}RM ${RMx(Math.abs(k2.jumlah - k1.jumlah))}` : ' · sama dengan Kiraan 1'}</small>
        ${k2.sebab ? `<small>Sebab: ${esc(k2.sebab)}</small>` : ''}<button class="lt-btn" data-lt-k2mula style="margin-top:6px">↺ Kira semula (penyelia)</button></div></div>`;
      else if(bolehK2) h2 = `<div class="lt-langkah belum"><span class="lt-no">C</span><div style="flex:1"><b>Kiraan 2 — penyelia${st.k2oleh ? ': ' + esc(st.k2oleh) : ''}</b><small>Kiraan 1 juruwang: RM ${RMx(k1.jumlah)}${L && !sorokBOP ? ` · BOP (patut ada): RM ${RMx(L.bop)}` : ''}. Kira semula secara berasingan.</small>
        <label style="margin-top:6px">Jumlah tunai dalam laci — kiraan penyelia (RM)</label><input data-lt-k2jum type="number" inputmode="decimal" step="0.01" min="0" placeholder="cth: 715.50" style="font-size:20px;font-weight:700" value="${esc(st.draf.k2jum ?? (k2 ? k2.jumlah : ''))}"><label style="margin-top:6px">Sebab jika berbeza dengan Kiraan 1</label><input data-lt-k2sebab placeholder="cth: tersilap kira RM10" value="${esc(st.draf.sebab ?? k2?.sebab ?? '')}">
        <button class="lt-btn lt-pri" data-lt-k2simpan style="width:100%;margin-top:6px">💾 Simpan Kiraan 2</button></div></div>`;
      else h2 = `<div class="lt-langkah belum"><span class="lt-no">C</span><div><b>Kiraan 2 — penyelia / pengurus / pekerja kuasa 🔐</b><small>Kira semula di sini dengan PIN, atau dalam Apps Pekerja → tab Tutup.</small>
        <button class="lt-btn lt-pri" data-lt-k2mula style="margin-top:6px">🔐 Kiraan penyelia (PIN)</button></div></div>`;
    }
    return `<div class="lt-card lt-semak"><h3>🧮 Kiraan tunai (2 orang)</h3>${praH}${h1}${h2}</div>`;
  }
  function semakan(L, r){
    const q = st.queue, beza = L.beza;
    return [
      {t: q == null ? 'Semak Queue' : q ? `${q} kenderaan belum dibayar / dibatalkan` : 'Semua kenderaan dalam Queue sudah selesai', k: q ? 'Selesaikan bayaran atau batalkan order di tab Queue / Bayaran.' : '', ok: q === 0, wajib: true},
      {t: 'Rekod petty cash, consumables & bayaran staf hari ini', k: 'Tanda bayaran staf / advance yang diambil dari laci (jika ada).', ok: true, wajib: false},
      {t: !r.praCetak ? 'Cetak Laporan Pra-Tutup' : praTerkini(L, r) ? `Laporan Pra-Tutup dicetak (No. ${r.praCetak.no})` : 'Cetak semula Laporan Pra-Tutup (ada transaksi baru)', k: 'Rekod jualan & wang keluar terkini — untuk ditandatangani & dikepilkan bersama wang.', ok: praTerkini(L, r), wajib: true},
      {t: r.kiraan1 ? `Kiraan 1 juruwang: RM ${RMx(r.kiraan1.jumlah)}` : 'Kiraan 1 — juruwang kira wang dalam laci', k: r.kiraan1 ? '' : 'Isi jumlah tunai yang ada dalam laci.', ok: !!r.kiraan1, wajib: true},
      {t: r.kiraan2 ? `Kiraan 2 penyelia: RM ${RMx(r.kiraan2.jumlah)}` : 'Kiraan 2 — penyelia / pengurus / pekerja kuasa 🔐 kira semula', k: r.kiraan2 ? '' : 'Dengan PIN di kaunter atau dalam Apps Pekerja.', ok: !!r.kiraan2, wajib: true},
      {t: st.foto ? 'Gambar wang + laporan bertandatangan sudah diambil' : 'Ambil gambar wang bersama Laporan Pra-Tutup bertandatangan', k: '', ok: !!st.foto, wajib: true},
      ...(sorokBOP ? [] : [{t: beza == null ? 'Beza tunai' : Math.abs(beza) < 1 ? 'Tunai sepadan dengan BOP' : `Beza tunai ${beza >= 0 ? '+' : '−'}RM ${RMx(Math.abs(beza))} — disemak di Pentadbiran`, k: '', ok: beza != null && Math.abs(beza) < 1, wajib: false}]),
      {t: 'Tekan "TUTUP KAUNTER & HANTAR"', k: 'Laporan dikunci & dihantar ke Akaun untuk semakan.', ok: false, wajib: false}
    ];
  }
  function ringkasHtml(L, r){
    const buta = sorokBOP;
    if(buta) L = {...L, bop: null, dikira: null, beza: null, bersih: null};
    return `<div class="lt-card"><h3>💰 Ringkasan</h3>${buta ? '<div class="lt-notice">🔒 BOP (tunai patut ada) & beza tunai disemak di Pentadbiran — tidak menyekat Tutup Kaunter.</div>' : ''}<div class="lt-grid">
      <div><div class="lt-ln lt-big"><span>TOTAL SALES</span><b>RM ${RMx(L.jumlah)}</b></div><div class="lt-ln"><span>Cash</span><b>${RMx(L.tunai)}</b></div><div class="lt-ln"><span>QR / E-Wallet</span><b>${RMx(L.qr)}</b></div><div class="lt-ln"><span>Transfer</span><b>${RMx(L.tf)}</b></div><div class="lt-ln"><span>Card</span><b>${RMx(L.kad)}</b></div><div class="lt-ln"><span>FOC / LC (${L.foc.length})</span><b>${RMx(L.jumFoc)}</b></div></div>
      <div><div class="lt-ln"><span>Float / modal</span><b>${RMx(L.float)}</b></div><div class="lt-ln"><span>+ Jualan tunai</span><b>${RMx(L.tunai)}</b></div><div class="lt-ln"><span>− Cash paid out</span><b>${RMx(L.keluar)}</b></div>
      <div class="lt-ln lt-big"><span>BOP (patut ada)</span><b>${L.bop == null ? '🔒' : 'RM ' + RMx(L.bop)}</b></div><div class="lt-ln"><span>Tunai dikira</span><b>${L.dikira == null ? '—' : RMx(L.dikira)}</b></div>
      <div class="lt-ln"><span>Surplus / Shortage</span><b class="${L.beza == null ? '' : L.beza >= 0 ? 'lt-pos' : 'lt-neg'}">${L.beza == null ? '—' : (L.beza >= 0 ? '+' : '−') + RMx(Math.abs(L.beza))}</b></div>
      <div class="lt-ln lt-big"><span>NET CASH BALANCE</span><b>${L.bersih == null ? '—' : 'RM ' + RMx(L.bersih)}</b></div></div></div>
      ${r.ditutupOleh ? `<div class="lt-muted" style="margin-top:6px">Ditutup oleh ${esc(r.ditutupOleh)}${r.disemakOleh ? ` · Disemak ${esc(r.disemakOleh)}` : ''}</div>` : ''}
      ${ctx.bolehSemak && r.status === 'dihantar' ? `<label>Catatan / komen semakan</label><textarea data-lt-csemak rows="3" placeholder="Pilihan semasa sahkan · wajib jika dipulangkan (nyatakan sebab)"></textarea><div class="lt-row"><button class="lt-btn lt-pri" data-lt-sahkan style="flex:1">✅ Sahkan</button><button class="lt-btn" data-lt-pulang style="flex:1">↩ Pulangkan</button></div>` : ''}</div>`;
  }
  const butangKongsi = L => L ? `<div class="lt-row" style="margin:10px 0 20px"><button class="lt-btn" data-lt-cetak style="flex:1">🖨 Cetak / PDF</button><button class="lt-btn lt-wa" data-lt-wa style="flex:1">📤 WhatsApp</button></div>` : '';

  let resitBaru = '';
  function pasang(){
    const q = s => document.querySelector(s), qa = s => document.querySelectorAll(s);
    jagaMedan(st, MEDAN_TUTUP);
    const t = q('[data-lt-tarikh]'); if(t) t.onchange = e => { if(e.target.value) mula(e.target.value); };
    qa('[data-lt-bayar]').forEach(x => x.onchange = async () => { try{ await simpanRekod({bayar: {...(st.rekod?.bayar || {}), [x.dataset.ltBayar]: x.checked}, status: st.rekod?.status || 'draf'}); }catch(e){ ctx.toast('⚠ ' + (e.code || e.message)); } });
    const cat = q('[data-lt-catatan]'); if(cat && !cat.disabled) cat.onchange = () => simpanRekod({catatan: cat.value, status: st.rekod?.status || 'draf'}).then(() => { if(st.tfokus !== '[data-lt-catatan]') buangDraf(st, '[data-lt-catatan]'); }).catch(e => ctx.toast('⚠ ' + (e.code || e.message)));
    qa('[data-lt-bresit]').forEach(res => res.onchange = async e => { const f = e.target.files[0]; if(f){ resitBaru = await ctx.capGambar(f, null, 900, 0.6); ctx.toast('🧾 Resit dilampirkan'); } });
    const bt = q('[data-lt-btambah]'); if(bt) bt.onclick = async () => {
      const perkara = q('[data-lt-bperkara]').value.trim(), amaun = parseFloat(q('[data-lt-bamaun]').value);
      if(!perkara || !(amaun > 0)) return ctx.toast('Isi perkara & amaun');
      try{ await simpanRekod({belanjaLaci: [...(st.rekod?.belanjaLaci || []), {perkara, amaun: r2(amaun), resit: resitBaru, oleh: ctx.pengguna(), masa: Date.now()}], status: st.rekod?.status || 'draf'}); resitBaru = ''; buangDraf(st, '[data-lt-bperkara]', '[data-lt-bamaun]'); }catch(e){ ctx.toast('⚠ ' + (e.code || e.message)); }
    };
    qa('[data-lt-mresit]').forEach(res => res.onchange = async e => { const f = e.target.files[0]; if(f){ resitMinyak = await ctx.capGambar(f, null, 900, 0.6); ctx.toast('🧾 Resit minyak dilampirkan'); } });
    const mt = q('[data-lt-mtambah]'); if(mt) mt.onclick = async () => {
      const amaun = parseFloat(q('[data-lt-mamaun]').value), kenderaan = q('[data-lt-mkend]').value, pengambil = q('[data-lt-mambil]').value;
      if(!(amaun > 0)) return ctx.toast('Isi amaun minyak');
      if(!resitMinyak) return ctx.toast('Ambil gambar resit minyak dahulu (wajib)');
      const lulus = ctx.mintaPinTutup ? await ctx.mintaPinTutup(`Minyak ${kenderaan} (${pengambil}) RM ${RMx(amaun)} dari laci`, '⛽ KELULUSAN MINYAK') : ctx.pengguna();
      if(!lulus) return;
      try{ await simpanRekod({minyakLaci: [...(st.rekod?.minyakLaci || []), {kenderaan, pengambil, amaun: r2(amaun), resit: resitMinyak, lulus, oleh: ctx.pengguna(), masa: Date.now()}], status: st.rekod?.status || 'draf'}); resitMinyak = ''; buangDraf(st, '[data-lt-mamaun]'); ctx.toast('⛽ Minyak direkod'); }catch(e){ ctx.toast('⚠ ' + (e.code || e.message)); }
    };
    qa('[data-lt-mbuang]').forEach(b => b.onclick = async () => { if(!confirm('Buang rekod minyak ini?')) return; const l = [...(st.rekod?.minyakLaci || [])]; l.splice(+b.dataset.ltMbuang, 1); await simpanRekod({minyakLaci: l}).catch(e => ctx.toast('⚠ ' + e.message)); });
    const pt = q('[data-lt-ptambah]'); if(pt) pt.onclick = async () => {
      const amaun = parseFloat(q('[data-lt-pamaun]').value), pengambil = q('[data-lt-pambil]').value, tujuan = (q('[data-lt-ptujuan]').value || '').trim();
      if(!(amaun > 0)) return ctx.toast('Isi amaun');
      const lulus = ctx.mintaPinTutup ? await ctx.mintaPinTutup(`${pengambil} ambil RM ${RMx(amaun)} dari laci`, "💼 DUIT DIAMBIL DATO' / DATIN") : ctx.pengguna();
      if(!lulus) return;
      try{ await simpanRekod({pengarahLaci: [...(st.rekod?.pengarahLaci || []), {pengambil, tujuan, amaun: r2(amaun), lulus, oleh: ctx.pengguna(), masa: Date.now()}], status: st.rekod?.status || 'draf'}); buangDraf(st, '[data-lt-pamaun]', '[data-lt-ptujuan]'); ctx.toast('💼 Direkod'); }catch(e){ ctx.toast('⚠ ' + (e.code || e.message)); }
    };
    qa('[data-lt-elaun]').forEach(b => b.onclick = async () => { const pengambil = b.dataset.ltElaun;
      const lulus = ctx.mintaPinTutup ? await ctx.mintaPinTutup(`Elaun harian ${pengambil} RM ${RMx(KADAR_ELAUN)} dari laci`, '💼 ELAUN HARIAN PENGURUSAN') : ctx.pengguna(); if(!lulus) return;
      try{ await simpanRekod({elaunLaci: [...(st.rekod?.elaunLaci || []).filter(x => x.pengambil !== pengambil), {pengambil, amaun: KADAR_ELAUN, lulus, oleh: ctx.pengguna(), masa: Date.now()}], status: st.rekod?.status || 'draf'}); ctx.toast('💼 Elaun direkod'); }catch(err){ ctx.toast('⚠ ' + (err.code || err.message)); } });
    qa('[data-lt-ebuang]').forEach(b => b.onclick = async () => { if(!confirm('Buang elaun ini?')) return; const l = [...(st.rekod?.elaunLaci || [])]; l.splice(+b.dataset.ltEbuang, 1); await simpanRekod({elaunLaci: l}).catch(err => ctx.toast('⚠ ' + err.message)); });
    qa('[data-lt-pbuang]').forEach(b => b.onclick = async () => { if(!confirm('Buang rekod ini?')) return; const l = [...(st.rekod?.pengarahLaci || [])]; l.splice(+b.dataset.ltPbuang, 1); await simpanRekod({pengarahLaci: l}).catch(e => ctx.toast('⚠ ' + e.message)); });
    qa('[data-lt-buang]').forEach(b => b.onclick = async () => { const l = [...(st.rekod?.belanjaLaci || [])]; l.splice(+b.dataset.ltBuang, 1); await simpanRekod({belanjaLaci: l}).catch(e => ctx.toast('⚠ ' + e.message)); });
    // ---- kiraan tunai 2 orang ----
    qa('[data-lt-pc]').forEach(x => { x.oninput = () => { const id = x.dataset.ltPc.split('|')[0]; st.draf[id] = bacaPC(id); const el = q(`[data-lt-pcjum="${id}"]`); if(el) el.textContent = RMx(jumPecahan(st.draf[id])); };
      x.onfocus = () => { st.fokus = x.dataset.ltPc; }; x.onblur = () => { setTimeout(() => { if(document.activeElement !== x && st.fokus === x.dataset.ltPc) st.fokus = null; }, 0); }; });
    const sb = q('[data-lt-k2sebab]'); if(sb) sb.oninput = () => { st.draf.sebab = sb.value; };
    if(st.fokus){ const f = q(`[data-lt-pc="${st.fokus}"]`); if(f && document.activeElement !== f){ f.focus({preventScroll: true}); try{ const n = f.value.length; f.setSelectionRange?.(n, n); }catch(_){} } }
    const bacaPC = id => { const o = {}; qa(`[data-lt-pc^="${id}|"]`).forEach(x => { const n = parseInt(x.value); if(n > 0) o[x.dataset.ltPc.split('|')[1]] = n; }); return o; };
    const pc = q('[data-lt-pracetak]'); if(pc) pc.onclick = async () => {
      const L = laporan(); if(!L) return; const r = st.rekod || {}, no = (r.praCetak?.no || 0) + 1, masa = Date.now(), oleh = ctx.pengguna();
      const pra = {no, masa, oleh, tanda: tandaL(L), jumlah: L.jumlah, kereta: L.kereta, keluar: L.keluar};
      try{ await simpanRekod({praCetak: pra, praSejarah: [...(r.praSejarah || []), pra], status: r.status || 'draf'}); }catch(e){ ctx.toast('⚠ ' + (e.code || e.message)); }
      cetak(htmlCetak(L, {...r, praCetak: pra}, '', {...pra, buta: sorokBOP || !r.kiraan1}), `Pra-Tutup-${st.c}-${st.tarikh}-${no}`);
    };
    const k1s = q('[data-lt-k1simpan]'); if(k1s) k1s.onclick = async () => {
      const jumlah = r2(parseFloat(q('[data-lt-k1jum]')?.value)); if(!(jumlah >= 0) || q('[data-lt-k1jum]')?.value === '') return ctx.toast('Isi jumlah tunai dalam laci');
      if(!confirm(`Simpan Kiraan 1: RM ${RMx(jumlah)}?`)) return;
      try{ await simpanRekod({kiraan1: {jumlah, kaedah: 'jumlah', oleh: ctx.pengguna(), masa: Date.now()}, status: st.rekod?.status || 'draf'}); st.k1ubah = false; delete st.draf.k1; delete st.draf.k1jum; buangDraf(st, '[data-lt-k1jum]'); ctx.toast('✅ Kiraan 1 disimpan'); }catch(e){ ctx.toast('⚠ ' + (e.code || e.message)); }
    };
    const k1u = q('[data-lt-k1ulang]'); if(k1u) k1u.onclick = () => { st.k1ubah = true; ctx.refresh(); };
    const k2m = q('[data-lt-k2mula]'); if(k2m) k2m.onclick = async () => {
      if(ctx.mod === 'foto'){ st.k2oleh = ctx.pengguna(); return ctx.refresh(); }
      const n = ctx.mintaPinTutup ? await ctx.mintaPinTutup('Kiraan 2 tunai laci — ' + fT(st.tarikh)) : null;
      if(n){ st.k2oleh = n; ctx.refresh(); }
    };
    const k2s = q('[data-lt-k2simpan]'); if(k2s) k2s.onclick = async () => {
      const k2v = q('[data-lt-k2jum]')?.value ?? '', jumlah = r2(parseFloat(k2v)), k1 = st.rekod?.kiraan1, sebab = (q('[data-lt-k2sebab]')?.value || '').trim();
      if(k2v === '' || !(jumlah >= 0)) return ctx.toast('Isi jumlah tunai dalam laci');
      if(k1 && Math.abs(jumlah - k1.jumlah) >= 0.01 && !sebab) return ctx.toast(`Kiraan 2 berbeza RM ${RMx(Math.abs(jumlah - k1.jumlah))} dengan Kiraan 1 — kira semula atau tulis sebab`);
      if(!confirm(`Simpan Kiraan 2: RM ${RMx(jumlah)}?`)) return;
      try{ await simpanRekod({kiraan2: {jumlah, kaedah: 'jumlah', oleh: st.k2oleh || ctx.pengguna(), masa: Date.now(), ...(sebab ? {sebab} : {})}, tunaiDikira: jumlah, status: st.rekod?.status || 'draf'}); st.k2oleh = null; delete st.draf.k2; delete st.draf.k2jum; delete st.draf.sebab; buangDraf(st, '[data-lt-k2jum]'); ctx.toast('✅ Kiraan 2 disimpan'); }catch(e){ ctx.toast('⚠ ' + (e.code || e.message)); }
    };
    const bf = q('[data-lt-turunfoto]'); if(bf) bf.onclick = () => simpanFail(st.foto, `Tunai-${st.c}-${st.tarikh}`);
    qa('[data-lp-naik="tutup"]').forEach(x => x.onchange = async () => {
      const fl = [...x.files]; x.value = ''; if(!fl.length) return;
      for(const f of fl){ try{ const d = await bacaLampiran(f); await fs.setDoc(fs.doc(col(st.c, 'tutup_lampiran')), {...d, tarikh: st.tarikh, cawangan: st.c, oleh: ctx.pengguna(), masa: Date.now(), ...T()}); ctx.toast('📎 ' + d.nama + ' dimuat naik'); }catch(err){ ctx.toast('⚠ ' + (err.code || err.message)); } }
    });
    const lpRoot = document.querySelector('.lp-senarai')?.parentElement; if(lpRoot) pasangSenaraiLampiran(lpRoot, st.lampiran, {tajuk: 'Lampiran tutup kaunter', onPadam: x => fs.deleteDoc ? fs.deleteDoc(fs.doc(col(st.c, 'tutup_lampiran'), x.id)).catch(e => ctx.toast('⚠ ' + (e.code || e.message))) : ctx.toast('⚠ Tidak boleh padam di sini')});
    qa('[data-lt-ambil]').forEach(amb => amb.onchange = async e => {
      const f = e.target.files[0]; if(!f) return;
      try{
        const g = await ctx.capGambar(f, [`TUTUP KAUNTER ${NAMA_CAW[st.c] || st.c}`, `${namaHari(st.tarikh)} ${fT(st.tarikh)} ${new Date().toLocaleTimeString('en-GB')}`, `Kiraan: RM ${RMx(st.rekod?.kiraan2?.jumlah ?? st.rekod?.tunaiDikira ?? 0)} · Oleh: ${ctx.pengguna()}`], 1100, 0.66);
        await fs.setDoc(fs.doc(col(st.c, 'tutup_foto'), st.tarikh), {data: g, tarikh: st.tarikh, masa: Date.now(), ...T()});
        const v = parseFloat(q('[data-lt-dikira]')?.value);
        await simpanRekod({fotoOleh: ctx.pengguna(), fotoMasa: Date.now(), status: st.rekod?.status || 'draf'});
        ctx.toast('✅ Gambar tunai disimpan');
      }catch(err){ console.error(err); ctx.toast('⚠ Gagal simpan gambar: ' + (err.code || err.message)); }
    });
    const sd = q('[data-lt-simpandikira]'); if(sd) sd.onclick = async () => { const v = parseFloat(q('[data-lt-dikira]').value); if(!isFinite(v) || v < 0) return ctx.toast('Isi jumlah tunai');
      try{ await simpanRekod({tunaiDikira: r2(v), fotoOleh: st.rekod?.fotoOleh || ctx.pengguna(), status: st.rekod?.status || 'draf'}); ctx.toast('✅ Jumlah tunai disimpan'); }catch(e){ ctx.toast('⚠ ' + (e.code || e.message)); } };
    const hn = q('[data-lt-hantar]'); if(hn) hn.onclick = hantar;
    const sh = q('[data-lt-sahkan]'); if(sh) sh.onclick = () => semak(true);
    const btl = q('[data-lt-betul]'); if(btl) btl.onclick = () => { st.betul = {}; ctx.refresh(); };
    qa('[data-lt-btlkaedah]').forEach(x => x.onchange = () => { const bil = Number(x.dataset.ltBtlkaedah), b = laporan()?.baris.find(y => y.bil === bil);
      if(b && kaedahBaris(b) === x.value) delete st.betul[bil]; else st.betul[bil] = x.value; ctx.refresh(); });
    const btb = q('[data-lt-btlbatal]'); if(btb) btb.onclick = () => { st.betul = null; buangDraf(st, '[data-lt-btlsebab]'); ctx.refresh(); };
    const bts = q('[data-lt-btlsimpan]'); if(bts) bts.onclick = simpanBetul;
    const pl = q('[data-lt-pulang]'); if(pl) pl.onclick = () => semak(false);
    const ct = q('[data-lt-cetak]'); if(ct) ct.onclick = () => { const L = laporan(); if(L) cetak(htmlCetak(L, st.rekod || {}, st.foto), `Daily-Sales-${st.c}-${st.tarikh}`); };
    const wa = q('[data-lt-wa]'); if(wa) wa.onclick = () => { const L = laporan(); if(L) kongsiWhatsApp(teksWhatsApp(L, st.rekod || {})); };
    const bs = q('[data-lt-besar]'); if(bs) bs.onclick = () => bukaPaparan(st.foto, {tajuk: `Wang tunai ${st.tarikh || ''}`, nama: `Tunai-${st.tarikh || ''}`});
  }
  async function hantar(){
    const L = laporan(); if(!L) return;
    const rr = st.rekod || {};
    if(!praTerkini(L, rr)) return ctx.toast('Cetak Laporan Pra-Tutup terkini dahulu');
    if(!rr.kiraan1 || !rr.kiraan2) return ctx.toast('Perlu Kiraan 1 (juruwang) & Kiraan 2 (penyelia) dahulu');
    if(!st.foto || L.dikira == null) return ctx.toast('Perlu gambar wang + laporan dahulu');
    const cat = (document.querySelector('[data-lt-catatan]')?.value || st.rekod?.catatan || '').trim();
    if(st.queue) return ctx.toast(`${st.queue} kenderaan belum dibayar — selesaikan di Queue / Bayaran dahulu`);
    if(!confirm(`Tutup kaunter ${fT(st.tarikh)}?\n\nTotal sales: RM ${RMx(L.jumlah)}\n${sorokBOP ? `Tunai dalam laci: RM ${RMx(L.dikira)}\n(BOP & beza disemak di Pentadbiran)` : `BOP: RM ${RMx(L.bop)}\nTunai dikira: RM ${RMx(L.dikira)}\n${L.beza >= 0 ? 'Surplus' : 'Shortage'}: RM ${RMx(Math.abs(L.beza))}`}\n\nSelepas dihantar, laporan dikunci untuk semakan.`)) return;
    try{
      const lewat = hariOperasi() !== st.tarikh;
      await simpanRekod({status: 'dihantar', laporan: L, ditutupOleh: ctx.pengguna(), masaTutup: Date.now(), catatanSemak: '', catatan: cat, ...(lewat ? {lewat: true} : {})});
      // Consumables / supplier → Belanja di Apps Akaun
      const ref = fs.doc(fs.collection(store, 'akaun', st.c, 'entri'), 'tk-' + st.tarikh);
      if(L.jumBelanja > 0) await fs.setDoc(ref, {jenis: 'belanja', tarikh: st.tarikh, bulan: st.tarikh.slice(0,7), cawangan: st.c, kategori: 'Barang Guna Habis (Laci)',
        perkara: `Tutup kaunter ${fT(st.tarikh)}: ` + L.belanjaLaci.map(x => `${x.perkara} RM${RMx(x.amaun)}`).join(', '), amaun: L.jumBelanja, bayar: 'Tunai', guna_petty: false, hutang: false,
        sumber: 'lionsafari', auto: true, oleh: ctx.pengguna(), dikemaskini: fs.serverTimestamp(), ...T()}).catch(e => console.warn('belanja akaun', e));
      // ⛽ Minyak kenderaan syarikat → pindahan tunai ke Pejabat / HQ (Apps Akaun: kos Pejabat, bukan kos kedai)
      const refM = fs.doc(fs.collection(store, 'akaun', st.c, 'entri'), 'tk-minyak-' + st.tarikh);
      if(L.jumMinyak > 0) await fs.setDoc(refM, {jenis: 'pindahan', keUnit: 'pejabat', tarikh: st.tarikh, bulan: st.tarikh.slice(0,7), cawangan: st.c, kategori: 'Pengangkutan & Minyak',
        perkara: `Minyak kenderaan syarikat (tunai laci ${fT(st.tarikh)}): ` + L.minyakLaci.map(x => `${x.kenderaan} / ${x.pengambil} RM${RMx(x.amaun)}`).join(', '), amaun: L.jumMinyak, bayar: 'Tunai',
        butiran: L.minyakLaci.map(x => ({kenderaan: x.kenderaan, pengambil: x.pengambil, amaun: x.amaun, lulus: x.lulus || ''})), guna_petty: false, hutang: false,
        sumber: 'lionsafari', auto: true, oleh: ctx.pengguna(), dikemaskini: fs.serverTimestamp(), ...T()}).catch(e => console.warn('minyak akaun', e));
      else await fs.deleteDoc(refM).catch(() => {});
      // 💼 Elaun harian pengurusan → Akaun: Belanja "Elaun Pengurusan" (Lejar 6015), dibayar tunai laci
      const refE = fs.doc(fs.collection(store, 'akaun', st.c, 'entri'), 'tk-elaun-' + st.tarikh);
      if(L.jumElaun > 0) await fs.setDoc(refE, {jenis: 'belanja', tarikh: st.tarikh, bulan: st.tarikh.slice(0,7), cawangan: st.c, kategori: 'Elaun Pengurusan',
        perkara: `Elaun harian pengurusan ${fT(st.tarikh)}: ` + L.elaunLaci.map(x => `${x.pengambil} RM${RMx(x.amaun)}`).join(', '), amaun: L.jumElaun, bayar: 'Tunai',
        butiran: L.elaunLaci.map(x => ({pengambil: x.pengambil, amaun: x.amaun, lulus: x.lulus || ''})), guna_petty: false, hutang: false,
        sumber: 'lionsafari', auto: true, oleh: ctx.pengguna(), dikemaskini: fs.serverTimestamp(), ...T()}).catch(err => console.warn('elaun akaun', err));
      else await fs.deleteDoc(refE).catch(() => {});
      // 💼 Duit diambil Dato' / Datin → Akaun: pengeluaran pengarah (lejar: Dr 2060 akaun semasa pengarah / Cr 1010 tunai), bukan untung rugi
      const refP = fs.doc(fs.collection(store, 'akaun', st.c, 'entri'), 'tk-pengarah-' + st.tarikh);
      if(L.jumPengarah > 0) await fs.setDoc(refP, {jenis: 'pengarah', tarikh: st.tarikh, bulan: st.tarikh.slice(0,7), cawangan: st.c, kategori: 'Pengeluaran Pengarah',
        perkara: `Tunai laci ${fT(st.tarikh)} diambil: ` + L.pengarahLaci.map(x => `${x.pengambil}${x.tujuan ? ' (' + x.tujuan + ')' : ''} RM${RMx(x.amaun)}`).join(', '), amaun: L.jumPengarah, bayar: 'Tunai',
        butiran: L.pengarahLaci.map(x => ({pengambil: x.pengambil, tujuan: x.tujuan || '', amaun: x.amaun, lulus: x.lulus || ''})), guna_petty: false, hutang: false,
        sumber: 'lionsafari', auto: true, oleh: ctx.pengguna(), dikemaskini: fs.serverTimestamp(), ...T()}).catch(e => console.warn('pengarah akaun', e));
      else await fs.deleteDoc(refP).catch(() => {});
      // 👷 Bayaran staf (komisen / part-time) & advance dari laci → lejar: Dr 1060 Pendahuluan gaji / Cr 1010 Tunai
      //    (ditolak semula dalam penyata gaji sebagai "Telah dibayar" / "Advance" → Cr 1060 bila penyata diluluskan)
      const refS = fs.doc(fs.collection(store, 'akaun', st.c, 'entri'), 'tk-staf-' + st.tarikh), jumStaf = r2((L.jumKomisen || 0) + (L.jumPT || 0) + (L.jumAdvance || 0));
      if(jumStaf > 0) await fs.setDoc(refS, {jenis: 'jurnal', tarikh: st.tarikh, bulan: st.tarikh.slice(0,7), cawangan: st.c, amaun: jumStaf,
        perkara: `Bayaran staf dari laci ${fT(st.tarikh)}: ` + [...L.bayaran.filter(b => b.dibayar), ...L.advance.filter(a => a.dibayar).map(a => ({...a, jenis: 'Advance'}))].map(b => `${b.nama} (${b.jenis}) RM${RMx(b.amaun)}`).join(', '),
        baris: [{kod: '1060', dr: jumStaf}, {kod: '1010', cr: jumStaf}], sumber: 'lionsafari', auto: true, oleh: ctx.pengguna(), dikemaskini: fs.serverTimestamp(), ...T()}).catch(e => console.warn('bayaran staf akaun', e));
      else await fs.deleteDoc(refS).catch(() => {});
      if(!(await fs.getDoc(fs.doc(K('kunci_hari'), st.tarikh)).then(s => s.exists() && !s.data().buka).catch(() => false)))
        await rekodJamHari().catch(e => { console.warn('jam harian', e); ctx.toast('⚠ Jam pekerja tidak dapat direkod: ' + (e.code || e.message)); });   // 👷 → Pentadbiran: Rekod Gaji Harian
      // Advance dibayar dari laci
      for(const a of L.advance.filter(x => x.dibayar)) await fs.updateDoc(fs.doc(K('permohonan'), a.id), {dibayar: {tarikh: st.tarikh, cawangan: st.c, oleh: ctx.pengguna()}}).catch(e => console.warn('advance', e));
      const dk = await kunciHari().catch(e => { console.warn('kunci hari', e); return false; });
      ctx.toast('✅ Kaunter ditutup — laporan dihantar untuk semakan' + (dk ? ' · 🔒 rekod jam pekerja dikunci' : ''));
    }catch(e){ console.error(e); ctx.toast('⚠ Gagal: ' + (e.code || e.message)); }
  }
  async function semak(ok){
    const c = document.querySelector('[data-lt-csemak]')?.value || '';
    if(!ok && !c) return ctx.toast('Nyatakan sebab dipulangkan');
    try{ await simpanRekod({status: ok ? 'disahkan' : 'draf', disemakOleh: ctx.pengguna(), masaSemak: Date.now(), catatanSemak: c}); buangDraf(st, '[data-lt-csemak]'); ctx.toast(ok ? '✅ Laporan disahkan' : '↩ Laporan dipulangkan ke kaunter'); }
    catch(e){ ctx.toast('⚠ ' + (e.code || e.message)); }
  }
  return {mula, henti: stop, html, pasang, st, muatData};
}

// Senarai laporan (Akaun / Semak): lionsafari/{c}/tutup ikut bulan
export async function senaraiTutup(fs, store, c, bulan){
  const s = await fs.getDocs(fs.query(fs.collection(store, 'lionsafari', c, 'tutup'), fs.where('bulan', '==', bulan)));
  return s.docs.map(d => ({id: d.id, ...d.data()})).sort((a,b) => b.tarikh.localeCompare(a.tarikh));
}
// Jumlah bayaran staf yang sudah dibayar dari laci dalam sebulan (ditolak daripada gaji bulanan)
export function dibayarAwal(senarai){
  const m = {};
  for(const r of senarai) if(['dihantar','disahkan'].includes(r.status)) for(const b of (r.laporan?.bayaran || [])) if(b.dibayar){
    m[b.stafId] = m[b.stafId] || {komisen: 0, pt: 0, butiran: []};
    if(b.jenis === 'Komisen') m[b.stafId].komisen = r2(m[b.stafId].komisen + b.amaun); else m[b.stafId].pt = r2(m[b.stafId].pt + b.amaun);
    m[b.stafId].butiran.push(`${r.tarikh} ${r.cawangan === 'lion-king' ? 'LK' : 'ML'} ${b.jenis} RM${RMx(b.amaun)}`);
  }
  return m;
}

export const CSS_TUTUP = `
.lt-card{background:#fff;border-radius:14px;padding:14px;margin-bottom:12px;box-shadow:0 2px 8px rgba(15,23,42,.08)}
.lt-card h3{margin:0 0 8px;font-size:16px}.lt-card h4{margin:12px 0 6px;font-size:14px}
.lt-between{display:flex;justify-content:space-between;align-items:center;gap:8px}.lt-row{display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap}
.lt-muted{color:#64748b;font-size:13px}
.lt-semak{border:2px solid #d7b25a}.lt-langkah{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid #f1f5f9}.lt-langkah:last-child{border-bottom:0}
.lt-langkah b{display:block;font-size:14px}.lt-langkah small{display:block;color:#64748b;font-size:12px;margin-top:2px}
.lt-no{flex:none;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;background:#e2e8f0;color:#334155}
.lt-langkah.ok .lt-no{background:#16a34a;color:#fff}
.lt-pc{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:6px}.lt-pc label{display:flex;flex-direction:column;font-size:11px;font-weight:700;color:#334155;margin:0}
.lt-card textarea{font:inherit;font-size:15px}.lt-nota{white-space:pre-wrap;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px;margin-top:4px}.lt-pc input{margin:2px 0 0;padding:8px 4px;text-align:center;font-size:16px}@media(max-width:420px){.lt-pc{grid-template-columns:repeat(3,1fr)}}.lt-langkah.belum .lt-no{background:#f59e0b;color:#fff}.lt-langkah.ok b{color:#166534}.lt-notice{background:#fef3c7;color:#92400e;border-radius:10px;padding:8px 10px;margin-top:8px;font-size:13px}
.lt-tag{padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;background:#e2e8f0}.lt-dihantar{background:#fef3c7;color:#92400e}.lt-disahkan{background:#dcfce7;color:#166534}
.lt-scroll{overflow-x:auto}.lt-t{border-collapse:collapse;width:100%;font-size:12px;min-width:820px}.lt-t th,.lt-t td{border-bottom:1px solid #e2e8f0;padding:5px 4px;text-align:left;vertical-align:top}
.lt-t th{background:#fff7d6;font-size:11px}.lt-t td.r{text-align:right;white-space:nowrap}.lt-tot td{font-weight:800;background:#fffbea}
.lt-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:640px){.lt-grid{grid-template-columns:1fr}}
.lt-ln{display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px dotted #cbd5e1;font-size:14px}.lt-big{font-size:16px;font-weight:800}
.lt-pos{color:#166534}.lt-neg{color:#b91c1c}.lt-chk{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:7px 0;border-bottom:1px solid #f1f5f9;font-size:14px}
.lt-chk span{flex:1}.lt-chk input{width:20px;height:20px;margin:0}.lt-foto{width:100%;max-height:340px;object-fit:contain;border-radius:10px;background:#0f172a;cursor:zoom-in}
.lt-btn{border:0;border-radius:10px;padding:11px 12px;font-weight:700;background:#e2e8f0;cursor:pointer;font-size:14px}.lt-pri{background:#14532d;color:#fff}.lt-wa{background:#16a34a;color:#fff}
.lt-x{padding:4px 9px;background:#fee2e2;color:#b91c1c}.lt-bigbtn{width:100%;padding:15px;font-size:16px;margin-top:10px}.lt-btn:disabled{opacity:.45}
`;

// =====================================================================
// DAILY REPORT DUTY (syif pagi & petang) — auto dari roster & punch card
// Data catatan: kakitangan/mama-lion/duty/{tarikh}_{c} = {picPagi, picPetang, notaPagi, notaPetang, direkodOleh, disahkanOleh}
// =====================================================================
const PAGI = ['9-6', '9-12', 'P', 'F', 'SPLIT'], PETANG = ['3-12', '9-12', 'M', 'F', 'SPLIT'];
export function kiraDuty({tarikh, c, roster = {}, kehadiran = [], staf = [], syif = []}){
  const pagi = [], petang = [], off = [];
  const sy = k => syif.find(s => s.kod === k);
  const hadirS = id => lengkapKeluar(kehadiran.filter(h => h.stafId === id)).filter(h => (h.cawangan || 'mama-lion') === c);
  const lewat = (h, mula) => { if(!h || !mula) return 0; const [H, M] = mula.split(':').map(Number); const d = new Date(tarikh + 'T00:00:00'); d.setHours(H, M, 0, 0); return Math.max(0, Math.round((masaMs(h) - d) / 60000)); };
  const dilihat = new Set();
  for(const s of staf.filter(x => x.aktif !== false)){
    const k = roster.syif?.[s.id] || '', tp = roster.tempat?.[s.id] || null, h = hadirS(s.id), masuk = h.find(x => x.jenis === 'masuk'), keluar = [...h].reverse().find(x => x.jenis === 'keluar');
    const rem = (mula) => { if(!masuk) return 'Tiada punch in'; const l = lewat(masuk, mula); return `In ${masaJ(masaMs(masuk))}${keluar ? ' · Out ' + masaJ(masaMs(keluar)) + (keluar.auto ? ' (auto)' : '') : ''}${l > 5 ? ` · LEWAT ${l} min` : ''}`; };
    if(['OFF','CUTI'].includes(k)){ if(!tp || tp.c === c || !tp.c) off.push({nama: s.nama, ket: k === 'CUTI' ? 'Cuti' : 'Off'}); dilihat.add(s.id); continue; }
    if(!k) continue;
    const diC = tp?.c === c, diC2 = tp?.c2 === c, tanpaTempat = !tp?.c && c === 'mama-lion';
    if((diC || tanpaTempat) && PAGI.includes(k)){ pagi.push({nama: s.nama, idStaf: s.idStaf || '', syif: k, ket: rem(sy(k)?.mula || '09:00')}); dilihat.add(s.id); }
    if(((diC || tanpaTempat) && PETANG.includes(k) && !(k === '9-12' && tp?.c2)) || (diC2 && k === '9-12')){ petang.push({nama: s.nama, idStaf: s.idStaf || '', syif: k, ket: k === '9-12' && diC2 ? 'Sambung dari ' + (tp.c === 'lion-king' ? 'LK' : 'ML') : rem('15:00')}); dilihat.add(s.id); }
  }
  // Punch tanpa jadual di cawangan ini
  for(const s of staf){ if(dilihat.has(s.id)) continue; const h = hadirS(s.id), m = h.find(x => x.jenis === 'masuk'); if(!m) continue;
    const jam = new Date(masaMs(m)).getHours(); (jam < 14 ? pagi : petang).push({nama: s.nama, idStaf: s.idStaf || '', syif: '', ket: `In ${masaJ(masaMs(m))} · luar jadual`}); }
  return {tarikh, hari: namaHari(tarikh), c, namaKedai: NAMA_CAW[c] || c, pagi, petang, off};
}
export function htmlDuty(D, n = {}){
  const kol = (tajuk, l, pic, nota) => { const b = [...l]; while(b.length < 10) b.push(null); const offL = D.off.slice(0, 4);
    return `<div class="k"><h2>DAILY REPORT DUTY: ${tajuk}</h2><div class="m"><span>DATE (DAY): <b>${fT(D.tarikh)} (${D.hari})</b></span><span>PERSON IN CHARGED NAME: <b>${esc(pic || '')}</b></span></div>
    <table><tr><th style="width:36px">No</th><th>STAFF FULL NAME</th><th style="width:44%">REMARKS</th></tr>${b.map((x,i) => `<tr><td class="c">${i+1}</td><td>${x ? esc(x.nama) + (x.syif ? ` <small>(${esc(x.syif)})</small>` : '') : ''}</td><td>${x ? esc(x.ket) : ''}</td></tr>`).join('')}</table>
    <p><b>OFF DUTY</b><br>${offL.length ? offL.map((x,i) => `${i+1}) ${esc(x.nama)}${x.ket === 'Cuti' ? ' (Cuti)' : ''}`).join(' &nbsp; ') : '1) _______________ 2) _______________'}</p>
    <p><b>NOTE / REMARKS:</b><br>${esc(nota || '') || '<br><br>'}</p>
    <div class="s"><div>RECORDED BY<br><b>${esc(n.direkodOleh || '')}</b></div><div>CHECKED BY<br><b>${esc(n.disahkanOleh || '')}</b></div></div>
    <div class="s"><div>APPROVED BY<br><b>DATIN NUR SAFARINI</b><br>DIRECTOR</div><div>APPROVED BY<br><b>DATO' MUHAMMAD ARIS</b><br>CHAIRMAN</div></div></div>`; };
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Daily Report Duty ${D.tarikh}</title><style>@page{size:A4 landscape;margin:8mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;font-size:11px;margin:0}
  h1{text-align:center;font-size:15px;margin:0 0 6px}.w{display:grid;grid-template-columns:1fr 1fr;gap:14px}.k{border:1px solid #222;padding:8px}h2{font-size:13px;text-align:center;margin:0 0 6px;background:#f4dc8c;padding:4px}
  .m{display:flex;justify-content:space-between;gap:8px;margin-bottom:6px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #222;padding:4px;height:22px}th{background:#fff7d6;font-size:10px}td.c{text-align:center}
  .s{display:grid;grid-template-columns:1fr 1fr;gap:14px;text-align:center;font-size:10px}.s div{margin-top:30px;border-top:1px solid #222;padding-top:3px}@media screen{body{padding:12px}}</style></head><body>
  <h1>${esc(D.namaKedai)}</h1><div class="w">${kol('MORNING SHIFT', D.pagi, n.picPagi, n.notaPagi)}${kol('EVENING SHIFT', D.petang, n.picPetang, n.notaPetang)}</div>
  <script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`;
}
export function teksDuty(D, n = {}){
  const b = [`*${D.namaKedai}*`, `*DAILY REPORT DUTY* — ${D.hari}, ${fT(D.tarikh)}`, ''];
  b.push(`🌅 *MORNING SHIFT* — PIC: ${n.picPagi || '-'}`); D.pagi.forEach((x,i) => b.push(`${i+1}) ${x.nama}${x.syif ? ' (' + x.syif + ')' : ''} — ${x.ket}`)); if(n.notaPagi) b.push(`📝 ${n.notaPagi}`);
  b.push('', `🌙 *EVENING SHIFT* — PIC: ${n.picPetang || '-'}`); D.petang.forEach((x,i) => b.push(`${i+1}) ${x.nama}${x.syif ? ' (' + x.syif + ')' : ''} — ${x.ket}`)); if(n.notaPetang) b.push(`📝 ${n.notaPetang}`);
  b.push('', `🛌 *OFF DUTY*: ${D.off.map(x => x.nama + (x.ket === 'Cuti' ? ' (Cuti)' : '')).join(', ') || '-'}`, '', `Recorded by: ${n.direkodOleh || '-'}`, `Checked by: ${n.disahkanOleh || '-'}`);
  return b.join('\n');
}
// ctx = {store, fs, pengguna(), tanda?(), toast, refresh, bolehSahkan}
export function modulDuty(ctx){
  const {store, fs} = ctx;
  const st = {tarikh: hariIniT(), c: 'mama-lion', D: null, n: {}, staf: [], unsub: []};
  const K = n => fs.collection(store, 'kakitangan', 'mama-lion', n);
  const T = () => ctx.tanda ? ctx.tanda() : {};
  const id = () => `${st.tarikh}_${st.c}`;
  async function mula(){
    st.tdraf = {}; st.tfokus = null;
    st.unsub.forEach(f => f()); st.unsub = [];
    try{
      const [staf, tp, rs, kh] = await Promise.all([
        fs.getDocs(fs.collection(store, 'lionsafari', 'mama-lion', 'staf')).then(s => s.docs.map(d => ({id: d.id, ...d.data()}))),
        fs.getDoc(fs.doc(K('tetapan'), 'umum')).then(s => s.exists() ? s.data() : {}),
        fs.getDoc(fs.doc(K('roster'), st.tarikh)).then(s => s.exists() ? s.data() : {}),
        fs.getDocs(fs.query(K('kehadiran'), fs.where('tarikh', '==', st.tarikh))).then(s => s.docs.map(d => ({id: d.id, ...d.data()})))]);
      st.staf = staf.filter(s => s.aktif !== false);
      st.D = kiraDuty({tarikh: st.tarikh, c: st.c, roster: rs, kehadiran: kh, staf: st.staf, syif: tp.syif || []});
    }catch(e){ console.error(e); ctx.toast('⚠ Gagal muat data duty: ' + (e.code || e.message)); }
    st.unsub.push(fs.onSnapshot(fs.doc(K('duty'), id()), s => { st.n = s.exists() ? s.data() : {}; ctx.refresh(); }, () => {}));
    ctx.refresh();
  }
  function html(){
    const D = st.D, n = st.n, e = esc, ed = !n.disahkanOleh;
    const pilihPic = (k, l) => `<select data-dt-pic="${k}" ${ed ? '' : 'disabled'}><option value="">— pilih PIC —</option>${st.staf.map(s => `<option ${n[k] === s.nama ? 'selected' : ''}>${e(s.nama)}</option>`).join('')}</select>`;
    const kol = (tajuk, l, pk, nk) => `<div class="lt-card"><h3>${tajuk}</h3><label>Person in charge</label>${pilihPic(pk)}
      ${l.map((x,i) => `<div class="lt-ln"><span>${i+1}) <b>${e(x.nama)}</b> ${x.syif ? `<small>(${e(x.syif)})</small>` : ''}</span><span class="lt-muted">${e(x.ket)}</span></div>`).join('') || '<p class="lt-muted">Tiada.</p>'}
      <label>Note / remarks</label><textarea data-dt-nota="${nk}" rows="2" ${ed ? '' : 'disabled'}>${e(n[nk] || '')}</textarea></div>`;
    return `<div class="lt-card"><div class="lt-between"><h3 style="margin:0">📋 Daily Report Duty</h3>${n.disahkanOleh ? '<span class="lt-tag lt-disahkan">Disahkan</span>' : ''}</div>
      <div class="lt-row"><input type="date" data-dt-tarikh value="${st.tarikh}" style="width:auto;margin:0"><button class="lt-btn ${st.c === 'mama-lion' ? 'lt-pri' : ''}" data-dt-c="mama-lion">ML</button><button class="lt-btn ${st.c === 'lion-king' ? 'lt-pri' : ''}" data-dt-c="lion-king">LK</button></div>
      <div class="lt-muted">Senarai staf diisi automatik daripada roster & punch card. PIC hanya pilih nama & tulis catatan.</div></div>
      ${D ? `<div class="lt-grid">${kol('🌅 Morning shift', D.pagi, 'picPagi', 'notaPagi')}${kol('🌙 Evening shift', D.petang, 'picPetang', 'notaPetang')}</div>
      <div class="lt-card"><b>🛌 Off duty:</b> ${D.off.map(x => e(x.nama) + (x.ket === 'Cuti' ? ' (Cuti)' : '')).join(', ') || '-'}
      <div class="lt-muted" style="margin-top:6px">${n.direkodOleh ? 'Direkod oleh ' + e(n.direkodOleh) : ''}${n.disahkanOleh ? ' · Disahkan ' + e(n.disahkanOleh) : ''}</div>
      ${ctx.bolehSahkan && !n.disahkanOleh && n.direkodOleh ? '<button class="lt-btn lt-pri" data-dt-sahkan style="width:100%;margin-top:8px">✅ Sahkan laporan duty</button>' : ''}</div>
      <div class="lt-row" style="margin:10px 0 20px"><button class="lt-btn" data-dt-cetak style="flex:1">🖨 Cetak / PDF</button><button class="lt-btn lt-wa" data-dt-wa style="flex:1">📤 WhatsApp</button></div>` : '<div class="lt-card lt-muted">Memuatkan…</div>'}`;
  }
  const simpan = d => fs.setDoc(fs.doc(K('duty'), id()), {tarikh: st.tarikh, cawangan: st.c, ...d, direkodOleh: ctx.pengguna(), dikemaskini: Date.now(), ...T()}, {merge: true}).catch(e => ctx.toast('⚠ ' + (e.code || e.message)));
  function pasang(){
    const q = s => document.querySelector(s), qa = s => document.querySelectorAll(s);
    const t = q('[data-dt-tarikh]'); if(t) t.onchange = e => { if(e.target.value){ st.tarikh = e.target.value; st.D = null; mula(); } };
    qa('[data-dt-c]').forEach(b => b.onclick = () => { st.c = b.dataset.dtC; st.D = null; mula(); });
    qa('[data-dt-pic]').forEach(s => s.onchange = () => simpan({[s.dataset.dtPic]: s.value}));
    jagaMedan(st, ['[data-dt-nota="notaPagi"]', '[data-dt-nota="notaPetang"]']);
    qa('[data-dt-nota]').forEach(s => s.onchange = () => simpan({[s.dataset.dtNota]: s.value}));
    const sh = q('[data-dt-sahkan]'); if(sh) sh.onclick = () => fs.setDoc(fs.doc(K('duty'), id()), {disahkanOleh: ctx.pengguna(), masaSah: Date.now(), ...T()}, {merge: true}).then(() => ctx.toast('✅ Disahkan')).catch(e => ctx.toast('⚠ ' + (e.code || e.message)));
    const ct = q('[data-dt-cetak]'); if(ct) ct.onclick = () => cetak(htmlDuty(st.D, st.n));
    const wa = q('[data-dt-wa]'); if(wa) wa.onclick = () => kongsiWhatsApp(teksDuty(st.D, st.n));
  }
  return {mula, html, pasang, st, henti: () => { st.unsub.forEach(f => f()); st.unsub = []; }};
}

// =====================================================================
// ATTENDANCE RECORD FOR PART TIME STAFF (bulanan) — dari punch card
// p = {nama, idStaf, info:{jawatan, ic, bank, telefon, alamat, kadarJam}}, hadir = rekod kehadiran bulan itu
// =====================================================================
export function hariPT(hadir, pinda = {}, ot = {}){   // pinda = {"tarikh__stafId": {minit}} (pinda_jam)
  const ikut = {};
  for(const h of hadir) (ikut[h.tarikh] = ikut[h.tarikh] || []).push(h);
  return Object.entries(ikut).sort(([a],[b]) => a.localeCompare(b)).map(([t, l]) => {
    const x = lengkapKeluar(l), pd = pinda[idPinda(t, l[0].stafId)]; let buka = null, m = 0, pertama = null, akhir = null; const caw = new Set();
    for(const r of x){ caw.add(r.cawangan === 'lion-king' ? 'LK' : 'ML'); if(r.jenis === 'masuk'){ if(!buka) buka = r; if(!pertama) pertama = r; } else if(r.jenis === 'keluar' && buka){ m += (masaMs(r) - masaMs(buka)) / 60000; akhir = r; buka = null; } }
    if(pd) m = Number(pd.minit) || 0;
    return {tarikh: t, masuk: pertama ? masaJ(masaMs(pertama)) : '', keluar: akhir ? masaJ(masaMs(akhir)) + (akhir.auto ? ' (auto)' : '') : '', jam: r2(Math.min(m, JAM_MAKS_MINIT) / 60), tempat: [...caw].join('/'), stesen: (x.find(r => r.stesenNama)?.stesenNama || '') + (pd ? ' · jam dipinda' : '') + (ot[t] ? ` · OT ${r2(ot[t] / 60)} jam (dibayar dalam slip)` : '')};
  });
}
export function htmlPT(p, hari, bulan){
  const i = p.info || {}, jum = r2(hari.reduce((t,h) => t + h.jam, 0)), kadar = Number(i.kadarJam) || 0;
  const baris = [...hari]; while(baris.length < 16) baris.push(null);
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Part Time ${esc(p.nama)} ${bulan}</title><style>@page{size:A4;margin:12mm}body{font-family:Arial,sans-serif;font-size:11.5px;margin:0}
  .t{text-align:right;font-size:10px}h1{font-size:14px;text-align:center;margin:10px 0}.f div{margin:3px 0}.f b{display:inline-block;width:130px}.h{display:flex;justify-content:space-between;margin:10px 0}
  table{border-collapse:collapse;width:100%}th,td{border:1px solid #222;padding:4px;height:20px}th{background:#f4dc8c;font-size:10.5px}td.c{text-align:center}.s{display:grid;grid-template-columns:1fr 1fr;gap:30px;text-align:center;margin-top:16px}
  .s div{margin-top:40px;border-top:1px solid #222;padding-top:3px}@media screen{body{padding:16px;max-width:820px;margin:auto}}</style></head><body>
  <div class="t">Form No: PTF · Effective Date: ${bulan}</div><h1>ATTENDANCE RECORD FOR PART TIME STAFF (ON HOURLY BASIS)</h1>
  <div class="h"><div class="f"><div><b>NAME:</b> ${esc(p.nama)} (${esc(p.idStaf || '')})</div><div><b>POSITION:</b> ${esc(i.jawatan || 'Part-time')}</div><div><b>IC NO:</b> ${esc(i.ic || '')}</div>
    <div><b>BANK ACCOUNT:</b> ${esc(i.bank || '')}</div><div><b>CONTACT NO:</b> ${esc(i.telefon || '')}</div><div><b>ADDRESS:</b> ${esc(i.alamat || '')}</div></div>
    <div style="text-align:right"><b>MAMALION CARWASH</b><br>LOT 3 SEKSYEN 20 (GRN 8329),<br>JALAN GAMBUT / TUN ISMAIL 10, 25000<br>KUANTAN, PAHANG DARUL MAKMUR.<br><br>BULAN: <b>${bulan}</b></div></div>
  <table><tr><th>DATE</th><th>TIME IN</th><th>TIME OUT</th><th>TOTAL HOURS</th><th>REMARKS / DUTIES</th><th>SIGN PT STAFF</th></tr>
  ${baris.map(h => h ? `<tr><td class="c">${fT(h.tarikh)}</td><td class="c">${h.masuk}</td><td class="c">${h.keluar}</td><td class="c">${h.jam.toFixed(2)}</td><td>${esc(h.tempat)}${h.stesen ? ' · ' + esc(h.stesen) : ''}</td><td></td></tr>` : '<tr><td></td><td></td><td></td><td></td><td></td><td></td></tr>').join('')}
  <tr><td colspan="3" style="text-align:right"><b>TOTAL</b></td><td class="c"><b>${jum.toFixed(2)}</b></td><td colspan="2">${kadar ? `× RM ${RMx(kadar)} = <b>RM ${RMx(jum * kadar)}</b>` : ''}</td></tr></table>
  <p style="font-size:10px">NOTE: FOR COACH/TRAINER, PLEASE ATTACH THE ATTENDANCE RECORD OF YOUR TRAINEE/PARTIME. Masa diambil daripada punch card Apps Pekerja (maks 8 jam sehari).</p>
  <div class="s"><div>PARTIME STAFF<br>( ${esc(p.nama)} )</div><div>APPROVED BY<br>(DATIN NUR SAFARINI BINTI JAAFAR)</div></div>
  <div class="s" style="grid-template-columns:1fr"><div style="width:50%;margin-left:25%">SIGNATURE WITNESS<br>( ACCOUNT / HUMAN RESOURCE )</div></div>
  <script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`;
}
export function teksPT(p, hari, bulan){
  const i = p.info || {}, jum = r2(hari.reduce((t,h) => t + h.jam, 0)), kadar = Number(i.kadarJam) || 0;
  return [`*PART TIME ATTENDANCE — ${bulan}*`, `${p.nama} (${p.idStaf || ''})`, '', ...hari.map(h => `${fT(h.tarikh)}  ${h.masuk}–${h.keluar}  ${h.jam.toFixed(2)} jam  ${h.tempat}`), '',
    `*Jumlah: ${jum.toFixed(2)} jam*${kadar ? ` × RM ${RMx(kadar)} = *RM ${RMx(jum * kadar)}*` : ''}`].join('\n');
}
