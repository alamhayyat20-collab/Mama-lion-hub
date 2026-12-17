// Run: node --test lejar-lib.test.mjs  (lejar catatan bergu Fasa B; tanpa Firebase)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './lejar-lib.js';

const semuaSeimbang = J => J.every(L.seimbang);
// Susut nilai ringkas untuk ujian: RM1,200 setiap TK
const susut = () => ({caj: 1200});

test('carta akaun: kod unik & baki biasa betul', () => {
  const kod = L.AKAUN.map(a => a.kod);
  assert.equal(new Set(kod).size, kod.length);
  assert.equal(L.PETA_AKAUN['1010'].normal, 'dr'); assert.equal(L.PETA_AKAUN['4010'].normal, 'cr');
  assert.equal(L.PETA_AKAUN['1590'].normal, 'cr'); assert.equal(L.PETA_AKAUN['2010'].normal, 'cr');
  Object.values(L.PETA_KATEGORI).forEach(k => assert.ok(L.PETA_AKAUN[k], k));
});

test('cara bayar dipetakan, yang asing ke akaun penggantung', () => {
  assert.equal(L.akaunBayar('Tunai').kod, '1010'); assert.equal(L.akaunBayar('Tunai laci Mama Lion').kod, '1010');
  assert.equal(L.akaunBayar('Bank / Transfer').kod, '1030'); assert.equal(L.akaunBayar('Petty Cash').kod, '1020');
  assert.equal(L.akaunBayar('Kredit (Hutang)').kod, '2010'); assert.equal(L.akaunBayar('Pendahuluan perjalanan').kod, '1050');
  const x = L.akaunBayar('Cek'); assert.equal(x.kod, '2999'); assert.equal(x.dikenali, false);
});

test('jualan dipecah ikut cara bayar', () => {
  const [j] = L.jurnalEntri({id: 'ls-2026-11-01', jenis: 'jualan', tarikh: '2026-11-01', tunai: 450, qr: 320, kad: 10, ewallet: 0, lain: 20, amaun: 800}, 'mama-lion');
  assert.ok(L.seimbang(j)); assert.deepEqual(j.isu, []);
  const by = k => j.baris.filter(b => b.kod === k).reduce((t, b) => t + b.dr - b.cr, 0);
  assert.equal(by('1010'), 45000); assert.equal(by('1030'), 35000); assert.equal(by('4010'), -80000);
});

test('jualan tanpa pecahan dianggap tunai dan ditanda', () => {
  const [j] = L.jurnalEntri({id: 'a', jenis: 'jualan', tarikh: '2026-01-05', amaun: 1000}, 'lion-king');
  assert.ok(L.seimbang(j)); assert.equal(j.isu.length, 1);
  assert.equal(j.baris.find(b => b.kod === '1010').dr, 100000);
});

test('jualan unit media masuk hasil media', () => {
  const [j] = L.jurnalEntri({id: 'm', jenis: 'jualan', tarikh: '2026-06-01', lain: 5000, amaun: 5000}, 'media');
  assert.ok(j.baris.some(b => b.kod === '4020' && b.cr === 500000));
});

test('pembelian kredit → pemiutang, lunas → bayaran bank', () => {
  const J = L.jurnalEntri({id: 'p1', jenis: 'pembelian', tarikh: '2026-11-02', kategori: 'Tuala & Span', bayar: 'Kredit (Hutang)', amaun: 120, lunas: true, tarikh_lunas: '2026-11-20'}, 'mama-lion');
  assert.equal(J.length, 2); assert.ok(semuaSeimbang(J));
  const T = L.imbanganDuga(J);
  assert.equal(T.baris.find(r => r.kod === '2010'), undefined, 'hutang sudah lunas');
  assert.equal(T.baris.find(r => r.kod === '5040').dr, 12000);
  assert.equal(T.baris.find(r => r.kod === '1030').cr, 12000);
});

test('pindahan minyak: kos di Pejabat, tunai keluar dari kedai, setiap unit seimbang', () => {
  const [j] = L.jurnalEntri({id: 'tk-minyak-2026-11-03', jenis: 'pindahan', keUnit: 'pejabat', tarikh: '2026-11-03', kategori: 'Pengangkutan & Minyak', bayar: 'Tunai', amaun: 100}, 'mama-lion');
  assert.ok(L.seimbang(j));
  ['pejabat', 'mama-lion'].forEach(u => assert.ok(L.imbanganDuga([j], {unit: u}).seimbang, u));
  assert.equal(j.baris.find(b => b.kod === '6090').unit, 'pejabat');
  assert.equal(j.baris.find(b => b.kod === '1010').unit, 'mama-lion');
  assert.equal(L.imbanganDuga([j]).baris.find(r => r.kod === '1900'), undefined, 'antara unit = 0 bagi syarikat');
});

test('petty cash: top-up dan belanja', () => {
  const J = [...L.jurnalEntri({id: 'x', jenis: 'petty', petty_arah: 'masuk', tarikh: '2026-11-01', amaun: 200}, 'mama-lion'),
    ...L.jurnalEntri({id: 'y', jenis: 'petty', petty_arah: 'keluar', kategori: 'Alat Tulis', tarikh: '2026-11-02', amaun: 15}, 'mama-lion')];
  const T = L.imbanganDuga(J);
  assert.equal(T.baris.find(r => r.kod === '1020').dr, 18500); assert.equal(T.baris.find(r => r.kod === '6140').dr, 1500);
});

test('kategori asing ditanda, entri batal & amaun sifar diabaikan', () => {
  const [j] = L.jurnalEntri({id: 'z', jenis: 'belanja', tarikh: '2026-11-01', kategori: 'Hadiah', bayar: 'Tunai', amaun: 50}, 'pejabat');
  assert.equal(j.baris[0].kod, '6990'); assert.equal(j.isu.length, 1);
  assert.deepEqual(L.jurnalEntri({id: 'b', jenis: 'belanja', tarikh: '2026-11-01', amaun: 50, batal: true}, 'pejabat'), []);
  assert.deepEqual(L.jurnalEntri({id: 'c', jenis: 'belanja', tarikh: '2026-11-01', amaun: 0}, 'pejabat'), []);
});

test('bank-in disahkan sahaja dikira', () => {
  assert.equal(L.jurnalBankin({id: 'a', status: 'menunggu', tarikh: '2026-11-04', amaun: 500}, 'mama-lion').length, 0);
  const [j] = L.jurnalBankin({id: 'a', status: 'disahkan', tarikh: '2026-11-04', amaun: 500}, 'mama-lion');
  assert.equal(j.baris.find(b => b.kod === '1030').dr, 50000); assert.equal(j.baris.find(b => b.kod === '1010').cr, 50000);
});

test('pendahuluan perjalanan: diberi, dituntut (entri pj-), lebihan dipulang → baki 0', () => {
  const p = {id: 'p1', tarikh: '2026-11-01', amaun: 500, sumber: 'Bank / Transfer', unit: 'pejabat', penerimaNama: 'Ali',
    selesai: [{id: 'g1', tarikh: '2026-11-10', arah: 'pulang', amaun: 120, cara: 'Tunai'}]};
  const J = [...L.jurnalPendahuluan(p), ...L.jurnalEntri({id: 'pj-p1-t1', jenis: 'belanja', tarikh: '2026-11-05', kategori: 'Perjalanan & Urusan Luar', bayar: 'Pendahuluan perjalanan', amaun: 380}, 'pejabat')];
  assert.ok(semuaSeimbang(J));
  const T = L.imbanganDuga(J);
  assert.equal(T.baris.find(r => r.kod === '1050'), undefined);
  assert.equal(T.baris.find(r => r.kod === '6100').dr, 38000);
});

test('aset: kos, susut nilai setiap TK & pelupusan', () => {
  const a = {id: 'f', nama: 'Fortuner', tarikhBeli: '2024-03-30', kos: 10000, unit: 'pejabat'};
  const J = L.jurnalAset(a, 2026, susut);
  assert.ok(semuaSeimbang(J));
  // TK2024 (beli Mac 2024), TK2025, TK2026
  assert.equal(J.filter(j => j.sumber === 'susut').length, 3);
  const T = L.imbanganDuga(J, {mula: '2025-04-01', akhir: '2026-03-31'});
  assert.equal(T.baris.find(r => r.kod === '6900').dr, 120000);
  assert.equal(T.baris.find(r => r.kod === '1590').cr, 360000);
  assert.equal(T.baris.find(r => r.kod === '3020').dr, 240000, 'susut TK lama ditutup ke untung tertahan');
  assert.ok(T.seimbang);
  const D = L.jurnalAset({...a, tarikhLupus: '2026-06-01'}, 2026, susut);
  const T2 = L.imbanganDuga(D);
  assert.equal(T2.baris.find(r => r.kod === '1500'), undefined); assert.equal(T2.baris.find(r => r.kod === '1590'), undefined);
  assert.equal(T2.baris.find(r => r.kod === '6910').dr, 1000000 - 360000);
  assert.ok(T2.seimbang);
  assert.deepEqual(L.jurnalAset({id: 'x', nama: 'D-Max', tarikhBeli: '', kos: 0}, 2026, susut), []);
});

test('jurnal manual: semakan borang', () => {
  assert.deepEqual(L.semakManual({tarikh: '2026-04-01', perkara: 'Pinjaman TEKUN', baris: [{kod: '1030', dr: 10000}, {kod: '2040', cr: 10000}]}), []);
  assert.ok(L.semakManual({tarikh: '2026-04-01', perkara: 'x', baris: [{kod: '1030', dr: 100}, {kod: '2040', cr: 90}]}).some(r => /tidak sama/.test(r)));
  assert.ok(L.semakManual({tarikh: '2026-04-01', perkara: 'x', baris: [{kod: '9999', dr: 100}, {kod: '2040', cr: 100}]}).some(r => /pilih akaun/.test(r)));
  assert.ok(L.semakManual({tarikh: '2026-04-01', perkara: 'x', baris: [{kod: '1030', dr: 100, cr: 100}, {kod: '2040', cr: 0}]}).length);
  assert.ok(L.semakManual({tarikh: '', perkara: '', baris: []}).length >= 3);
  const [j] = L.jurnalManual({id: 'm1', tarikh: '2026-04-01', perkara: 'Pinjaman', baris: [{kod: '1030', unit: 'pejabat', dr: 10000.10}, {kod: '2040', unit: 'pejabat', cr: 10000.10}]});
  assert.ok(L.seimbang(j)); assert.equal(j.baris[0].dr, 1000010);
});

test('imbangan duga gabungan seimbang & untung tahun lama ke untung tertahan', () => {
  const D = {
    entri: {
      'mama-lion': [
        {id: 'j1', jenis: 'jualan', tarikh: '2026-03-15', tunai: 1000, amaun: 1000},
        {id: 'j2', jenis: 'jualan', tarikh: '2026-05-01', tunai: 300, qr: 700, amaun: 1000},
        {id: 'b1', jenis: 'belanja', tarikh: '2026-05-02', kategori: 'Elektrik', bayar: 'Bank / Transfer', amaun: 210},
        {id: 'tk-minyak', jenis: 'pindahan', keUnit: 'pejabat', tarikh: '2026-05-03', kategori: 'Pengangkutan & Minyak', bayar: 'Tunai', amaun: 80}
      ],
      'pejabat': [{id: 'c', jenis: 'belanja', tarikh: '2026-05-04', kategori: 'Cukai Jalan', bayar: 'Cek', amaun: 90}]
    },
    bankin: {'mama-lion': [{id: 'k', status: 'disahkan', tarikh: '2026-05-05', amaun: 500}]},
    pendahuluan: [], aset: [{id: 'a', nama: 'Mesin', tarikhBeli: '2026-04-10', kos: 6000, unit: 'mama-lion'}],
    manual: [{id: 'm', tarikh: '2026-04-01', perkara: 'Pinjaman TEKUN', baris: [{kod: '1030', unit: 'pejabat', dr: 10000}, {kod: '2040', unit: 'pejabat', cr: 10000}]}]
  };
  const J = L.binaJurnal(D, 2027, susut);
  assert.ok(semuaSeimbang(J));
  for(let i = 1; i < J.length; i++) assert.ok(J[i - 1].tarikh <= J[i].tarikh, 'tersusun ikut tarikh');
  const T = L.imbanganDuga(J, {mula: '2026-04-01', akhir: '2027-03-31'});
  assert.ok(T.seimbang);
  assert.equal(T.baris.find(r => r.kod === '3020').cr, 100000, 'jualan Mac 2026 = untung tertahan');
  assert.equal(T.baris.find(r => r.kod === '4010').cr, 100000);
  assert.equal(T.untungBersih, 100000 - 21000 - 8000 - 9000 - 120000);
  assert.equal(L.senaraiIsu(J, {mula: '2026-04-01'}).length, 2, 'cara bayar Cek + kos aset belum dipadan');
  for(const u of L.UNIT_LEJAR) assert.ok(L.imbanganDuga(J, {unit: u}).seimbang, u);
  const G = L.lejarAm(J, '1010', {mula: '2026-04-01'});
  assert.equal(G.bawa, 100000); assert.equal(G.akhir, 100000 + 30000 - 8000 - 50000);
  const P = L.lejarAm(J, '4010', {mula: '2026-04-01'});
  assert.equal(P.bawa, 0, 'akaun untung rugi tiada baki bawa');
});

// ---------- Fasa C ----------
test('tarikh potong: rekod lama dibuang, baki pembukaan + aset + hutang belum lunas, beza ke 3990', () => {
  const mula = '2026-04-01';
  const D = {
    entri: {'mama-lion': [
      {id: 'lama', jenis: 'jualan', tarikh: '2026-03-10', tunai: 999, amaun: 999},
      {id: 'h1', jenis: 'pembelian', tarikh: '2026-03-20', kategori: 'Sabun & Kimia', bayar: 'Kredit (Hutang)', amaun: 300, lunas: true, tarikh_lunas: '2026-04-15'},
      {id: 'h2', jenis: 'pembelian', tarikh: '2026-02-01', kategori: 'Sabun & Kimia', bayar: 'Kredit (Hutang)', amaun: 50, lunas: true, tarikh_lunas: '2026-03-01'},
      {id: 'baru', jenis: 'jualan', tarikh: '2026-04-02', tunai: 100, amaun: 100}]},
    aset: [{id: 'f', nama: 'Fortuner', tarikhBeli: '2024-03-30', kos: 10000, unit: 'pejabat'}]
  };
  const pembukaan = {baris: [{kod: '1030', unit: 'pejabat', dr: 5000}, {kod: '1010', unit: 'mama-lion', dr: 200}]};
  const J = L.binaJurnal(D, 2027, susut, {mula, pembukaan});
  assert.ok(J.every(j => j.tarikh >= mula)); assert.ok(semuaSeimbang(J));
  const T = L.imbanganDuga(J, {mula, akhir: '2027-03-31'});
  assert.ok(T.seimbang);
  const v = k => T.baris.find(r => r.kod === k)?.baki || 0;
  assert.equal(v('1030'), 500000 - 30000, 'bank pembukaan − bayar hutang h1');
  assert.equal(v('1010'), 20000 + 10000);
  assert.equal(v('2010'), 0, 'hutang h1 dibuka & dilunaskan; h2 lunas sebelum potong');
  assert.equal(v('1500'), 1000000); assert.equal(v('1590'), -(360000 + 120000), 'TK2024–2026 + TK2027');
  assert.equal(v('3990'), -(500000 + 20000 + 1000000 - 360000 - 30000));
  assert.equal(v('4010'), -10000, 'jualan Mac 2026 tidak masuk');
  for(const u of L.UNIT_LEJAR) assert.ok(L.imbanganDuga(J, {unit: u}).seimbang, u);
  assert.ok(L.mulaSah('2026-04-01')); assert.ok(!L.mulaSah('2027-01-01'));
});

test('Kunci Kira-kira seimbang: aset = liabiliti + ekuiti', () => {
  const D = {entri: {'mama-lion': [{id: 'j', jenis: 'jualan', tarikh: '2026-05-01', tunai: 1000, amaun: 1000},
    {id: 'b', jenis: 'belanja', tarikh: '2026-05-02', kategori: 'Elektrik', bayar: 'Kredit (Hutang)', amaun: 200}]},
    manual: [{id: 'm', tarikh: '2026-04-01', perkara: 'TEKUN', baris: [{kod: '1030', unit: 'pejabat', dr: 10000}, {kod: '2040', unit: 'pejabat', cr: 10000}]}]};
  const J = L.binaJurnal(D, 2027, susut, {mula: '2026-04-01', pembukaan: {baris: [{kod: '1030', unit: 'pejabat', dr: 3000}]}});
  const K = L.kunciKiraKira(L.imbanganDuga(J, {mula: '2026-04-01', akhir: '2027-03-31'}));
  assert.ok(K.seimbang);
  assert.equal(K.jumAset, 1400000); assert.equal(K.jumLiab, 1020000); assert.equal(K.jumEkuiti, 380000);
  assert.ok(K.bahagian.find(b => b.id === 'ek').baris.some(b => b.nama.startsWith('Untung') && b.amaun === 80000));
});

test('kunci bulan: cap jari mengesan perubahan selepas dikunci', () => {
  const e = {id: 'j', jenis: 'jualan', tarikh: '2026-05-01', tunai: 100, amaun: 100};
  const J1 = L.binaJurnal({entri: {'mama-lion': [e]}}, 2027);
  const cap = L.capBulan(J1, '2026-05');
  assert.deepEqual(cap['2026-05'], {bil: 1, jum: 10000});
  assert.deepEqual(L.bandingCap(cap, J1, '2026-05'), []);
  const J2 = L.binaJurnal({entri: {'mama-lion': [{...e, tunai: 120, amaun: 120}, {id: 'k', jenis: 'jualan', tarikh: '2026-06-01', tunai: 5, amaun: 5}]}}, 2027);
  const beza = L.bandingCap(cap, J2, '2026-05');
  assert.equal(beza.length, 1); assert.equal(beza[0].bulan, '2026-05');
  assert.ok(L.bulanDikunci('2026-05-31', '2026-05')); assert.ok(!L.bulanDikunci('2026-06-01', '2026-05')); assert.ok(!L.bulanDikunci('2026-05-01', ''));
});

test('Tutup Kaunter: tunai diambil pengarah → Dr 2060 / Cr 1010, bukan untung rugi', () => {
  const j = L.jurnalEntri({id: 'tk-pengarah-2026-12-14', jenis: 'pengarah', tarikh: '2026-12-14', amaun: 300, bayar: 'Tunai', perkara: 'Madam RM200, Dato\' RM100'}, 'mama-lion');
  assert.equal(j.length, 1);
  assert.ok(L.seimbang(j[0]));
  assert.deepEqual(j[0].baris.map(b => [b.kod, b.dr, b.cr]), [['2060', 30000, 0], ['1010', 0, 30000]]);
  assert.equal(j[0].isu.length, 0);
  assert.ok(j[0].baris.every(b => !L.akaunUntungRugi(b.kod)));
});

test('Gaji: akruan (belum bayar → 2020) + jurnal liabiliti + bayaran: baki 2020 kosong', () => {
  const u = 'mama-lion';
  const J = [
    ...L.jurnalEntri({id: 'gaji-s1-2026-12', jenis: 'belanja', kategori: 'Gaji & Upah', tarikh: '2026-12-31', amaun: 1712.25, bayar: 'Gaji belum bayar'}, u),
    ...L.jurnalEntri({id: 'gajik-s1-2026-12', jenis: 'jurnal', sumber: 'gaji', tarikh: '2026-12-31', amaun: 600, baris: [
      {kod: '2020', dr: 600}, {kod: '2030', cr: 400}, {kod: '1060', cr: 200}]}, u),
    ...L.jurnalEntri({id: 'gajib-s1-2026-12', jenis: 'jurnal', sumber: 'gaji', tarikh: '2027-01-05', amaun: 1112.25, baris: [{kod: '2020', dr: 1112.25}, {kod: '1030', cr: 1112.25}]}, u),
    ...L.jurnalEntri({id: 'tk-staf-2026-12-10', jenis: 'jurnal', sumber: 'lionsafari', tarikh: '2026-12-10', amaun: 200, baris: [{kod: '1060', dr: 200}, {kod: '1010', cr: 200}]}, u)];
  assert.ok(J.every(L.seimbang));
  assert.ok(J.every(j => !j.isu.length));
  const T = L.imbanganDuga(J, {mula: '2026-04-01', akhir: '2027-03-31'});
  const baki = k => T.baris.find(r => r.kod === k)?.baki || 0;
  assert.equal(baki('2020'), 0);
  assert.equal(baki('1060'), 0);
  assert.equal(baki('2030'), -40000);
  assert.equal(baki('6010'), 171225);
  assert.ok(T.seimbang);
});

test('Jurnal tidak seimbang → beza ke 2999 dengan isu', () => {
  const [j] = L.jurnalEntri({id: 'x', jenis: 'jurnal', tarikh: '2026-12-01', amaun: 10, baris: [{kod: '2020', dr: 10}, {kod: '2030', cr: 7}]}, 'mama-lion');
  assert.ok(L.seimbang(j));
  assert.equal(j.isu.length, 1);
  assert.ok(j.baris.some(b => b.kod === '2999' && b.cr === 300));
});

test('Pihak berkaitan: dibayar Dato\' → 2061, Datin → 2060, syarikat berkaitan → 2062; laci dipecah ikut pengambil', () => {
  const u = 'mama-lion', kodCr = e => L.jurnalEntri(e, u)[0].baris.find(b => b.cr).kod;
  assert.equal(kodCr({id: 'a', jenis: 'belanja', kategori: 'Penyelenggaraan', tarikh: '2026-12-01', amaun: 100, bayar: "Dibayar Dato' (peribadi)"}), '2061');
  assert.equal(kodCr({id: 'b', jenis: 'belanja', kategori: 'Penyelenggaraan', tarikh: '2026-12-01', amaun: 100, bayar: 'Dibayar Datin (peribadi)'}), '2060');
  assert.equal(kodCr({id: 'c', jenis: 'pembelian', kategori: 'Bahan Cucian', tarikh: '2026-12-01', amaun: 100, bayar: 'Dibayar syarikat berkaitan'}), '2062');
  assert.equal(kodCr({id: 'd', jenis: 'belanja', kategori: 'Makan & Minum Staff', tarikh: '2026-12-01', amaun: 100, bayar: 'Dibayar pengarah'}), '2060');
  const [j] = L.jurnalEntri({id: 'tk-pengarah-x', jenis: 'pengarah', tarikh: '2026-12-01', amaun: 300, bayar: 'Tunai', butiran: [{pengambil: "Dato'", amaun: 100}, {pengambil: 'Datin / Madam', amaun: 200}]}, u);
  assert.ok(L.seimbang(j));
  assert.deepEqual(j.baris.map(b => [b.kod, b.dr, b.cr]), [['2060', 20000, 0], ['2061', 10000, 0], ['1010', 0, 30000]]);
});

test('Elaun Pengurusan → 6015 (belanja), dibayar tunai laci', () => {
  const [j] = L.jurnalEntri({id: 'tk-elaun-2026-12-17', jenis: 'belanja', kategori: 'Elaun Pengurusan', tarikh: '2026-12-17', amaun: 100, bayar: 'Tunai'}, 'lion-king');
  assert.deepEqual(j.baris.map(b => [b.kod, b.dr, b.cr]), [['6015', 10000, 0], ['1010', 0, 10000]]);
  assert.equal(j.isu.length, 0);
});

test('Hutang pembekal ditanda lunas ikut cara bayar sebenar (Dato\' → 2061, tunai → 1010, lama → 1030 + isu)', () => {
  const asas = {id: 'h', jenis: 'pembelian', kategori: 'Sabun & Kimia', tarikh: '2026-12-01', amaun: 497, bayar: 'Kredit (Hutang)', lunas: true, tarikh_lunas: '2026-12-10'};
  const kr = e => { const j = L.jurnalEntri(e, 'mama-lion').find(x => x.id.endsWith('/lunas')); return [j.baris.find(b => b.cr).kod, j.isu.length]; };
  assert.deepEqual(kr({...asas, bayar_lunas: "Dibayar Dato' (peribadi)"}), ['2061', 0]);
  assert.deepEqual(kr({...asas, bayar_lunas: 'Tunai'}), ['1010', 0]);
  assert.deepEqual(kr({...asas, bayar_lunas: 'Bank / Transfer'}), ['1030', 0]);
  assert.deepEqual(kr(asas), ['1030', 1]);
});
