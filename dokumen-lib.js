// 📥 Dokumen diimport & import TEKUN (Pentadbiran → Tetapan → Import data). Logik sahaja, tiada Firebase / DOM.
// Ujian: node --test dokumen-lib.test.mjs
import { akaunBayar, sen } from './lejar-lib.js?v=2026.12.18-1';

export const KOL_TEKUN = ['tarikh', 'urusan', 'jumlah', 'pokok', 'caj', 'bayar', 'rujukan', 'catatan'];
export const AKAUN_TEKUN = '2040', AKAUN_CAJ = '6130';
export const HAD_FAIL = 5 * 1024 * 1024, SAIZ_POTONG = 1000000;   // rules entri_dok: data < 1,040,000 aksara

const teks = v => String(v ?? '').trim();
export const kunciLajur = v => teks(v).toLowerCase().replace(/\s+/g, '_');

// Nombor sel: 1,234.50 · RM 10 · (50.00) = negatif. Bukan nombor → null
export function nomborSel(v){
  if(typeof v === 'number') return Number.isFinite(v) ? v : null;
  let s = teks(v).replace(/^rm\s*/i, '').replace(/,/g, '').trim();
  const neg = /^\(.*\)$/.test(s) || /^-/.test(s);
  s = s.replace(/^[(-]\s*(rm\s*)?/i, '').replace(/\)$/, '').trim();
  return /^\d*\.?\d+$|^\d+\.$/.test(s) ? (neg ? -1 : 1) * parseFloat(s) : null;
}
// Buang baris & lajur kosong di hujung / antara (untuk paparan)
export function kemasBaris(baris){
  const b = baris.filter(r => r.some(x => teks(x)));
  const guna = []; b.forEach(r => r.forEach((x, i) => { if(teks(x)) guna[i] = true; }));
  const lajur = Array.from(guna, (x, i) => x ? i : -1).filter(i => i >= 0);
  return b.map(r => lajur.map(i => r[i] ?? ''));
}
// Baris tajuk Debit / Kredit dalam 40 baris pertama
export function cariDebitKredit(baris){
  for(let i = 0; i < Math.min(baris.length, 40); i++){
    const dr = [], cr = [];
    baris[i].forEach((x, k) => { const s = teks(x).toLowerCase();
      if(/^(debit|dt|dr)\b/.test(s)) dr.push(k); else if(/^(kredit|credit|kt|kr|cr)\b/.test(s)) cr.push(k); });
    if(dr.length && cr.length) return {baris: i, dr: dr[dr.length - 1], cr: cr[cr.length - 1]};   // beberapa pasang → pasangan terakhir (baki akhir)
  }
  return null;
}
const BARIS_JUMLAH = /\b(jumlah|jum|total|subtotal)\b/i;
// Jumlah debit & kredit (sen). Baris JUMLAH tidak dikira dua kali.
export function kiraDebitKredit(baris){
  const h = cariDebitKredit(baris); if(!h) return null;
  let dr = 0, cr = 0, bil = 0;
  baris.slice(h.baris + 1).forEach(r => {
    if(r.some((x, i) => i !== h.dr && i !== h.cr && BARIS_JUMLAH.test(teks(x)))) return;
    const a = nomborSel(r[h.dr]), b = nomborSel(r[h.cr]); if(a == null && b == null) return;
    dr += sen(a); cr += sen(b); bil++; });
  return bil ? {dr, cr, bil, beza: dr - cr, seimbang: dr === cr} : null;
}
// Helaian = {nama, baris:[[…]]} → 'tekun' | 'transaksi' | 'imbangan' | 'lejar' | 'dokumen'
export function jenisHelaian(h){
  const k = (h.baris[0] || []).map(kunciLajur);
  if(k.includes('tarikh') && k.includes('pokok') && k.includes('caj')) return 'tekun';
  if(k.includes('tarikh') && k.includes('jenis')) return 'transaksi';
  const atas = teks(h.nama) + ' ' + h.baris.slice(0, 12).flat().map(teks).join(' ');
  const dk = cariDebitKredit(h.baris);
  if(dk && /imbang(an)?[\s_]*duga|trial[\s_]*balance|\bTB\b/i.test(atas)) return 'imbangan';
  if(dk && (/lejar|ledger|jurnal|journal/i.test(atas) || h.baris[dk.baris].some(x => /^(tarikh|date)/i.test(teks(x))))) return 'lejar';
  return 'dokumen';
}
export const LABEL_JENIS = {tekun: 'TEKUN', transaksi: 'Transaksi (ikut templat)', imbangan: 'Imbangan Duga', lejar: 'Lejar', dokumen: 'Dokumen', 'tekun-pdf': 'Penyata TEKUN (PDF)', pdf: 'PDF'};
export function jenisFail(helaian){
  const l = helaian.filter(h => h.nama.toLowerCase() !== 'panduan').map(jenisHelaian);
  return ['tekun', 'transaksi', 'imbangan', 'lejar'].find(j => l.includes(j)) || 'dokumen';
}
// Baris → objek ikut tajuk lajur; `no` = nombor baris dalam helaian
export function barisObjek(baris){
  const k = (baris[0] || []).map(kunciLajur);
  return baris.slice(1).map((r, i) => ({no: i + 2, r: Object.fromEntries(k.map((x, j) => [x, r[j] ?? '']))})).filter(x => Object.values(x.r).some(teks));
}

// ---------- TEKUN ----------
// tarikhFn: penukar tarikh apps (→ 'YYYY-MM-DD' | null)
export function tukarTekun(r, tarikhFn){
  const tarikh = tarikhFn(r.tarikh); if(!tarikh) return {ralat: `tarikh tidak sah ("${teks(r.tarikh)}")`};
  const u = teks(r.urusan).toLowerCase();
  const urusan = /^(terima|pengeluaran|pinjaman)/.test(u) ? 'terima' : /^(bayar|ansuran)/.test(u) ? 'bayar' : null;
  if(!urusan) return {ralat: `urusan mesti "bayar" atau "terima" ("${teks(r.urusan)}")`};
  const N = {}; for(const k of ['jumlah', 'pokok', 'caj']){
    const n = nomborSel(r[k]); if(teks(r[k]) && n == null) return {ralat: `${k} bukan nombor ("${teks(r[k])}")`};
    if(n < 0) return {ralat: `${k} tidak boleh negatif`}; N[k] = teks(r[k]) ? sen(n) : null; }
  if(N.pokok == null && N.caj == null) return {ralat: 'isi pokok & caj (jumlah sahaja tidak cukup)'};
  if(urusan === 'bayar' && N.jumlah == null && (N.pokok == null || N.caj == null)) return {ralat: 'isi pokok dan caj (tulis 0 jika tiada)'};
  // Satu daripada pokok / caj kosong: kira dari jumlah
  if(urusan === 'bayar'){ if(N.pokok == null) N.pokok = N.jumlah - N.caj; if(N.caj == null) N.caj = N.jumlah - N.pokok; }
  else { if(N.pokok == null) return {ralat: 'isi pokok pinjaman yang diterima'}; N.caj ??= N.jumlah == null ? 0 : N.pokok - N.jumlah; }
  const kira = urusan === 'bayar' ? N.pokok + N.caj : N.pokok - N.caj;
  if(N.pokok < 0 || N.caj < 0) return {ralat: 'jumlah tidak sepadan dengan pokok & caj'};
  if(N.jumlah != null && N.jumlah !== kira) return {ralat: `jumlah RM ${(N.jumlah / 100).toFixed(2)} ≠ pokok ${urusan === 'bayar' ? '+' : '−'} caj RM ${(kira / 100).toFixed(2)}`};
  if(!(kira > 0)) return {ralat: 'jumlah RM 0'};
  const bayar = teks(r.bayar) || 'Bank / Transfer', b = akaunBayar(bayar);
  if(!['1030', '1010', '1020', '2060', '2061', '2062'].includes(b.kod)) return {ralat: `cara bayar tidak dikenali ("${bayar}")`};
  return {d: {tarikh, urusan, jumlah: kira, pokok: N.pokok, caj: N.caj, bayar, kodBayar: b.kod, rujukan: teks(r.rujukan), catatan: teks(r.catatan)}};
}
// → dokumen jurnal lejar (RM), bentuk sama seperti Jurnal manual
export function jurnalTekun(d, unit = 'pejabat'){
  const b = (kod, dr, cr) => ({kod, unit, dr: dr / 100, cr: cr / 100, nota: ''}), bayar = d.urusan === 'bayar';
  const baris = bayar ? [b(AKAUN_TEKUN, d.pokok, 0), b(AKAUN_CAJ, d.caj, 0), b(d.kodBayar, 0, d.jumlah)]
    : [b(d.kodBayar, d.jumlah, 0), b(AKAUN_CAJ, d.caj, 0), b(AKAUN_TEKUN, 0, d.pokok)];
  return {tarikh: d.tarikh, bulan: d.tarikh.slice(0, 7), perkara: (bayar ? 'Bayaran balik pinjaman TEKUN' : 'Terima pinjaman TEKUN') + (d.catatan ? ` — ${d.catatan}` : ''),
    rujukan: d.rujukan, baris: baris.filter(x => x.dr || x.cr)};
}
const ruj = s => teks(s).toLowerCase().replace(/\s+/g, '');
// ID tetap: import semula fail yang sama menulis dokumen yang sama, bukan rekod kedua
export const idTekun = d => `tekun-${d.tarikh}-${d.urusan}-${d.pokok}-${d.caj}-${ruj(d.rujukan).replace(/[^a-z0-9]/g, '_') || 'x'}`.slice(0, 200);
// Sudah ada? Banding kesan pada 2040 (termasuk Jurnal manual): tarikh, arah & pokok sama; rujukan sama atau salah satu kosong
export function tekunSedia(d, jurnal){
  if(ruj(d.rujukan) && jurnal.some(j => /^tekun/.test(j.sumberImport || '') && ruj(j.rujukan) === ruj(d.rujukan))) return true;   // resit sama dari PDF / Excel
  return jurnal.some(j => { if(j.tarikh !== d.tarikh) return false;
    const kesan = (j.baris || []).filter(b => String(b.kod) === AKAUN_TEKUN).reduce((t, b) => t + sen(b.dr) - sen(b.cr), 0);
    if(!(j.baris || []).some(b => String(b.kod) === AKAUN_TEKUN) || kesan !== (d.urusan === 'bayar' ? d.pokok : -d.pokok)) return false;
    return !ruj(j.rujukan) || !ruj(d.rujukan) || ruj(j.rujukan) === ruj(d.rujukan); });
}
// Susun hasil semakan: baru / pendua / salah. dikunci(tarikh) & mula (tarikh potong lejar) → tidak diimport
export function semakTekun(baris, {tarikhFn, jurnal = [], dikunci = () => false, mula = ''}){
  const baru = [], pendua = [], salah = [], ada = new Set();
  baris.forEach(({no, r}) => { const {d, ralat} = tukarTekun(r, tarikhFn);
    if(ralat) return salah.push({no, ralat});
    if(mula && d.tarikh < mula) return salah.push({no, ralat: 'sebelum tarikh potong lejar — masukkan dalam baki pembukaan'});
    const id = idTekun(d);
    if(tekunSedia(d, jurnal)) return pendua.push({no, d, sebab: 'sudah ada dalam Lejar'});
    if(ada.has(id)) return pendua.push({no, d, sebab: 'sama dengan baris lain dalam fail (beza rujukan jika memang dua bayaran)'});
    if(dikunci(d.tarikh)) return salah.push({no, ralat: 'bulan ini sudah dikunci dalam Lejar'});
    ada.add(id); baru.push({no, d, id}); });
  return {baru, pendua, salah};
}
// Baki hutang TEKUN (sen; positif = masih berhutang)
export function bakiTekun({pembukaan = [], jurnal = [], baru = [], mula = ''}){
  const kr = l => l.filter(b => String(b.kod) === AKAUN_TEKUN).reduce((t, b) => t + sen(b.cr) - sen(b.dr), 0);
  return kr(pembukaan) + jurnal.filter(j => !mula || j.tarikh >= mula).reduce((t, j) => t + kr(j.baris || []), 0)
    + baru.reduce((t, x) => t + (x.d.urusan === 'bayar' ? -x.d.pokok : x.d.pokok), 0);
}
// Fail besar dipecahkan supaya muat dalam had dokumen Firestore
export const potong = (s, n = SAIZ_POTONG) => Array.from({length: Math.ceil(s.length / n)}, (_, i) => s.slice(i * n, (i + 1) * n));

// ---------- Penyata pembiayaan TEKUN (PDF) ----------
const RE_BARIS_TEKUN = /^(\d{2})-(\d{2})-(\d{4})\s+(\S+)\s+(?:(\d{4,})\s+)?([A-Za-z].*?)\s+([\d,]+\.\d{2})\s+([\d,]+\.\d{2})$/;
const senT = s => Math.round(parseFloat(String(s).replace(/,/g, '')) * 100);
export const ialahTekunPdf = baris => { const t = baris.join('\n'); return /tekun nasional/i.test(t) && /baki pembiayaan/i.test(t) && /amaun resit/i.test(t); };
// baris teks PDF → {nama, akhir, pokok, caj, simpanan, jumlah, bayaran, baki, tx:[{tarikh, resit, cek, perkara, jumlah, baki}], ralat[]}. Amaun dalam sen.
// Setiap baris disemak dengan baki berjalan; `ralat` tidak kosong = jangan import.
export function bacaTekunPdf(baris){
  const L = baris.map(b => teks(b).replace(/\s+/g, ' ')), semua = L.join('\n'), tanpaBaki = semua.replace(/BAKI PEMBIAYAAN/gi, 'BAKI_P');
  const ambil = (re, s = tanpaBaki) => { const m = s.match(re); return m ? senT(m[1]) : null; }, N = '\\s*:?\\s*RM\\s*([\\d,]+\\.\\d{2})', R = l => new RegExp(l + N, 'i');
  const P = {pokok: ambil(R('PEMBIAYAAN')), caj: ambil(R('JUMLAH CAJ')), simpanan: ambil(R('SIMPANAN')), jumlah: ambil(R('KESELURUHAN')), bayaran: ambil(R('JUMLAH PEMBAYARAN')), baki: ambil(R('BAKI_P')), tx: [], ralat: []};
  P.nama = ((L.find(b => /\b(BINTI|BIN|BT|A\/L|A\/P|SDN)\b/i.test(b) && !/tekun/i.test(b)) || '').match(/^(.*?)(?=\s+(?:NO\. AKAUN|PEMBIAYAAN|JUMLAH CAJ|KOD NEGERI|CAWANGAN)\b|$)/i) || ['', ''])[1];
  P.akhir = ((semua.match(/NO\.? AKAUN\s*:?\s*(\d{6,})/i) || [])[1] || '').slice(-4);
  let lalu = null, dilukis = 0;
  L.forEach(b => { const m = b.match(RE_BARIS_TEKUN);
    if(!m){ if(/^\d{2}-\d{2}-\d{4}\s/.test(b)) P.ralat.push(`Baris tidak difahami: ${b.slice(0, 60)}`); return; }
    const x = {tarikh: `${m[3]}-${m[2]}-${m[1]}`, resit: m[4], cek: m[5] || '', perkara: m[6], jumlah: senT(m[7]), baki: senT(m[8])};
    if(lalu === null){ if(!/^pembiayaan/i.test(x.perkara)) P.ralat.push('Baris pertama bukan pengeluaran pembiayaan. Guna penyata penuh dari awal.');
      else { dilukis = x.jumlah; P.mula = x.tarikh; } lalu = x.baki; return; }
    if(lalu - x.jumlah !== x.baki) P.ralat.push(`${m[1]}-${m[2]}-${m[3]}: baki tidak sepadan dengan amaun`);
    lalu = x.baki; P.tx.push(x); });
  const jum = P.tx.reduce((t, x) => t + x.jumlah, 0);
  if(!P.tx.length) P.ralat.push('Tiada bayaran dapat dibaca.');
  if([P.pokok, P.caj, P.simpanan, P.jumlah].some(x => x == null)) P.ralat.push('Pembiayaan, caj atau simpanan tidak dapat dibaca.');
  else if(P.pokok + P.caj + P.simpanan !== P.jumlah || dilukis !== P.pokok) P.ralat.push('Pembiayaan + caj + simpanan tidak sama dengan pinjaman keseluruhan.');
  if(P.bayaran !== jum) P.ralat.push('Jumlah bayaran tidak sama dengan jumlah dalam penyata.');
  if(P.baki !== lalu) P.ralat.push('Baki akhir tidak sama dengan baki dalam penyata.');
  return P;
}
// Penyata TEKUN tidak memecahkan ansuran. ANGGARAN ikut nisbah pembiayaan : caj : simpanan, dikira terkumpul supaya jumlah akhir tepat ke sen.
export function pecahTekun(P){
  let bayar = 0, a = 0, b = 0;
  return P.tx.map(x => { bayar += x.jumlah; const pk = Math.round(P.pokok * bayar / P.jumlah), cj = Math.round(P.caj * bayar / P.jumlah), o = {...x, pokok: pk - a, caj: cj - b};
    a = pk; b = cj; o.simpanan = x.jumlah - o.pokok - o.caj; return o; });
}
export const idTekunResit = x => 'tekun-r-' + x.resit.replace(/[^A-Za-z0-9]/g, '_').slice(0, 80);
// cara: 'syarikat' = pinjaman syarikat (2040, caj 6130, simpanan 1070) · 'pengarah' = pinjaman peribadi pengarah dibayar oleh syarikat (Dr 2060)
export function jurnalTekunResit(x, cara, unit = 'pejabat'){
  const b = (kod, dr, cr) => ({kod, unit, dr: dr / 100, cr: cr / 100, nota: ''}), kr = b(/tunai/i.test(x.perkara) ? '1010' : '1030', 0, x.jumlah);
  const baris = cara === 'pengarah' ? [b('2060', x.jumlah, 0), kr] : [b(AKAUN_TEKUN, x.pokok, 0), b(AKAUN_CAJ, x.caj, 0), b('1070', x.simpanan, 0), kr];
  return {tarikh: x.tarikh, bulan: x.tarikh.slice(0, 7), perkara: (cara === 'pengarah' ? 'Ansuran TEKUN pengarah dibayar oleh syarikat' : 'Ansuran TEKUN') + (x.cek ? ` (cek ${x.cek})` : ''), rujukan: x.resit, baris: baris.filter(r => r.dr || r.cr)};
}
// Rekod sedia ada yang mungkin ansuran sama: menyebut TEKUN pada bulan sama, atau amaun sama dalam ±5 hari
export function mungkinSama(x, entri){
  const hari = (p, q) => Math.abs(Date.parse(p) - Date.parse(q)) / 864e5;
  return entri.find(e => e.tarikh && !e.batal && ['belanja', 'pembelian', 'petty'].includes(e.jenis) && sen(e.amaun) === x.jumlah && hari(e.tarikh, x.tarikh) <= 5
    || e.tarikh && !e.batal && e.bulan === x.tarikh.slice(0, 7) && /tekun/i.test(`${e.perkara || ''} ${e.pembekal || ''} ${e.catatan || ''}`));
}
