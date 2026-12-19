// Ujian: node --test rekod-lib.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { jenisCarian, bentukPlat, ringkasSejarah, sorokTel } from './rekod-lib.js';

test('jenisCarian: telefon vs plat', () => {
  assert.deepEqual(jenisCarian('012-345 6789'), {jenis: 'telefon', nilai: '60123456789'});
  const p = jenisCarian('wur 232');
  assert.equal(p.jenis, 'plat'); assert.equal(p.nilai, 'WUR232');
  assert.ok(p.bentuk.includes('WUR 232') && p.bentuk.includes('WUR232'));
  assert.equal(jenisCarian(''), null);
  assert.equal(jenisCarian('12345').jenis, 'plat');   // terlalu pendek untuk telefon → plat
});
test('bentukPlat: maksimum 10 bentuk, termasuk bentuk asal', () => {
  const b = bentukPlat('VBX 1234 A');
  assert.ok(b.length <= 10 && b.includes('VBX 1234 A') && b.includes('VBX1234A'));
});
test('ringkasSejarah: abaikan batal & latihan', () => {
  const r = ringkasSejarah([
    {plat: 'WUR 232', pakej: 'Cuci Luar', jumlah: 15, tarikh: '2026-12-01', tarikhBayar: '2026-12-01', _caw: 'mama-lion'},
    {plat: 'WUR232', pakej: 'Cuci Luar', jumlah: 15, tarikh: '2026-12-10', tarikhBayar: '2026-12-10', _caw: 'lion-king', freeWash: true},
    {plat: 'WUR 232', pakej: 'Premium', jumlah: 50, tarikh: '2026-12-11', status: 'Batal', _caw: 'mama-lion'},
    {plat: 'WUR 232', pakej: 'Premium', jumlah: 50, tarikh: '2026-12-12', latihan: true}]);
  assert.equal(r.lawatan, 2); assert.equal(r.batal, 1); assert.equal(r.belanja, 30); assert.equal(r.freeWash, 1);
  assert.equal(r.pertama, '2026-12-01'); assert.equal(r.terakhir, '2026-12-10'); assert.equal(r.pakejKerap, 'Cuci Luar');
  assert.deepEqual(r.cawangan.sort(), ['lion-king', 'mama-lion']);
  assert.equal(r.plat.length, 1);   // WUR 232 & WUR232 = satu kenderaan
});
test('sorokTel', () => assert.equal(sorokTel('60123456789'), '6012****789'));
