// Ujian: node --test bank-lib.test.mjs (data rekaan)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from './bank-lib.js';
globalThis.addEventListener ??= () => {}; globalThis.window ??= globalThis; globalThis.document ??= {addEventListener(){}};   // pekerja-lib memuatkan paparan-lib (pelayar)
const { rosterAktif } = await import('./pekerja-lib.js');

const baca = csv => { const b = B.csvKeBaris(csv), t = B.cariTajuk(b); return B.bacaTransaksi(b, t.baris, t.lajur); };
test('format debit / kredit berasingan, baris tajuk & jumlah diabaikan, baki disemak', () => {
  const r = baca('Contoh Bank,,,,,\nAccount,xxxx1751,,,,\n\nTransaction Date,Value Date,Transaction Description,Debit,Credit,Balance\n01/12/2026,01/12/2026,OPENING BALANCE,,,"1,000.00"\n02/12/2026,02/12/2026,"TNB BILL, KUANTAN",210.50,,789.50\n,,REF 7788,,,\n03/12/2026,03/12/2026,CASH DEPOSIT CDM,,"1,500.00","2,289.50"\n,,TOTAL,210.50,1500.00,\n');
  assert.equal(r.tx.length, 2); assert.equal(r.ralat.length, 0);
  assert.deepEqual([r.tx[0].arah, r.tx[0].amaun, r.tx[0].tarikh], ['keluar', 210.5, '2026-12-02']);
  assert.match(r.tx[0].huraian, /TNB BILL, KUANTAN · REF 7788/);
  assert.equal(r.tx[1].amaun, 1500); assert.ok(r.semakBaki.ok);
});
test('baki yang tidak sepadan dikesan', () => {
  const r = baca('Date;Description;Debit;Credit;Balance\n01/12/2026;A;10.00;;90.00\n02/12/2026;B;;5.00;95.00\n03/12/2026;C;20.00;;80.00\n');
  assert.equal(r.semakBaki.ok, false); assert.deepEqual(r.semakBaki.salah, [4]);
});
test('satu lajur amaun: tanda, CR/DR, dan ikut pergerakan baki (terbaharu dahulu)', () => {
  assert.deepEqual(baca('Date,Details,Amount\n24 Dec 2026,A,-50.00\n25-Dis-26,B,80.00\n').tx.map(x => [x.tarikh, x.arah]), [['2026-12-24', 'keluar'], ['2026-12-25', 'masuk']]);
  assert.deepEqual(baca('Date,Details,Amount,DR/CR\n20261224,A,50.00,DR\n20261225,B,80.00,CR\n').tx.map(x => x.arah), ['keluar', 'masuk']);
  const r = baca('Date,Details,Amount,Balance\n03/12/2026,C,30.00,120.00\n02/12/2026,B,50.00,90.00\n01/12/2026,A,40.00,140.00\n');
  assert.deepEqual(r.tx.map(x => x.arah), ['masuk', 'keluar']); assert.equal(r.ralat.length, 1);   // baris tertua tidak dapat dipastikan → dilapor, tidak diteka
});
test('tarikh: hari/bulan lalai, bulan/hari hanya jika fail membuktikannya', () => {
  assert.equal(B.bacaTarikh('03/12/2026'), '2026-12-03'); assert.equal(B.bacaTarikh('31/02/2026'), null); assert.equal(B.bacaTarikh(46380), '2026-12-24');
  assert.equal(baca('Date,Details,Debit,Credit\n12/03/2026,A,1,\n12/24/2026,B,1,\n').tx[0].tarikh, '2026-12-03');
});
test('amaun', () => { assert.deepEqual(B.bacaAmaun('(1,234.50)'), {n: 1234.5, tanda: -1}); assert.deepEqual(B.bacaAmaun('RM 20.00+'), {n: 20, tanda: 1}); assert.deepEqual(B.bacaAmaun('9.90 CR'), {n: 9.9, tanda: 1}); assert.equal(B.bacaAmaun('abc'), null); });
test('import semula / fail bertindih tidak menggandakan; transaksi kembar yang sah kekal dua', () => {
  const r = baca('Date,Details,Debit,Credit\n01/12/2026,CAJ,1.00,\n01/12/2026,CAJ,1.00,\n02/12/2026,LAIN,5.00,\n'), a = B.beriId(r.tx, 'may-1751');
  assert.equal(new Set(a.map(x => x.id)).size, 3);
  const sedia = a.slice(0, 2).map(x => ({...x, akaunId: 'may-1751'}));
  assert.deepEqual(B.tandaPendua(B.beriId(r.tx, 'may-1751'), sedia, 'may-1751').map(x => x.pendua), ['ada', 'ada', '']);
  const lain = B.beriId([{...r.tx[2], huraian: 'FORMAT LAIN'}], 'may-1751');
  assert.equal(B.tandaPendua(lain, [{...a[2], akaunId: 'may-1751'}], 'may-1751')[0].pendua, 'mungkin');
  assert.equal(B.tandaPendua(lain, [{...a[2], akaunId: 'cimb-1'}], 'may-1751')[0].pendua, '');
});
test('calon: hanya bayaran melalui bank syarikat; hutang ikut tarikh lunas; jurnal ikut 1030', () => {
  const e = {id: '1', jenis: 'belanja', amaun: 210.5, tarikh: '2026-12-01', bayar: 'Bank / Transfer', perkara: 'Bil TNB'};
  assert.equal(B.calonEntri(e, 'mama-lion').length, 1);
  for(const b of ['Tunai', 'Petty Cash', "Dibayar Dato' (peribadi)", 'Dibayar Datin (peribadi)', 'Kredit (Hutang)']) assert.equal(B.calonEntri({...e, bayar: b}, 'x').length, 0, b);
  assert.equal(B.calonEntri({...e, jenis: 'pembelian', bayar: 'Kredit (Hutang)', lunas: true, tarikh_lunas: '2026-12-09', bayar_lunas: 'Bank / Transfer'}, 'x')[0].tarikh, '2026-12-09');
  assert.equal(B.calonEntri({...e, jenis: 'pembelian', bayar: 'Kredit (Hutang)', lunas: true, bayar_lunas: 'Dibayar Datin (peribadi)'}, 'x').length, 0);
  assert.deepEqual((({arah, amaun}) => ({arah, amaun}))(B.calonEntri({id: 'j', jenis: 'jurnal', tarikh: '2026-12-01', baris: [{kod: '2060', dr: 500}, {kod: '1030', cr: 500}]}, 'x')[0]), {arah: 'keluar', amaun: 500});
});
test('bank-in gabungan dikira sekali', () => {
  const g = {id: 'z', tarikh: '2026-12-03', status: 'menunggu', kumpulan: {id: 'k', jumlah: 1500}}, l = B.calonBankin([{...g, c: 'mama-lion', amaun: 900}, {...g, c: 'lion-king', amaun: 600}, {id: 'y', c: 'mama-lion', amaun: 10, status: 'ditolak', tarikh: '2026-12-03'}]);
  assert.equal(l.length, 1); assert.equal(l[0].amaun, 1500);
});
test('padanan satu lawan satu; kes kabur tidak ditanda yakin; akaun bank lain ditolak', () => {
  const x = (id, t, a, h = '') => ({id, tarikh: t, amaun: a, arah: 'keluar', huraian: h}), c = (k, t, a, teks = '', akhir = '') => ({kunci: k, tarikh: t, amaun: a, arah: 'keluar', teks, akhir});
  let p = B.cadangPadanan([x('a', '2026-12-02', 210.5)], [c('1', '2026-12-01', 210.5)]); assert.equal(p.a.kunci, '1'); assert.ok(p.a.yakin);
  p = B.cadangPadanan([x('a', '2026-12-02', 50, 'KEDAI SABUN'), x('b', '2026-12-02', 50, 'KEDAI TUALA')], [c('1', '2026-12-02', 50, 'tuala'), c('2', '2026-12-02', 50, 'sabun')]);
  assert.equal(p.a.kunci, '2'); assert.equal(p.b.kunci, '1'); assert.equal(p.a.yakin, false);
  assert.deepEqual(B.cadangPadanan([x('a', '2026-12-20', 50)], [c('1', '2026-12-02', 50)]), {});
  assert.deepEqual(B.cadangPadanan([x('a', '2026-12-02', 50)], [c('1', '2026-12-02', 50)], new Set(['1'])), {});
  assert.deepEqual(B.cadangPadanan([x('a', '2026-12-02', 50)], [c('1', '2026-12-02', 50, '', '9999')], new Set(), () => '1751'), {});
});
test('tekaan', () => { assert.equal(B.tekaKategori('JOMPAY TNB'), 'Elektrik'); assert.equal(B.tekaKelas({arah: 'masuk', huraian: 'DUITNOW QR SETTLEMENT'}), B.KELAS_MASUK[0]); assert.equal(B.tekaKelas({arah: 'keluar', huraian: 'EPF CONTRIBUTION'}), B.KELAS_KELUAR[0]); });
test('salin roster: staf tidak aktif & dipadam digugurkan', () => {
  const r = rosterAktif({syif: {a: '9-6', b: '3-12', c: 'OFF', d: ''}, tempat: {a: {c: 'mama-lion'}, b: {c: 'lion-king'}}}, [{id: 'a'}, {id: 'b', aktif: false}, {id: 'd', aktif: false}]);
  assert.deepEqual(r, {syif: {a: '9-6'}, tempat: {a: {c: 'mama-lion'}}, gugur: ['b', 'c']});
  assert.deepEqual(rosterAktif(undefined, [{id: 'a'}]), {syif: {}, tempat: {}, gugur: []});
});
