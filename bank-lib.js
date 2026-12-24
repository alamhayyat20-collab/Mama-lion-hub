// =====================================================================
// bank-lib.js — 🏧 Import penyata bank (Excel / CSV): baca, semak, padan. Tiada akses Firestore di sini (boleh diuji dengan node --test).
// 24 Dis 2026, permintaan Datin (issue peti peribadi), diluluskan Dato'. Paparan: akaun/penyata-bank.js
// Prinsip: penyata bank ialah BUKTI, bukan sumber jualan. Kredit tidak pernah dijadikan jualan secara automatik (jualan datang dari Kaunter).
// =====================================================================
const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
const p2 = n => String(n).padStart(2, '0');
const kemas = s => String(s ?? '').replace(/\s+/g, ' ').trim();

// ---------- CSV → baris (koma / titik koma / tab, tanda petik, baris berganda dalam petik) ----------
export function csvKeBaris(teks){
  teks = String(teks || '').replace(/^\uFEFF/, '');
  const contoh = teks.split(/\r?\n/).slice(0, 40).join('\n'), kira = c => contoh.split(c).length;
  const pemisah = [',', ';', '\t'].sort((a, b) => kira(b) - kira(a))[0];
  const out = []; let sel = '', row = [], petik = false;
  for(let i = 0; i < teks.length; i++){
    const c = teks[i];
    if(petik){ if(c === '"'){ if(teks[i + 1] === '"'){ sel += '"'; i++; } else petik = false; } else sel += c; }
    else if(c === '"' && !sel.trim()){ petik = true; sel = ''; }
    else if(c === pemisah){ row.push(sel); sel = ''; }
    else if(c === '\n' || c === '\r'){ if(c === '\r' && teks[i + 1] === '\n') i++; row.push(sel); out.push(row); row = []; sel = ''; }
    else sel += c;
  }
  if(sel || row.length){ row.push(sel); out.push(row); }
  return out;
}

// ---------- Tarikh ----------
const BLN = {jan: 1, feb: 2, mar: 3, mac: 3, apr: 4, may: 5, mei: 5, jun: 6, jul: 7, aug: 8, ogo: 8, ogs: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, dis: 12};
const sah = (y, m, d) => { if(y < 100) y += 2000; const t = new Date(Date.UTC(y, m - 1, d)); return y >= 2000 && y <= 2100 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? `${y}-${p2(m)}-${p2(d)}` : null; };
export function bacaTarikh(v, bulanDahulu = false){
  if(v instanceof Date && !isNaN(v)){ const d = new Date(v.getTime() + 12 * 36e5); return sah(d.getFullYear(), d.getMonth() + 1, d.getDate()); }
  if(typeof v === 'number') return v > 20000 && v < 80000 ? (d => sah(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()))(new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 864e5)) : null;
  const s = kemas(v).replace(/^'/, ''); let m;
  if((m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?!\d)/))) return sah(+m[1], +m[2], +m[3]);
  if((m = s.match(/^(20\d{2})(\d{2})(\d{2})$/))) return sah(+m[1], +m[2], +m[3]);
  if((m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4}|\d{2})(?!\d)/))) return bulanDahulu ? sah(+m[3], +m[1], +m[2]) : sah(+m[3], +m[2], +m[1]);
  if((m = s.match(/^(\d{1,2})[-\/. ]*([A-Za-z]{3})[A-Za-z]*[-\/., ]*(\d{4}|\d{2})(?!\d)/)) && BLN[m[2].toLowerCase()]) return sah(+m[3], BLN[m[2].toLowerCase()], +m[1]);
  if((m = s.match(/^([A-Za-z]{3})[A-Za-z]* (\d{1,2}),? (\d{4})/)) && BLN[m[1].toLowerCase()]) return sah(+m[3], BLN[m[1].toLowerCase()], +m[2]);
  return null;
}

// ---------- Amaun: 1,234.50 · (50.00) · 50.00- · 50.00+ · 50.00 CR · RM 50 → {n, tanda: 1 | -1 | 0} ----------
export function bacaAmaun(v){
  if(typeof v === 'number') return isFinite(v) ? {n: r2(Math.abs(v)), tanda: v < 0 ? -1 : 0} : null;
  let s = kemas(v).toUpperCase().replace(/MYR|RM/g, '').trim(); if(!s) return null;
  let tanda = 0;
  if(/\bCR\.?$/.test(s) || /\+$/.test(s) || /^\+/.test(s)) tanda = 1;
  if(/\bDR\.?$/.test(s) || /-$/.test(s) || /^-/.test(s) || /^\(.*\)$/.test(s)) tanda = -1;
  s = s.replace(/CR\.?$|DR\.?$/, '').replace(/[()+\-\s,]/g, '');
  return /^\d+(\.\d+)?$|^\.\d+$/.test(s) ? {n: r2(parseFloat(s)), tanda} : null;
}

// ---------- Cari baris tajuk & lajur ----------
const POLA = {
  tarikh: /^(tarikh|date|(transaction|trans|trx|txn|posting|post|entry|value|effective)\.? ?date|tarikh (transaksi|urus ?niaga|masuk|nilai))\b/i,
  keluar: /^(debit|debits|withdrawals?|pengeluaran|keluar|wang keluar|money out|paid out|dr)\b(?!.*(\/|or) ?cr)/i,
  masuk: /^(credit|credits|kredit|deposits?|masuk|wang masuk|money in|paid in|cr)\b/i,
  baki: /(balance|\bbaki\b)/i,
  arah: /^((debit|dr) ?(\/|or) ?(credit|cr)|dr ?cr|(transaction |trx )?type|jenis|indicator|sign)\b/i,
  amaun: /(amount|amaun|jumlah)/i,
  rujukan: /(reference|rujukan|\bref\b|cheque|\bcek\b)/i,
  huraian: /(description|huraian|butiran|keterangan|details?|particulars?|narrative|remarks?|recipient|beneficiary|sender|penerima|pengirim|catatan)/i
};
export function cariLajur(tajuk){
  const T = tajuk.map(kemas), L = {tarikh: -1, keluar: -1, masuk: -1, baki: -1, arah: -1, amaun: -1, rujukan: -1, huraian: []}, guna = new Set();
  const ambil = (k, f) => { const i = T.findIndex((x, j) => !guna.has(j) && x && f(x)); if(i >= 0){ L[k] = i; guna.add(i); } };
  const tarikhL = T.map((x, j) => [x, j]).filter(([x]) => POLA.tarikh.test(x));
  if(tarikhL.length){ const u = tarikhL.find(([x]) => /trans|trx|txn|urus/i.test(x)) || tarikhL.find(([x]) => !/value|nilai/i.test(x)) || tarikhL[0]; L.tarikh = u[1]; tarikhL.forEach(([, j]) => guna.add(j)); }
  ambil('baki', x => POLA.baki.test(x)); ambil('arah', x => POLA.arah.test(x));
  ambil('keluar', x => POLA.keluar.test(x)); ambil('masuk', x => POLA.masuk.test(x)); ambil('amaun', x => POLA.amaun.test(x));
  T.forEach((x, j) => { if(!guna.has(j) && x && POLA.huraian.test(x)){ L.huraian.push(j); guna.add(j); } });
  ambil('rujukan', x => POLA.rujukan.test(x));
  return L;
}
export const lajurCukup = L => L.tarikh >= 0 && (L.keluar >= 0 || L.masuk >= 0 || L.amaun >= 0);
export function cariTajuk(baris){
  let t = {i: -1, skor: 0, L: null};
  baris.slice(0, 60).forEach((b, i) => { const L = cariLajur(b); if(!lajurCukup(L)) return;
    const skor = 2 + ['keluar', 'masuk', 'baki', 'amaun', 'rujukan'].filter(k => L[k] >= 0).length + (L.huraian.length ? 2 : 0); if(skor > t.skor) t = {i, skor, L}; });
  return t.i < 0 ? null : {baris: t.i, lajur: t.L, tajuk: baris[t.i].map(kemas)};
}

// ---------- Baris → transaksi ----------
// {tx: [{baris, tarikh, huraian, rujukan, arah 'masuk'|'keluar', amaun, baki|null}], ralat: [{baris, sebab}], semakBaki: {ada, ok, salah: [baris]}, bulanDahulu}
export function bacaTransaksi(baris, mula, L){
  const data = baris.slice(mula + 1), bulanDahulu = (() => { let mm = 0, dd = 0; data.forEach(b => { const m = typeof b[L.tarikh] === 'string' && kemas(b[L.tarikh]).match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.]\d{2,4}/); if(m){ if(+m[2] > 12) mm++; if(+m[1] > 12) dd++; } }); return mm > 0 && dd === 0; })();
  const tx = [], ralat = [];
  data.forEach((b, k) => {
    const no = mula + 2 + k, ambil = i => i >= 0 ? b[i] : '';
    if(!b.some(x => kemas(x))) return;
    const t = bacaTarikh(ambil(L.tarikh), bulanDahulu), h = kemas(L.huraian.map(i => kemas(b[i])).filter(Boolean).join(' · '));
    const kel = bacaAmaun(ambil(L.keluar)), mas = bacaAmaun(ambil(L.masuk)), am = bacaAmaun(ambil(L.amaun)), bk = bacaAmaun(ambil(L.baki));
    const adaAmaun = (kel?.n || 0) > 0 || (mas?.n || 0) > 0 || (am?.n || 0) > 0;
    if(!t){
      if(!kemas(ambil(L.tarikh)) && !adaAmaun && h && tx.length && !/^(total|jumlah|end|tamat|closing|opening|baki)/i.test(h)){ tx[tx.length - 1].huraian = kemas(tx[tx.length - 1].huraian + ' · ' + h); return; }   // sambungan huraian
      if(adaAmaun && kemas(ambil(L.tarikh))) ralat.push({baris: no, sebab: `tarikh tidak difahami ("${kemas(ambil(L.tarikh)).slice(0, 30)}")`});
      else if(adaAmaun && !/total|jumlah|balance|baki/i.test(b.map(kemas).join(' '))) ralat.push({baris: no, sebab: 'tiada tarikh'});
      return;
    }
    if(!adaAmaun) return;   // cth baris baki pembukaan
    let arah = '', amaun = 0;
    if((kel?.n || 0) > 0 && (mas?.n || 0) > 0) return void ralat.push({baris: no, sebab: 'ada wang masuk dan keluar serentak'});
    if((kel?.n || 0) > 0){ arah = 'keluar'; amaun = kel.n; }
    else if((mas?.n || 0) > 0){ arah = 'masuk'; amaun = mas.n; }
    else { amaun = am.n; const a = kemas(ambil(L.arah)).toUpperCase();
      arah = /^(CR|C|CREDIT|KREDIT|MASUK|IN|\+)\b|^\+$/.test(a) ? 'masuk' : /^(DR|D|DEBIT|KELUAR|OUT)\b|^-$/.test(a) ? 'keluar' : am.tanda > 0 ? 'masuk' : am.tanda < 0 ? 'keluar' : ''; }
    tx.push({baris: no, tarikh: t, huraian: h, rujukan: kemas(ambil(L.rujukan)), arah, amaun, baki: bk ? (bk.tanda < 0 ? -bk.n : bk.n) : null});
  });
  // Amaun tanpa tanda: jika lajur ada nilai negatif di baris lain, yang positif = masuk; jika tidak, ikut pergerakan baki
  if(tx.some(x => !x.arah) && tx.some(x => x.arah === 'keluar') && !tx.some(x => x.arah === 'masuk')) tx.forEach(x => { if(!x.arah) x.arah = 'masuk'; });
  const susun = turun => { let ok = 0; for(let i = 1; i < tx.length; i++){ const a = tx[turun ? i : i - 1], b = tx[turun ? i - 1 : i]; if(a.baki != null && b.baki != null && Math.abs(Math.abs(r2(b.baki - a.baki)) - b.amaun) < 0.011) ok++; } return ok; };
  const turun = susun(true) > susun(false), adaBaki = tx.length > 1 && tx.every(x => x.baki != null);
  tx.forEach((x, i) => { if(x.arah) return; const s = tx[turun ? i + 1 : i - 1]; if(s && s.baki != null && x.baki != null){ const d = r2(x.baki - s.baki); if(Math.abs(Math.abs(d) - x.amaun) < 0.011) x.arah = d > 0 ? 'masuk' : 'keluar'; } });
  const jadi = tx.filter(x => { if(x.arah) return true; ralat.push({baris: x.baris, sebab: 'tidak pasti wang masuk atau keluar'}); return false; });
  const salah = [];
  if(adaBaki) for(let i = 1; i < tx.length; i++){ const a = tx[turun ? i : i - 1], b = tx[turun ? i - 1 : i]; if(b.arah && Math.abs(r2(a.baki + (b.arah === 'masuk' ? b.amaun : -b.amaun)) - b.baki) > 0.011) salah.push(b.baris); }
  return {tx: jadi, ralat: ralat.sort((a, b) => a.baris - b.baris), semakBaki: {ada: adaBaki, ok: adaBaki && !salah.length, salah}, bulanDahulu};
}

// ---------- ID tetap (fail bertindih tidak menggandakan rekod) ----------
function cap53(s, benih = 0){ let a = 0xdeadbeef ^ benih, b = 0x41c6ce57 ^ benih; for(let i = 0; i < s.length; i++){ const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
export function beriId(tx, akaunId){
  const kali = {};
  return tx.map(x => { const k = [akaunId, x.tarikh, x.arah, x.amaun.toFixed(2), x.huraian.toLowerCase().replace(/[^a-z0-9]/g, ''), x.rujukan.toLowerCase().replace(/[^a-z0-9]/g, ''), x.baki == null ? '' : x.baki.toFixed(2)].join('|');
    kali[k] = (kali[k] || 0) + 1; return {...x, id: `${x.tarikh.replace(/-/g, '')}-${cap53(k + '|' + kali[k])}${cap53(k + '|' + kali[k], 7).slice(0, 4)}`}; });
}
// 'ada' = sudah disimpan (ID sama); 'mungkin' = tarikh, arah & amaun sama tetapi huraian / baki berbeza (cth format fail lain) → tidak ditanda secara lalai
export function tandaPendua(tx, sedia, akaunId){
  const S = sedia.filter(s => s.akaunId === akaunId), id = new Set(S.map(s => s.id)), baki = {};
  const kk = x => `${x.tarikh}|${x.arah}|${Number(x.amaun).toFixed(2)}`, idFail = new Set(tx.map(x => x.id));
  S.filter(s => !idFail.has(s.id)).forEach(s => { baki[kk(s)] = (baki[kk(s)] || 0) + 1; });
  return tx.map(x => { if(id.has(x.id)) return {...x, pendua: 'ada'}; if(baki[kk(x)] > 0){ baki[kk(x)]--; return {...x, pendua: 'mungkin'}; } return {...x, pendua: ''}; });
}

// ---------- Rekod sedia ada → calon padanan ----------
// {kunci: 'entri|unit|id' | 'bankin|id', arah, amaun, tarikh, label, teks, akhir (4 digit akaun jika diketahui)}
const bayarBank = b => /bank|transfer|online|duitnow|fpx/i.test(b || '') && !/dibayar/i.test(b || '');
export function calonEntri(e, unit){
  if(e.batal) return [];
  const k = {kunci: `entri|${unit}|${e.id}`, akhir: e.bankAkaun?.akhir || '', teks: [e.perkara, e.pembekal, e.kategori, e.rujukan, e.invois].filter(Boolean).join(' ')};
  if(e.jenis === 'jurnal'){ const n = r2((e.baris || []).filter(b => String(b.kod) === '1030').reduce((t, b) => t + (Number(b.dr) || 0) - (Number(b.cr) || 0), 0)); return n ? [{...k, arah: n > 0 ? 'masuk' : 'keluar', amaun: Math.abs(n), tarikh: e.tarikh, label: e.perkara || 'Jurnal'}] : []; }
  if(!['belanja', 'pembelian'].includes(e.jenis)) return [];
  const nama = `${e.pembekal ? e.pembekal + ': ' : ''}${e.perkara || e.kategori || ''}`;
  if(e.lunas && bayarBank(e.bayar_lunas || 'Bank / Transfer') && /kredit|hutang/i.test(e.bayar || '')) return [{...k, arah: 'keluar', amaun: r2(e.amaun), tarikh: e.tarikh_lunas || e.tarikh, label: nama + ' (bayar hutang)'}];
  return bayarBank(e.bayar) ? [{...k, arah: 'keluar', amaun: r2(e.amaun), tarikh: e.tarikh, label: nama}] : [];
}
// Bank-in gabungan ML + LK (ID sama di dua cawangan) = satu transaksi di bank
export function calonBankin(senarai){
  const m = {};
  senarai.filter(x => x.status !== 'ditolak').forEach(x => { const g = x.kumpulan?.jumlah != null; m[x.kumpulan ? 'g' + x.id : x.c + x.id] ||= {kunci: `bankin|${x.kumpulan ? 'gabung' : x.c}|${x.id}`, arah: 'masuk', amaun: r2(g ? x.kumpulan.jumlah : x.amaun), tarikh: x.tarikh, akhir: x.bankAkaun?.akhir || '', bankin: true, status: x.status,
    label: `Bank-in tunai ${g ? 'Mama Lion + Lion King' : x.c === 'lion-king' ? 'Lion King' : 'Mama Lion'}`, teks: `cash deposit cdm tunai ${x.rujukan || ''}`}; });
  return Object.values(m);
}

// ---------- Padanan ----------
export const HARI_PADAN = 7;
const beza = (a, b) => Math.abs(Math.round((Date.parse(a) - Date.parse(b)) / 864e5));
const kata = s => new Set(String(s || '').toLowerCase().split(/[^a-z0-9]+/).filter(x => x.length >= 4 && !['bank', 'transfer', 'bayar', 'bayaran', 'payment', 'sdn', 'bhd', 'enterprise', 'dari', 'untuk'].includes(x)));
export function calonUntuk(x, calon, diguna = new Set(), akhir = ''){
  const K = kata(x.huraian + ' ' + (x.rujukan || ''));
  return calon.filter(c => c.arah === x.arah && Math.abs(c.amaun - x.amaun) < 0.005 && c.tarikh && beza(c.tarikh, x.tarikh) <= HARI_PADAN && !diguna.has(c.kunci) && (!c.akhir || !akhir || c.akhir === akhir))
    .map(c => ({...c, hari: beza(c.tarikh, x.tarikh), sama: [...kata(c.teks)].filter(k => K.has(k)).length})).sort((a, b) => b.sama - a.sama || a.hari - b.hari);
}
// Cadangan satu lawan satu. yakin = satu-satunya calon di kedua-dua belah, dan ≤ 3 hari
export function cadangPadanan(tx, calon, diguna = new Set(), akhirIkut = () => ''){
  const pilih = {}, L = tx.map(x => ({x, c: calonUntuk(x, calon, diguna, akhirIkut(x))})), minat = {};
  L.forEach(({c}) => c.forEach(k => { minat[k.kunci] = (minat[k.kunci] || 0) + 1; }));
  const guna = new Set(diguna), pasang = L.flatMap(({x, c}) => c.map(k => ({x, k, tunggal: c.length === 1 && minat[k.kunci] === 1}))).sort((a, b) => b.k.sama - a.k.sama || a.k.hari - b.k.hari);
  pasang.forEach(({x, k, tunggal}) => { if(pilih[x.id] || guna.has(k.kunci)) return; pilih[x.id] = {...k, yakin: tunggal && k.hari <= 3}; guna.add(k.kunci); });
  return pilih;
}

// ---------- Cadangan jenis / kategori daripada huraian ----------
export const KELAS_MASUK = ['Terimaan jualan QR / kad (sudah ada di Kaunter)', 'Bank-in tunai jualan', 'Pinjaman / modal daripada pengarah', 'Pindahan antara akaun syarikat', 'Pulangan wang (refund)', 'Lain-lain (perlu semakan)'];
export const KELAS_KELUAR = ['Gaji / caruman (direkod di Penyata Gaji)', 'Bayar balik pinjaman pihak berkaitan', 'Pindahan antara akaun syarikat', 'Pulangan wang kepada pelanggan', 'Lain-lain (perlu semakan)'];
const TEKA_KAT = [[/\btnb\b|tenaga nasional/i, 'Elektrik'], [/\bpaip\b|pengurusan air|\bair pahang/i, 'Air'], [/unifi|telekom|\btm ?net|maxis|celcom|\bdigi\b|umobile|u mobile|\btime dotcom/i, 'Internet & Telefon'],
  [/service charge|\bcaj\b|\bfees?\b|comm(ission)? charge|handling|yuran/i, 'Yuran Bank / Caj Online'], [/petronas|petron\b|shell|caltex|\bbhp\b/i, 'Pengangkutan & Minyak'], [/facebook|\bmeta\b|google ads|tiktok/i, 'Pemasaran & Iklan'], [/\bsewa\b|\brent(al)?\b/i, 'Sewa Premis']];
export const tekaKategori = h => TEKA_KAT.find(([p]) => p.test(h || ''))?.[1] || '';
export function tekaKelas(x){
  const h = x.huraian || '';
  if(x.arah === 'masuk') return /\bqr\b|duitnow qr|merchant|settlement|\bmdr\b|tng|grabpay|visa|mastercard/i.test(h) ? KELAS_MASUK[0] : /cash deposit|\bcdm\b|deposit tunai/i.test(h) ? KELAS_MASUK[1] : '';
  return /\bkwsp\b|\bepf\b|perkeso|socso|salary|\bgaji\b|payroll/i.test(h) ? KELAS_KELUAR[0] : '';
}
