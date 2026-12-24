// 📑 IMPORT PINTAR (24 Dis 2026) — baca penyata bank, resit & invois → cadangan rekod untuk disemak manusia.
// Fungsi tulen sahaja (tiada Firebase / DOM), diuji: node --test import-lib.test.mjs. Paparan dalam import-ui.js.
// Prinsip: apps hanya MENCADANG. Tiada rekod masuk lejar sebelum disahkan oleh pengguna.
export const VERSI_IMPORT = '2026.12.24-1';

const p2 = n => String(n).padStart(2, '0');
export const senI = n => Math.round((Number(n) || 0) * 100);
const BLN = {jan: 1, feb: 2, mac: 3, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, ogo: 8, ogos: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, dis: 12, dec: 12};
const isoSah = (y, m, d) => { y = +y; m = +m; d = +d; if(y < 100) y += 2000; const t = new Date(Date.UTC(y, m - 1, d)); return y >= 2000 && y <= 2100 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? `${y}-${p2(m)}-${p2(d)}` : null; };
export const bezaHari = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 86400000);

// ---------- Tarikh & amaun ----------
const RE_TARIKH = [
  [/(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/, m => isoSah(m[1], m[2], m[3])],
  [/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})(?!\d)/, m => isoSah(m[3], m[2], m[1])],                       // hari/bulan/tahun (Malaysia)
  [/(\d{1,2})[\s\-\/]?([A-Za-z]{3,9})[\s\-\/,.']*(\d{4}|\d{2})(?!\d)/, m => BLN[m[2].slice(0, 3).toLowerCase()] ? isoSah(m[3], BLN[m[2].slice(0, 3).toLowerCase()], m[1]) : null],
  [/([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})(?!\d)/, m => BLN[m[1].slice(0, 3).toLowerCase()] ? isoSah(m[3], BLN[m[1].slice(0, 3).toLowerCase()], m[2]) : null]
];
/** Tarikh pertama dalam teks → {iso, i (kedudukan), n (panjang)} atau null */
export function cariTarikh(s){
  let baik = null;
  for(const [re, f] of RE_TARIKH){ const g = new RegExp(re.source, 'g'); let m;
    while((m = g.exec(s))){ if(m.index && /[\d]/.test(s[m.index - 1])) continue; const iso = f(m); if(iso && (!baik || m.index < baik.i)) baik = {iso, i: m.index, n: m[0].length}; if(iso) break; } }
  return baik;
}
// Tarikh di permulaan baris; dd/mm tanpa tahun guna `acuan` (tarikh penyata)
function tarikhAwal(s, acuan){
  const t = cariTarikh(s); if(t && t.i <= 1) return {iso: t.iso, sisa: s.slice(t.i + t.n)};
  let m = s.match(/^\s?(\d{1,2})[\/\-](\d{1,2})(?=\s)/), d, b;
  if(m){ d = +m[1]; b = +m[2]; } else { m = s.match(/^\s?(\d{1,2})\s?([A-Za-z]{3})(?=\s)/); if(m && BLN[m[2].toLowerCase()]){ d = +m[1]; b = BLN[m[2].toLowerCase()]; } else m = null; }
  if(!m || !acuan) return null;
  let y = +acuan.slice(0, 4); if(b > +acuan.slice(5, 7)) y--;   // penyata Jan memuat transaksi Dis tahun lepas
  const iso = isoSah(y, b, d); return iso ? {iso, sisa: s.slice(m[0].length)} : null;
}
const RE_AMAUN = /(^|[\s(RM])([+\-]?)\(?((?:\d{1,3}(?:,\d{3})+|\d+)?\.\d{2})\)?\s?([+\-]|CR|DR|OD)?(?=$|[\s)])/gi;
/** Semua amaun (2 titik perpuluhan) dalam teks → [{v (positif), tanda '+', '-', ''}] */
export function cariAmaun(s){
  const out = []; let m; RE_AMAUN.lastIndex = 0;
  while((m = RE_AMAUN.exec(s))){ const v = parseFloat(m[3].replace(/,/g, '')); if(isNaN(v)) continue;
    const ek = (m[4] || '').toUpperCase(), kurung = m[0].includes('(') && m[0].includes(')') || (m[0].includes('(') && s[m.index + m[0].length] === ')');
    out.push({v, tanda: ek === '-' || ek === 'DR' || ek === 'OD' || m[2] === '-' || kurung ? '-' : ek === '+' || ek === 'CR' || m[2] === '+' ? '+' : '', i: m.index + m[1].length, n: m[0].length - m[1].length}); }
  return out;
}

// ---------- Kualiti teks PDF ----------
/** Sesetengah PDF bank guna fon yang tidak boleh disalin (teks sampah) → perlu dibaca sebagai gambar. */
export function teksRosak(teks){
  const t = String(teks || '').replace(/\s+/g, ''); if(t.length < 25) return true;
  const baik = (t.match(/[A-Za-z0-9.,:;\/\-()&'@#*+%=_"!?|\[\]<>$]/g) || []).length / t.length;
  const huruf = (t.match(/[aeiouAEIOU]/g) || []).length / t.length;
  return baik < 0.85 || huruf < 0.05 || !/[A-Za-z]{4,}/.test(t);
}

// Kesilapan biasa bacaan gambar: "127,00" / "127 .00" → "127.00"
export const kemasOCR = b => String(b || '').replace(/(\d),(\d{2})(?![\d,.])/g, '$1.$2').replace(/(\d) \.(\d{2})(?!\d)/g, '$1.$2').trim();

// ---------- Kenal pasti jenis dokumen ----------
export function kenalJenis(teks){
  const t = String(teks || '').toLowerCase(); let bank = 0, resit = 0;
  [/statement of account|penyata akaun|account statement|e-?statement/, /beginning balance|opening balance|baki (awal|permulaan|pembukaan|dibawa)|balance b\/?f/, /ending balance|closing balance|baki (akhir|penutup)/, /total (debit|credit|withdrawal|deposit)/, /ledger balance|statement balance|baki penyata/].forEach(r => r.test(t) && bank++);
  [/tax invoice|invoice|invois/, /receipt|resit/, /\b(sub)?total\b|jumlah/, /cashier|juruwang|change|bayaran baki|qty|kuantiti/, /sst|gst|service tax/].forEach(r => r.test(t) && resit++);
  const bil = String(teks || '').split('\n').filter(b => tarikhAwal(b.trim(), '2026-12-31') && cariAmaun(b).length).length;
  if(bil >= 5) bank += 2;
  return bank > resit || (bank >= 2 && bil >= 3) ? 'bank' : 'resit';
}

// ---------- Penyata bank ----------
const NAMA_BANK = [[/maybank|malayan banking/i, 'Maybank'], [/cimb/i, 'CIMB'], [/public bank|public islamic/i, 'Public Bank'], [/rhb/i, 'RHB'], [/hong leong/i, 'Hong Leong'], [/bank islam/i, 'Bank Islam'], [/ambank|ammb/i, 'AmBank'], [/bank rakyat/i, 'Bank Rakyat'], [/\bbsn\b|simpanan nasional/i, 'BSN'], [/agrobank/i, 'Agrobank'], [/muamalat/i, 'Bank Muamalat'], [/affin/i, 'Affin'], [/alliance/i, 'Alliance'], [/\bocbc\b/i, 'OCBC'], [/\buob\b/i, 'UOB']];
const RE_AWAL = /(beginning|opening)\s*balance|baki\s*(awal|permulaan|pembukaan|dibawa|bawa ke hadapan)|balance\s*(b\/?f|brought)|brought forward/i;
const RE_AKHIR = /(ending|closing)\s*balance|baki\s*(akhir|penutup)|balance\s*c\/?f|carried forward/i;
const RE_KAKI = /^(page|muka|perhatian|note\b|nota\b|continued|bersambung|entry date|tarikh|date\b|transaction|urusniaga|statement|penyata|account|nombor|no\.? akaun|total|jumlah|protected|member of pidm|dilindungi|\W*$)/i;
const RE_TAMAT = /(perhatian|important notice|notis penting|all items and balances|semua maklumat dan baki|end of statement|tamat penyata)/i;
const kemasPerkara = s => s.replace(/\s+/g, ' ').replace(/^[\s|:\-]+|[\s|:\-]+$/g, '').slice(0, 220);

/** baris[] (teks setiap baris, ikut susunan) → {bank, akhir, tarikhPenyata, bakiAwal, bakiAkhir, jumMasuk, jumKeluar, tx[], amaran[]} */
export function bacaPenyataBank(baris, {hariIni = new Date().toISOString().slice(0, 10)} = {}){
  const L = baris.map(b => String(b || '').replace(/\u00a0/g, ' ').trim()).filter(Boolean), kepala = L.slice(0, 60).join('\n');
  const bank = (NAMA_BANK.map(([r, n]) => [n, kepala.search(r)]).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1])[0] || [''])[0];
  const mAk = kepala.match(/(?:account\s*(?:no|number)|a\/c\s*no|no\.?\s*akaun|nombor\s*akaun)[^\d]{0,60}([\d][\d\- ]{7,22}\d)/i);
  const akhir = mAk ? mAk[1].replace(/\D/g, '').slice(-4) : '';                       // 4 digit akhir sahaja; nombor penuh tidak disimpan
  const bTar = L.slice(0, 60).find(b => /(statement|penyata).{0,20}(date|tarikh)|tarikh penyata/i.test(b) && cariTarikh(b)) || L.slice(0, 60).find(b => cariTarikh(b));
  const semuaT = bTar ? [...bTar.matchAll(/\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}/g)].map(m => cariTarikh(m[0])?.iso).filter(Boolean) : [];
  const acuan = semuaT.sort().pop() || (bTar && cariTarikh(bTar).iso) || hariIni;
  let bakiAwal = null, bakiAkhir = null, jumMasuk = null, jumKeluar = null, kini = null, tamat = false; const tx = [];
  const bertanda = a => a.tanda === '-' ? -a.v : a.v;
  for(const b of L){
    const A = cariAmaun(b);
    if(RE_AWAL.test(b)){ if(A.length && bakiAwal === null) bakiAwal = bertanda(A[A.length - 1]); kini = null; continue; }
    if(RE_AKHIR.test(b)){ if(A.length) bakiAkhir = bertanda(A[A.length - 1]); kini = null; continue; }
    if(/total\s*(debit|withdrawal)|jumlah\s*(debit|pengeluaran)/i.test(b)){ if(A.length) jumKeluar = A[0].v; kini = null; continue; }
    if(/total\s*(credit|deposit)|jumlah\s*(kredit|deposit)/i.test(b)){ if(A.length) jumMasuk = A[0].v; kini = null; continue; }
    if(RE_TAMAT.test(b)){ kini = null; tamat = true; continue; }
    const t = tarikhAwal(b, acuan);
    if(t){
      tamat = false; let s = t.sisa; const t2 = tarikhAwal(s.trim(), acuan); if(t2) s = t2.sisa;    // tarikh catatan + tarikh nilai
      const a = cariAmaun(s); kini = {tarikh: t.iso, perkara: kemasPerkara(a.length ? s.slice(0, a[Math.max(0, a.length - 2)].i) : s), a: a.slice(-2), ek: []}; tx.push(kini); continue;
    }
    if(!kini || tamat || RE_KAKI.test(b)) { if(RE_KAKI.test(b)) kini = kini && kini.a.length ? null : kini; continue; }
    if(!kini.a.length && A.length){ kini.a = A.slice(-2); kini.ek.push(b.slice(0, A[Math.max(0, A.length - 2)].i)); continue; }
    if(kini.ek.length < 5) kini.ek.push(b);
  }
  const siap = tx.filter(x => x.a.length).map(x => ({tarikh: x.tarikh, perkara: kemasPerkara([x.perkara, ...x.ek].join(' ')), amaun: x.a[0].v, tanda: x.a[0].tanda, baki: x.a.length > 1 ? bertanda(x.a[1]) : null})).filter(x => x.amaun > 0);
  return kemasPenyata({bank, akhir, tarikhPenyata: acuan, bakiAwal, bakiAkhir, jumMasuk, jumKeluar, tx: siap});
}
/** Tentukan masuk / keluar dan semak setiap baris dengan baki berjalan (kawalan ketepatan utama). */
export function kemasPenyata(P){
  const T = P.tx, amaran = [], s = senI;
  // susunan terbaharu dahulu (biasa bagi CSV perbankan internet) → balikkan
  const cocok = L => L.reduce((n, x, i) => n + (i && x.baki !== null && L[i - 1].baki !== null && Math.abs(s(x.baki) - s(L[i - 1].baki)) === s(x.amaun) ? 1 : 0), 0);
  const songsang = [...T].reverse(); let L = T;
  if(T.length > 1){ const a = cocok(T), b = cocok(songsang); if(b > a || (a === b && T[0].tarikh > T[T.length - 1].tarikh)) L = songsang; }
  let lalu = P.bakiAwal;
  L.forEach((x, i) => {
    x.sah = false; x.arah = x.arah || (x.tanda === '-' ? 'keluar' : x.tanda === '+' ? 'masuk' : '');
    if(x.baki !== null && lalu !== null && lalu !== undefined){
      const beza = s(x.baki) - s(lalu);
      if(Math.abs(beza) === s(x.amaun)){ x.arah = beza > 0 ? 'masuk' : 'keluar'; x.sah = true; }
    }
    if(!x.arah){ x.arah = /deposit|credit|kredit|terima|received|\bcr\b|cdm/i.test(x.perkara) ? 'masuk' : 'keluar'; x.teka = true; }
    if(x.baki !== null) lalu = x.baki;
    x.no = i + 1; delete x.tanda;
  });
  // baris pertama tanpa baki pembukaan: arah diambil daripada tanda, tidak boleh disemak
  const masuk = L.filter(x => x.arah === 'masuk').reduce((t, x) => t + s(x.amaun), 0), keluar = L.filter(x => x.arah === 'keluar').reduce((t, x) => t + s(x.amaun), 0);
  const tidakSah = L.filter(x => !x.sah).length;
  if(!L.length) amaran.push('Tiada transaksi dapat dibaca daripada fail ini.');
  if(P.jumMasuk !== null && P.jumMasuk !== undefined && s(P.jumMasuk) !== masuk) amaran.push('Jumlah wang masuk tidak sama dengan jumlah dalam penyata. Mungkin ada baris tertinggal.');
  if(P.jumKeluar !== null && P.jumKeluar !== undefined && s(P.jumKeluar) !== keluar) amaran.push('Jumlah wang keluar tidak sama dengan jumlah dalam penyata. Mungkin ada baris tertinggal.');
  if(P.bakiAwal !== null && P.bakiAwal !== undefined && P.bakiAkhir !== null && P.bakiAkhir !== undefined && s(P.bakiAwal) + masuk - keluar !== s(P.bakiAkhir)) amaran.push('Baki awal + masuk − keluar tidak sama dengan baki akhir. Semak sebelum mengesahkan.');
  if(tidakSah && L.length) amaran.push(`${tidakSah} baris tidak dapat disemak dengan baki berjalan (bertanda ⚠).`);
  return {...P, tx: L, masuk: masuk / 100, keluar: keluar / 100, bilSah: L.length - tidakSah, amaran};
}

// ---------- Jadual Excel / CSV bebas ----------
const LAJUR = {
  tarikh: /^(tarikh|date|transaction date|posting date|entry date|value date|tarikh (transaksi|urusniaga|bayaran)|trans\.? date)/i,
  perkara: /^(perkara|butiran|description|details?|transaction (description|details?)|keterangan|particulars?|narrative|remarks?|catatan|item)/i,
  keluar: /^(debit|withdrawals?|keluar|pengeluaran|money out|paid out|bayaran keluar|dr)\b/i,
  masuk: /^(credit|kredit|deposits?|masuk|money in|paid in|terimaan|cr)\b/i,
  amaun: /^(amaun|amount|jumlah|total|nilai|rm)\b/i,
  baki: /^(baki|balance|running balance|statement balance|ledger balance)/i,
  rujukan: /^(rujukan|reference|ref\b|cheque|cek|no\.? (rujukan|cek))/i
};
export function petaLajur(kepala){ const P = {}; kepala.forEach((h, i) => { const t = String(h ?? '').replace(/\s+/g, ' ').trim(); for(const [k, r] of Object.entries(LAJUR)) if(P[k] === undefined && r.test(t)){ P[k] = i; break; } }); return P; }
const noNum = v => { if(typeof v === 'number') return v; const s = String(v ?? '').trim(); if(!s) return null; const neg = /^-|^\(|-$|dr$/i.test(s), n = parseFloat(s.replace(/[^\d.]/g, '')); return isNaN(n) ? null : neg ? -n : n; };
export function tarikhSel(v){
  if(v instanceof Date && !isNaN(v)){ const d = new Date(v.getTime() + 12 * 3600000); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; }
  if(typeof v === 'number' && v > 20000 && v < 80000){ const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 86400000); return d.toISOString().slice(0, 10); }
  return cariTarikh(String(v ?? ''))?.iso || null;
}
/** aoa (baris × lajur) → penyata seperti bacaPenyataBank, atau null jika lajur tidak dikenali */
export function bacaJadual(aoa){
  let h = -1, P = null;
  for(let i = 0; i < Math.min(aoa.length, 40); i++){ const q = petaLajur(aoa[i] || []); if(q.tarikh !== undefined && (q.amaun !== undefined || q.keluar !== undefined || q.masuk !== undefined)){ h = i; P = q; break; } }
  if(h < 0) return null;
  const tx = [];
  aoa.slice(h + 1).forEach(r => {
    const tarikh = tarikhSel(r[P.tarikh]); if(!tarikh) return;
    const k = P.keluar !== undefined ? noNum(r[P.keluar]) : null, m = P.masuk !== undefined ? noNum(r[P.masuk]) : null, a = P.amaun !== undefined ? noNum(r[P.amaun]) : null;
    let amaun, arah; if(k){ amaun = Math.abs(k); arah = 'keluar'; } else if(m){ amaun = Math.abs(m); arah = 'masuk'; } else if(a){ amaun = Math.abs(a); arah = a < 0 ? 'keluar' : ''; } else return;
    const perk = [P.perkara, P.rujukan].filter(i => i !== undefined).map(i => String(r[i] ?? '').trim()).filter(Boolean).join(' ');
    tx.push({tarikh, perkara: kemasPerkara(perk || r.filter(x => typeof x === 'string').join(' ')), amaun: Math.round(amaun * 100) / 100, arah, tanda: arah === 'keluar' ? '-' : arah === 'masuk' ? '+' : '', baki: P.baki !== undefined ? noNum(r[P.baki]) : null});
  });
  const atas = aoa.slice(0, h).map(r => (r || []).join(' ')).join('\n'), ak = atas.match(/([\d][\d\- ]{8,22}\d)/);
  return kemasPenyata({bank: (NAMA_BANK.find(([r]) => r.test(atas)) || [0, ''])[1], akhir: ak ? ak[1].replace(/\D/g, '').slice(-4) : '', tarikhPenyata: tx.map(x => x.tarikh).sort().pop() || '', bakiAwal: null, bakiAkhir: null, jumMasuk: null, jumKeluar: null, tx});
}

// ---------- Resit / invois ----------
const PRIO = [[/grand\s*total|jumlah\s*besar|total\s*(amount\s*)?(due|payable)|amount\s*(due|payable)|jumlah\s*(perlu\s*)?(dibayar|bayaran)|(total|nett?)\s*(incl|inclusive|after)|nett?\s*(total|amount)|balance\s*due/i, 5],
  [/total\s*(amount|sales|rm|\(rm\))|jumlah\s*(rm|\(rm\)|keseluruhan)/i, 4], [/^\W*(total|jumlah)\b/i, 3], [/\b(total|jumlah|amaun|amount)\b/i, 2]];
const RE_BUKAN = /sub\s*-?\s*total|jumlah\s*kecil|\btax\b(?!\s*invoice)|\bsst\b|\bgst\b|cukai|change|baki|tunai|\bcash\b|tender|rounding|pelarasan|discount|diskaun|total\s*(item|qty|quantity)|saving|deposit/i;
const RE_SYK = /sdn\.?\s*bhd|berhad|enterprise|trading|resources|marketing|services?|hardware|motor|station|stesen|supply|supplies|\bstore\b|kedai|restoran|pasaraya|mart\b|industr|\bplt\b|\bbhd\b/i;
const RE_KITA = /petunjuk\s*pictures|mama\s*lion|lion\s*king/i;
export function bacaResit(baris, {hariIni = new Date().toISOString().slice(0, 10)} = {}){
  const L = baris.map(b => String(b || '').trim()).filter(Boolean), calon = [];
  const amR = s => [...cariAmaun(s), ...(cariAmaun(s).length ? [] : [...s.matchAll(/(?:RM|MYR)\s*(\d{1,3}(?:,\d{3})+|\d+)(?![\d.,])/gi)].map(m => ({v: parseFloat(m[1].replace(/,/g, ''))})))];
  L.forEach((b, i) => { if(RE_BUKAN.test(b)) return; const p = PRIO.find(([r]) => r.test(b)); if(!p) return;
    let a = amR(b); if(!a.length && L[i + 1] && !/[A-Za-z]{4,}/.test(L[i + 1])) a = amR(L[i + 1]);
    if(a.length) calon.push({v: a[a.length - 1].v, p: p[1], i}); });
  calon.sort((a, b) => b.p - a.p || b.v - a.v); let amaun = calon[0]?.v || 0, yakin = calon[0]?.p >= 3;
  if(!amaun){ const s = L.filter(b => !/change|baki|tunai|cash|tender/i.test(b)).flatMap(amR).map(a => a.v); amaun = s.length ? Math.max(...s) : 0; yakin = false; }
  const had = (y => y)(bezaHari(hariIni, '2010-01-01')), okT = t => t && bezaHari(t, hariIni) <= 1 && bezaHari(hariIni, t) < had;
  const tL = L.map(b => ({b, t: cariTarikh(b)?.iso})).filter(x => okT(x.t)), tarikh = (tL.find(x => /date|tarikh/i.test(x.b) && !/due|akhir|expiry|tamat/i.test(x.b)) || tL[0])?.t || '';
  let invois = '';
  for(const b of L){ const m = b.match(/(?:invoice|invois|inv|receipt|resit|bill?|cash\s*sale|doc(?:ument)?|reference|rujukan|ref)\s*(?:no|number|nombor|num|id|#)?\s*[.:#]*\s*([A-Z0-9][A-Z0-9\-\/]{2,24})(?![A-Za-z])/i); if(m && /\d/.test(m[1]) && !cariTarikh(m[1]) && !RE_KITA.test(b)){ invois = m[1]; break; } }
  const atas = L.slice(0, 10).filter(b => /[A-Za-z]{3,}/.test(b) && !RE_KITA.test(b) && !/^(tax\s*)?(invoice|receipt|resit|invois|official|cash\s*(sale|bill))|bill\s*to|kepada|tel\b|fax|jalan|\bno\.|date|tarikh|www\.|@/i.test(b));
  const pembekal = kemasPerkara((atas.find(b => RE_SYK.test(b)) || atas[0] || '').replace(/\(?\s*(co\.?|reg\.?|no\.?)?\s*\(?\d{5,}[-\dA-Z]*\)?.*$/i, '')).slice(0, 80);
  const teks = L.join(' ');
  return {tarikh, amaun: Math.round(amaun * 100) / 100, yakinAmaun: yakin && amaun > 0, invois, pembekal, jenisDok: /invoice|invois/i.test(teks) ? 'invois' : 'resit', cadang: cadangKategori(teks, 'keluar')};
}

// ---------- Cadangan kategori ----------
const KATA = [
  [/kwsp|\bepf\b|perkeso|socso|\bpcb\b|\blhdn\b|hasil\.gov/i, {tindakan: 'abai', sebab: 'Caruman berkanun: rekod di Pekerja → Penyata Gaji'}],
  [/\bgaji\b|salary|payroll|\bupah\b/i, {tindakan: 'abai', sebab: 'Gaji: rekod di Pekerja → Penyata Gaji'}],
  [/tenaga nasional|\btnb\b|elektrik/i, {tindakan: 'belanja', kategori: 'Elektrik'}],
  [/pengurusan air|\bpaip\b|bil air|air pahang|water bill/i, {tindakan: 'belanja', kategori: 'Air'}],
  [/unifi|telekom|\btm\b|maxis|celcom|\bdigi\b|celcomdigi|u ?mobile|\btime dotcom|streamyx|yes 4g|internet/i, {tindakan: 'belanja', kategori: 'Internet & Telefon'}],
  [/petronas|\bshell\b|petron\b|\bbhp\b|caltex|setel|diesel|petrol|touch ?n ?go|\btng\b|\btoll?\b|plus ?miles/i, {tindakan: 'belanja', kategori: 'Pengangkutan & Minyak'}],
  [/\bsewa\b|rental|\brent\b/i, {tindakan: 'belanja', kategori: 'Sewa Premis'}],
  [/service charge|caj perkhidmatan|\bfee\b|\bfi\b|yuran|commission|chrg|charges|stamp duty/i, {tindakan: 'belanja', kategori: 'Yuran Bank / Caj Online'}],
  [/facebook|\bmeta\b|facebk|google ?ads|tiktok|iklan|banner|printing|percetakan/i, {tindakan: 'belanja', kategori: 'Pemasaran & Iklan'}],
  [/majlis bandaraya|\bmbk\b|lesen|permit|\bssm\b|suruhanjaya syarikat|shinjiru/i, {tindakan: 'belanja', kategori: 'Lesen & Permit'}],
  [/restoran|restaurant|cafe|nasi|mcd|kfc|food|makan/i, {tindakan: 'belanja', kategori: 'Makan & Minum Staff'}],
  [/repair|baiki|servis|service aircond|plumb|hardware|maintenance|penyelenggaraan/i, {tindakan: 'belanja', kategori: 'Penyelenggaraan'}],
  [/shampoo|syampu|sabun|snow ?foam|chemical|kimia|detergent|degreaser/i, {tindakan: 'pembelian', kategori: 'Sabun & Kimia'}],
  [/\bwax\b|polish|coating|compound/i, {tindakan: 'pembelian', kategori: 'Wax & Polish'}],
  [/microfiber|tuala|towel|span\b|sponge/i, {tindakan: 'pembelian', kategori: 'Tuala & Span'}],
  [/vacuum|compressor|pressure washer|mesin|machine/i, {tindakan: 'pembelian', kategori: 'Peralatan & Mesin'}]
];
export function cadangKategori(teks, arah){
  const t = String(teks || '');
  if(arah === 'masuk'){
    if(/\bcdm\b|cash dep|deposit tunai|cash deposit/i.test(t)) return {tindakan: 'abai', sebab: 'Bank-in tunai: rekod di Bank-in Tunai (CDM)'};
    if(/duitnow|\bqr\b|\bqrpay|merchant|terminal|tng digital|grabpay|settlement/i.test(t)) return {tindakan: 'abai', sebab: 'Jualan QR / kad: sudah direkod oleh apps kaunter'};
    return {tindakan: ''};
  }
  return {...(KATA.find(([r]) => r.test(t))?.[1] || {tindakan: ''})};
}

// ---------- Padanan dengan rekod sedia ada ----------
const RE_BUANG = /[^a-z0-9]+/g;
const token = s => new Set(String(s || '').toLowerCase().split(RE_BUANG).filter(w => w.length > 3 && !/^(transfer|payment|bank|bayaran|fund|from|akaun|sdn|bhd)$/.test(w)));
/**
 * tx: [{tarikh, amaun, arah, perkara}] · rekod: [{ref, tarikh, amaun, arah, teks, rujukan}] (dari lejar akaun Bank)
 * Satu rekod hanya dipadan dengan satu baris. Hasil: tx[i].padan = {ref, kuat, beza} jika ada.
 */
export function padankan(tx, rekod, {hari = 5, guna = new Set()} = {}){
  const kum = {}; rekod.forEach(r => { if(!guna.has(r.ref)) (kum[r.arah + senI(r.amaun)] ||= []).push(r); });
  const P = [];
  tx.forEach((x, i) => (kum[x.arah + senI(x.amaun)] || []).forEach(r => { const d = Math.abs(bezaHari(x.tarikh, r.tarikh)); if(!(d <= hari)) return;
    const ruj = String(r.rujukan || '').replace(/\W/g, ''), kenaRuj = ruj.length >= 5 && x.perkara.replace(/\W/g, '').toLowerCase().includes(ruj.toLowerCase());
    const a = token(x.perkara), sama = [...token(r.teks)].filter(w => a.has(w)).length;
    P.push({i, r, d, skor: 100 - d * 12 + (kenaRuj ? 80 : 0) + Math.min(sama, 3) * 10, bukti: kenaRuj || sama > 0}); }));
  const calonBaris = {}, calonRekod = {}; P.forEach(p => { calonBaris[p.i] = (calonBaris[p.i] || 0) + 1; calonRekod[p.r.ref] = (calonRekod[p.r.ref] || 0) + 1; });
  P.sort((a, b) => b.skor - a.skor || a.i - b.i); const sudahB = new Set(), sudahR = new Set();
  P.forEach(p => { if(sudahB.has(p.i) || sudahR.has(p.r.ref)) return; sudahB.add(p.i); sudahR.add(p.r.ref);
    tx[p.i].padan = {ref: p.r.ref, beza: p.d, kuat: p.bukti || (p.d <= 2 && calonBaris[p.i] === 1 && calonRekod[p.r.ref] === 1), teks: p.r.teks, tarikh: p.r.tarikh}; });
  return tx;
}
/** Rekod akaun Bank (1030) dalam jurnal lejar → senarai untuk padankan() */
export function rekodBankDariJurnal(J, kod = '1030'){
  const out = []; J.forEach(j => j.baris.forEach((b, n) => { if(b.kod !== kod) return; const v = (b.dr || 0) - (b.cr || 0); if(!v) return;
    out.push({ref: `${j.id}#${n}`, tarikh: j.tarikh, amaun: Math.abs(v) / 100, arah: v > 0 ? 'masuk' : 'keluar', teks: j.perkara, rujukan: j.rujukan || '', sumber: j.sumber}); }));
  return out;
}

// ---------- Cap jari (elak rekod berganda walaupun fail bertindih diimport semula) ----------
export function cincang(s){ let a = 0xdeadbeef, b = 0x41c6ce57; for(let i = 0; i < s.length; i++){ const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (b >>> 0).toString(36).padStart(7, '0') + (a >>> 0).toString(36).padStart(7, '0'); }
/** Setiap transaksi dapat id tetap: bank + tarikh + arah + amaun + baki (atau teks & turutan jika tiada baki). */
export function capTransaksi(tx, akhir = ''){
  const kira = {}; tx.forEach(x => { const asas = [akhir, x.tarikh, x.arah, senI(x.amaun), x.baki === null || x.baki === undefined ? 'x' + x.perkara.toLowerCase().replace(RE_BUANG, '').slice(0, 40) : senI(x.baki)].join('|');
    const n = kira[asas] = (kira[asas] || 0) + 1; x.cap = cincang(asas + (n > 1 ? '|' + n : '')); });
  return tx;
}
