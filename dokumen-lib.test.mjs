import test from 'node:test';
import assert from 'node:assert/strict';
import { nomborSel, kemasBaris, kiraDebitKredit, jenisHelaian, jenisFail, barisObjek, tukarTekun, jurnalTekun, idTekun, tekunSedia, semakTekun, bakiTekun, potong } from './dokumen-lib.js';
import { semakManual, binaJurnal, imbanganDuga } from './lejar-lib.js';
const T = v => /^\d{4}-\d\d-\d\d$/.test(v) ? v : null;
const bayar = (x = {}) => ({tarikh: '2026-05-10', urusan: 'bayar', jumlah: 550, pokok: 500, caj: 50, bayar: 'Bank / Transfer', rujukan: 'A1', ...x});

test('nombor sel', () => { assert.equal(nomborSel('RM 1,234.50'), 1234.5); assert.equal(nomborSel('(50.00)'), -50); assert.equal(nomborSel('-3'), -3); assert.equal(nomborSel('abc'), null); assert.equal(nomborSel(''), null); assert.equal(nomborSel('01/04/2025'), null); });
test('kemas baris buang kosong', () => assert.deepEqual(kemasBaris([['', 'a', '', 'b'], ['', '', '', ''], ['', 'c', '', '']]), [['a', 'b'], ['c', '']]));
test('Imbangan Duga: jumlah tidak dikira dua kali', () => {
  const b = [['IMBANGAN DUGA'], [], ['Kod', 'Akaun', 'Debit (RM)', 'Kredit (RM)'], ['1', 'Bank', '1,000.10', ''], ['2', 'Jualan', '', 1000.10], ['', 'JUMLAH', 1000.10, 1000.10]];
  const k = kiraDebitKredit(b); assert.deepEqual([k.dr, k.cr, k.seimbang, k.bil], [100010, 100010, true, 2]);
  assert.equal(jenisHelaian({nama: 'Sheet1', baris: b}), 'imbangan');
  b[3][2] = 900; assert.equal(kiraDebitKredit(b).seimbang, false);
});
test('jenis fail', () => {
  assert.equal(jenisHelaian({nama: 'Lejar Am', baris: [['Tarikh', 'Perkara', 'Debit', 'Kredit']]}), 'lejar');
  assert.equal(jenisFail([{nama: 'Data', baris: [['tarikh', 'jenis', 'amaun']]}, {nama: 'Panduan', baris: [['x']]}]), 'transaksi');
  assert.equal(jenisFail([{nama: 'TEKUN', baris: [['Tarikh', 'Urusan', 'Pokok', 'Caj']]}]), 'tekun');
  assert.equal(jenisFail([{nama: 'Nota', baris: [['hai']]}, {nama: 'Kosong', baris: []}]), 'dokumen');
});
test('nombor baris ikut helaian walaupun ada baris kosong', () => assert.deepEqual(barisObjek([['A'], [''], ['x']]), [{no: 3, r: {a: 'x'}}]));
test('TEKUN: bayaran dipecah pokok & caj, jurnal seimbang', () => {
  const {d} = tukarTekun(bayar(), T), j = jurnalTekun(d);
  assert.deepEqual(j.baris.map(b => [b.kod, b.dr, b.cr]), [['2040', 500, 0], ['6130', 50, 0], ['1030', 0, 550]]);
  assert.deepEqual(semakManual(j), []);
  const T2 = imbanganDuga(binaJurnal({entri: {}, bankin: {}, pendahuluan: [], aset: [], manual: [{id: 'x', ...j}]}, 2027), {mula: '2026-04-01', akhir: '2027-03-31'});
  assert.equal(T2.seimbang, true); assert.equal(T2.untungBersih, -5000);   // hanya caj jadi belanja
});
test('TEKUN: terima pinjaman (caj ditolak awal)', () => {
  const {d} = tukarTekun({tarikh: '2026-04-02', urusan: 'Terima', jumlah: 9900, pokok: 10000, caj: 100}, T), j = jurnalTekun(d);
  assert.deepEqual(j.baris.map(b => [b.kod, b.dr, b.cr]), [['1030', 9900, 0], ['6130', 100, 0], ['2040', 0, 10000]]); assert.deepEqual(semakManual(j), []);
});
test('TEKUN: ralat jelas, tiada tekaan', () => {
  const r = x => tukarTekun(bayar(x), T).ralat;
  assert.match(r({pokok: '', caj: ''}), /pokok & caj/); assert.match(r({jumlah: 600}), /≠/); assert.match(r({tarikh: ''}), /tarikh/);
  assert.match(r({urusan: ''}), /urusan/); assert.match(r({bayar: 'entah'}), /cara bayar/); assert.match(r({caj: 'lima'}), /bukan nombor/); assert.match(r({pokok: -1}), /negatif/);
  assert.match(r({jumlah: '', caj: ''}), /pokok dan caj/); assert.match(r({pokok: 600, caj: ''}), /sepadan/);
  assert.equal(tukarTekun(bayar({caj: ''}), T).d.caj, 5000); assert.equal(tukarTekun(bayar({jumlah: '', caj: 0}), T).d.jumlah, 50000);
});
test('TEKUN: pendua, bulan dikunci & tarikh potong', () => {
  const {d} = tukarTekun(bayar(), T), lama = [{tarikh: d.tarikh, rujukan: '', baris: jurnalTekun(d).baris}];
  assert.equal(tekunSedia(d, lama), true); assert.equal(tekunSedia(d, [{...lama[0], rujukan: 'B2'}]), false);
  const baris = [bayar(), bayar(), bayar({rujukan: 'A2'}), bayar({tarikh: '2026-04-10'}), bayar({tarikh: '2026-03-10'})].map((r, i) => ({no: i + 2, r}));
  const s = semakTekun(baris, {tarikhFn: T, dikunci: t => t < '2026-05', mula: '2026-04-01'});
  assert.deepEqual([s.baru.length, s.pendua.length, s.salah.length], [2, 1, 2]);
  assert.notEqual(s.baru[0].id, s.baru[1].id); assert.equal(idTekun(d), s.baru[0].id); assert.ok(!/\//.test(idTekun({...d, rujukan: 'a/b'})));
  assert.equal(bakiTekun({pembukaan: [{kod: '2040', cr: 2000}], baru: s.baru}), 100000);
});
test('potong & cantum fail', () => { const s = 'x'.repeat(2500001); const p = potong(s); assert.equal(p.length, 3); assert.equal(p.join(''), s); });

// ---------- Penyata TEKUN PDF (data rekaan) ----------
import { ialahTekunPdf, bacaTekunPdf, pecahTekun, jurnalTekunResit, mungkinSama } from './dokumen-lib.js';
const PDF = ['TEKUN Nasional', "CONTOH BINTI UJIAN NO. AKAUN 12345678901234", 'NO 1, JALAN CONTOH PEMBIAYAAN RM 1,000.00', 'KUANTAN JUMLAH CAJ RM 200.00', 'PAHANG SIMPANAN RM 250.00', 'PINJ. KESELURUHAN RM 1,450.00', 'AMAUN ANSURAN RM 100.00 BAKI PEMBIAYAAN RM 1,150.00 AMAUN TUNGGAKAN RM 0.00', 'KEKERAPAN ANSURAN MONTHLY JUMLAH PEMBAYARAN RM 300.00 BILANGAN TUNGGAKAN 0',
  'TARIKH NO. RESIT NO. CEK KETERANGAN TRANSAKSI AMAUN RESIT BAKI PEMBIAYAAN', '01-02-2026 DISB1 PEMBIAYAAN 1,000.00 1,450.00', '01-02-2026 ADV1 BAYARAN TUNAI 100.00 1,350.00', '01-04-2026 RHB1 000007 BAYARAN CEK 100.00 1,250.00', '01-05-2026 RHB2 000008 BAYARAN CEK 100.00 1,150.00', 'JUMLAH PEMBAYARAN TELAH DIBUAT : RM 300.00'];
test('TEKUN PDF: dibaca & disahkan dengan baki', () => {
  assert.equal(ialahTekunPdf(PDF), true); assert.equal(ialahTekunPdf(['INVOIS']), false);
  const P = bacaTekunPdf(PDF); assert.deepEqual(P.ralat, []); assert.deepEqual([P.nama, P.akhir, P.pokok, P.caj, P.simpanan, P.tx.length, P.tx[1].cek, P.tx[1].tarikh], ['CONTOH BINTI UJIAN', '1234', 100000, 20000, 25000, 3, '000007', '2026-04-01']);
});
test('TEKUN PDF: baris hilang atau angka salah disekat', () => {
  assert.ok(bacaTekunPdf(PDF.filter(b => !b.includes('RHB1'))).ralat.length); assert.ok(bacaTekunPdf(PDF.map(b => b.replace('100.00 1,250.00', '101.00 1,250.00'))).ralat.length);
  assert.ok(bacaTekunPdf(PDF.filter(b => !b.includes('SIMPANAN'))).ralat.length); assert.ok(bacaTekunPdf(PDF.filter(b => !b.includes('DISB1'))).ralat.length);
});
test('TEKUN PDF: pecahan genap ke sen & jurnal seimbang', () => {
  const P = bacaTekunPdf(PDF), penuh = pecahTekun({...P, tx: Array.from({length: 29}, (_, i) => ({...P.tx[1], jumlah: 5000}))});
  assert.deepEqual(['pokok', 'caj', 'simpanan'].map(k => penuh.reduce((t, x) => t + x[k], 0)), [100000, 20000, 25000]);
  const x = pecahTekun(P)[1]; assert.deepEqual(semakManual(jurnalTekunResit(x, 'syarikat')), []);
  assert.deepEqual(jurnalTekunResit(x, 'pengarah').baris.map(b => [b.kod, b.dr, b.cr]), [['2060', 100, 0], ['1030', 0, 100]]);
  assert.equal(tekunSedia({tarikh: '2026-04-01', urusan: 'bayar', pokok: 1, rujukan: 'rhb1'}, [{tarikh: '2026-04-01', rujukan: 'RHB1', sumberImport: 'tekun-pdf', baris: []}]), true);
});
test('TEKUN PDF: rekod belanja sedia ada dikesan', () => {
  const x = bacaTekunPdf(PDF).tx[1], e = {jenis: 'belanja', tarikh: '2026-04-03', bulan: '2026-04', amaun: 100, perkara: 'Bayaran'};
  assert.ok(mungkinSama(x, [e])); assert.ok(!mungkinSama(x, [{...e, amaun: 90}])); assert.ok(mungkinSama(x, [{...e, amaun: 90, perkara: 'Tekun April'}])); assert.ok(!mungkinSama(x, [{...e, batal: true}]));
});
