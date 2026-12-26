// =====================================================================
// pembetulan-lib.js — Betulkan kaedah bayaran dalam laporan Tutup Kaunter yang sudah ditutup / disahkan
// (23 Dis 2026, Dato': contoh kereta bayar QR tetapi tersalah direkod Tunai → laporan disahkan terkunci)
// Fungsi tulen (tiada Firebase / DOM) supaya boleh diuji: node --test pembetulan-lib.test.mjs
// =====================================================================
const r2 = n => Math.round((Number(n) || 0) * 100) / 100;

// Kaedah penuh (order.bayar.kaedah) ↔ medan laporan ↔ label pendek dalam jadual
export const KAEDAH_PENUH = ['Tunai', 'QR / eWallet', 'Kad', 'Transfer'];
export const MEDAN_KAEDAH = {'Tunai': 'tunai', 'QR / eWallet': 'qr', 'Kad': 'kad', 'Transfer': 'tf'};
export const PENDEK_KAEDAH = {'Tunai': 'CASH', 'QR / eWallet': 'QR', 'Kad': 'CARD', 'Transfer': 'TRANSFER'};
const DARI_PENDEK = {CASH: 'Tunai', QR: 'QR / eWallet', CARD: 'Kad', TRANSFER: 'Transfer'};

// Kaedah penuh bagi satu baris laporan (daripada label "CASH", "QR + FOC" dsb.)
export function kaedahBaris(b){
  const p = String(b?.kaedah || '').split('+')[0].trim().toUpperCase();
  return DARI_PENDEK[p] || '';
}

// Padankan baris laporan dengan order. Laporan baru menyimpan b.id; laporan lama dipadankan ikut kenderaan & amaun.
export function padanOrder(L, orders){
  const guna = new Set(), hasil = {};
  const kend = o => `${o.kenderaan || ''} ${o.plat || ''}`.trim();
  for(const b of (L?.baris || [])){
    let o = b.id ? orders.find(x => x.id === b.id) : null;
    if(!o) o = orders.find(x => !guna.has(x.id) && x.status !== 'Batal' && x.bayar && kend(x) === b.kend && r2(x.jumlah) === r2(b.rm));
    if(o){ guna.add(o.id); hasil[b.bil] = o; }
  }
  return hasil;
}

// Kira semula laporan selepas kaedah bayaran beberapa baris ditukar.
// perubahan = [{bil, ke}] (ke = kaedah penuh). Pulangkan {L: laporan baru, butiran: [{bil, kend, rm, dari, ke}]}.
// Jumlah jualan, wang keluar, tunai dikira & float tidak berubah; tunai/QR/kad/transfer, BOP & beza dikira semula.
export function pindaKaedahLaporan(L, perubahan){
  const baru = {...L, baris: (L.baris || []).map(b => ({...b}))}, butiran = [];
  for(const p of perubahan || []){
    const b = baru.baris.find(x => x.bil === p.bil);
    if(!b) throw new Error(`Baris ${p.bil} tiada dalam laporan`);
    if(!MEDAN_KAEDAH[p.ke]) throw new Error(`Kaedah tidak sah: ${p.ke}`);
    const dari = kaedahBaris(b);
    if(!dari) throw new Error(`Baris ${p.bil} (${b.kend}) tiada kaedah bayaran yang boleh ditukar`);
    if(dari === p.ke) continue;
    const rm = r2(b.rm);
    baru[MEDAN_KAEDAH[dari]] = r2((baru[MEDAN_KAEDAH[dari]] || 0) - rm);
    baru[MEDAN_KAEDAH[p.ke]] = r2((baru[MEDAN_KAEDAH[p.ke]] || 0) + rm);
    b.kaedah = PENDEK_KAEDAH[p.ke] + (b.foc ? ' + FOC' : '');
    butiran.push({bil: b.bil, kend: b.kend, rm, dari, ke: p.ke, ...(b.id ? {orderId: b.id} : {})});
  }
  baru.bop = r2((Number(baru.float) || 0) + (baru.tunai || 0) - (Number(baru.keluar) || 0));
  baru.beza = baru.dikira == null ? null : r2(baru.dikira - baru.bop);
  return {L: baru, butiran};
}

// Ringkasan angka untuk rekod audit (sebelum / selepas)
export const angkaLaporan = L => ({tunai: r2(L.tunai), qr: r2(L.qr), kad: r2(L.kad), tf: r2(L.tf), bop: r2(L.bop), beza: L.beza == null ? null : r2(L.beza)});

// Jualan harian untuk Akaun (akaun/{c}/entri/ls-{tarikh}) — sama seperti kaunter-lib akaunHari
export function jualanHariDariOrder(orders){
  const paid = (orders || []).filter(o => o.status !== 'Batal' && o.bayar);
  const by = k => r2(paid.filter(o => o.bayar.kaedah === k).reduce((t, o) => t + (Number(o.jumlah) || 0), 0));
  const tunai = by('Tunai'), qr = by('QR / eWallet'), kad = by('Kad'), lain = by('Transfer');
  return {tunai, qr, kad, lain, kereta: paid.length, amaun: r2(tunai + qr + kad + lain)};
}
