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
export const LABEL_JENIS = {tekun: 'TEKUN', transaksi: 'Transaksi (ikut templat)', imbangan: 'Imbangan Duga', lejar: 'Lejar', dokumen: 'Dokumen'};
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
