// Run: node --test import-lib.test.mjs  (📑 Import pintar; semua data di sini rekaan)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as I from './import-lib.js';
import * as L from './lejar-lib.js';

const MBB = `MALAYAN BANKING BERHAD
Maybank Islamic   STATEMENT DATE : 31/10/26
ACCOUNT NUMBER : 0000-1234-5678
ENTRY DATE   TRANSACTION DESCRIPTION   TRANSACTION AMOUNT   STATEMENT BALANCE
BEGINNING BALANCE   5,000.00
01/10/26   TRANSFER FR A/C   350.50-   4,649.50
   TENAGA NASIONAL BERHAD
   BIL SEP
02/10/26   IBK FUND TFR TO A/C   1,200.00+   5,849.50
   MUHAMMAD CONTOH
Page 2
ENTRY DATE   TRANSACTION DESCRIPTION
05/10/26   DUITNOW QR   30.00+   5,879.50
05/10/26   DUITNOW QR   30.00+   5,909.50
31/10/26   SERVICE CHARGE   .50-   5,909.00
ENDING BALANCE :   5,909.00
TOTAL CREDIT :   1,260.00
TOTAL DEBIT :   351.00
PERHATIAN / NOTE
01/01/20 ini nota sahaja`.split('\n');

test('tarikh & amaun', () => {
  assert.equal(I.cariTarikh('Date: 3 Nov 2026').iso, '2026-11-03'); assert.equal(I.cariTarikh('15/12/26 x').iso, '2026-12-15'); assert.equal(I.cariTarikh('31/02/2026'), null);
  assert.deepEqual(I.cariAmaun('X 1,234.50- 10.00 CR').map(a => [a.v, a.tanda]), [[1234.5, '-'], [10, '+']]);
  assert.deepEqual(I.cariAmaun('RM45.60 (20.00)').map(a => [a.v, a.tanda]), [[45.6, ''], [20, '-']]);
  assert.equal(I.cariAmaun('invois 2026 no 12345').length, 0);
});
test('penyata gaya Maybank: arah, baki & jumlah disemak', () => {
  const P = I.bacaPenyataBank(MBB); assert.equal(P.bank, 'Maybank'); assert.equal(P.akhir, '5678'); assert.equal(P.tx.length, 5); assert.deepEqual(P.amaran, []);
  assert.equal(P.bilSah, 5); assert.equal(P.tx[0].arah, 'keluar'); assert.match(P.tx[0].perkara, /TENAGA NASIONAL/); assert.equal(P.tx[1].arah, 'masuk'); assert.equal(P.tx[4].amaun, 0.5);
  assert.doesNotMatch(P.tx[1].perkara, /ENTRY|Page/);
});
test('baris tertinggal dikesan', () => {
  const P = I.bacaPenyataBank(MBB.filter(b => !/IBK FUND/.test(b))); assert.ok(P.amaran.some(a => /wang masuk/.test(a))); assert.ok(P.tx.some(x => !x.sah));
});
test('penyata lajur debit / kredit tanpa tanda (gaya CIMB) & tarikh tanpa tahun', () => {
  const P = I.bacaPenyataBank(['CIMB Islamic Bank  Statement Date 15/01/2027', 'Opening Balance 100.00', '30/12 PEMBAYARAN PETRONAS 40.00 60.00', '05/01 KREDIT ALAM 200.00 260.00', 'Closing Balance 260.00']);
  assert.deepEqual(P.tx.map(x => [x.tarikh, x.arah, x.sah]), [['2026-12-30', 'keluar', true], ['2027-01-05', 'masuk', true]]); assert.deepEqual(P.amaran, []);
});
test('CSV terbaharu dahulu diterbalikkan, lajur dikenali', () => {
  const P = I.bacaJadual([['Account 1234567890'], ['Date', 'Description', 'Debit', 'Credit', 'Balance'], ['03/11/2026', 'C', '', '50.00', '130.00'], ['02/11/2026', 'B', '20.00', '', '80.00'], ['01/11/2026', 'A', '', '100.00', '100.00']]);
  assert.deepEqual(P.tx.map(x => x.perkara), ['A', 'B', 'C']); assert.equal(P.bilSah, 2); assert.equal(P.akhir, '7890'); assert.equal(I.bacaJadual([['x', 'y'], [1, 2]]), null);
});
test('resit & invois', () => {
  const r = I.bacaResit(['TAX INVOICE', 'KEDAI KIMIA MAJU ENTERPRISE (001234567-X)', 'No. 5 Jalan Contoh', 'Bill To: PETUNJUK PICTURES SDN BHD', 'Invoice No : INV-2210', 'Date : 12/11/2026', 'Snow foam 20L   2   90.00   180.00', 'Sub Total   180.00', 'SST 8%   14.40', 'Grand Total (RM)   194.40', 'Cash 200.00', 'Change 5.60'], {hariIni: '2026-12-24'});
  assert.equal(r.amaun, 194.4); assert.equal(r.tarikh, '2026-11-12'); assert.equal(r.invois, 'INV-2210'); assert.match(r.pembekal, /KEDAI KIMIA MAJU/); assert.equal(r.yakinAmaun, true); assert.equal(r.cadang.kategori, 'Sabun & Kimia'); assert.equal(r.jenisDok, 'invois');
  const s = I.bacaResit(['Total: 52.00', 'Total Amount', 'RM 48.00', '01/01/2030'], {hariIni: '2026-12-24'}); assert.equal(s.amaun, 48); assert.equal(s.tarikh, '');
});
test('kenal jenis & teks rosak', () => {
  assert.equal(I.kenalJenis(MBB.join('\n')), 'bank'); assert.equal(I.kenalJenis('Kedai ABC\nReceipt No 1\nTotal 5.00'), 'resit');
  assert.equal(I.teksRosak('ÿ 012134 67897 ÿ  7 443 33 ÿ1 !"#$ %4&1ÿ\'4"#ÿ( )ÿ""*'), true); assert.equal(I.teksRosak('Penyata akaun bulan Oktober 2026 Maybank'), false);
});
test('padanan: satu rekod satu baris, tidak merentas arah, kesamaran tidak ditanda kuat', () => {
  const tx = [{tarikh: '2026-11-05', amaun: 210, arah: 'keluar', perkara: 'TNB'}, {tarikh: '2026-11-05', amaun: 210, arah: 'keluar', perkara: 'TNB'}, {tarikh: '2026-11-05', amaun: 90, arah: 'masuk', perkara: 'x'}, {tarikh: '2026-11-07', amaun: 55, arah: 'keluar', perkara: 'y'}];
  I.padankan(tx, [{ref: 'a', tarikh: '2026-11-04', amaun: 210, arah: 'keluar', teks: 'Bil'}, {ref: 'b', tarikh: '2026-11-05', amaun: 90, arah: 'keluar', teks: ''}, {ref: 'c', tarikh: '2026-11-06', amaun: 55, arah: 'keluar', teks: ''}]);
  assert.equal([tx[0], tx[1]].filter(x => x.padan).length, 1); assert.equal(tx[0].padan.kuat, false); assert.equal(tx[2].padan, undefined); assert.equal(tx[3].padan.kuat, true);
  const u = [{tarikh: '2026-11-07', amaun: 55, arah: 'keluar', perkara: 'y'}]; I.padankan(u, [{ref: 'c', tarikh: '2026-11-06', amaun: 55, arah: 'keluar', teks: ''}], {guna: new Set(['c'])}); assert.equal(u[0].padan, undefined);
});
test('rekod bank diambil terus dari lejar', () => {
  const J = [...L.jurnalEntri({id: 'x', jenis: 'belanja', tarikh: '2026-11-05', amaun: 210, bayar: 'Bank / Transfer', kategori: 'Elektrik', perkara: 'TNB'}, 'mama-lion'), ...L.jurnalEntri({id: 'y', jenis: 'belanja', tarikh: '2026-11-05', amaun: 9, bayar: 'Tunai', kategori: 'Air'}, 'mama-lion')];
  assert.deepEqual(I.rekodBankDariJurnal(J).map(r => [r.arah, r.amaun]), [['keluar', 210]]);
});
test('cap jari stabil & unik', () => {
  const buat = () => I.capTransaksi([{tarikh: '2026-10-05', arah: 'masuk', amaun: 30, baki: 1, perkara: 'QR'}, {tarikh: '2026-10-05', arah: 'masuk', amaun: 30, baki: 2, perkara: 'QR'}, {tarikh: '2026-10-05', arah: 'masuk', amaun: 30, baki: null, perkara: 'QR'}, {tarikh: '2026-10-05', arah: 'masuk', amaun: 30, baki: null, perkara: 'QR'}], '5678').map(x => x.cap);
  assert.equal(new Set(buat()).size, 4); assert.deepEqual(buat(), buat());
});
test('cadangan: wang masuk QR & gaji tidak dicadang sebagai rekod baharu', () => {
  assert.equal(I.cadangKategori('DUITNOW QR ALI', 'masuk').tindakan, 'abai'); assert.equal(I.cadangKategori('GAJI NOV ALI', 'keluar').tindakan, 'abai'); assert.equal(I.cadangKategori('TNB', 'keluar').kategori, 'Elektrik'); assert.equal(I.cadangKategori('ALI BIN ABU', 'masuk').tindakan, '');
});
test('kemas bacaan gambar', () => { assert.equal(I.kemasOCR('TOTAL 127,00'), 'TOTAL 127.00'); assert.equal(I.kemasOCR('RM 1,234.50'), 'RM 1,234.50'); assert.equal(I.kemasOCR('45 .60'), '45.60'); });
