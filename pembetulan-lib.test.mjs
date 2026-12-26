// Ujian: node --test pembetulan-lib.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { kaedahBaris, padanOrder, pindaKaedahLaporan, angkaLaporan, jualanHariDariOrder } from './pembetulan-lib.js';

// Contoh: 3 kereta, satu RM20 sebenarnya QR tetapi direkod Tunai
const L0 = {tarikh: '2026-12-22', jumlah: 85, kereta: 3, tunai: 55, qr: 30, kad: 0, tf: 0, float: 150, keluar: 40, bop: 165, dikira: 145, beza: -20, bersih: -5,
  baris: [
    {bil: 1, kend: 'Myvi WUR 232', rm: 20, kaedah: 'CASH', tf: ''},
    {bil: 2, kend: 'Axia ABC 1', rm: 30, kaedah: 'QR', tf: ''},
    {bil: 3, kend: 'Saga VBX 9', rm: 35, kaedah: 'CASH', tf: '', id: 'o3'}]};

test('kaedahBaris: label pendek → kaedah penuh', () => {
  assert.equal(kaedahBaris({kaedah: 'CASH'}), 'Tunai');
  assert.equal(kaedahBaris({kaedah: 'QR + FOC'}), 'QR / eWallet');
  assert.equal(kaedahBaris({kaedah: 'FOC / LC'}), '');
});

test('pindaKaedahLaporan: tunai → QR mengira semula BOP & beza', () => {
  const {L, butiran} = pindaKaedahLaporan(L0, [{bil: 1, ke: 'QR / eWallet'}]);
  assert.equal(L.tunai, 35); assert.equal(L.qr, 50); assert.equal(L.jumlah, 85);
  assert.equal(L.bop, 145); assert.equal(L.beza, 0); assert.equal(L.bersih, -5);   // bersih = dikira − float, tidak berubah
  assert.equal(L.baris[0].kaedah, 'QR');
  assert.deepEqual(butiran, [{bil: 1, kend: 'Myvi WUR 232', rm: 20, dari: 'Tunai', ke: 'QR / eWallet'}]);
  assert.equal(L0.tunai, 55); assert.equal(L0.baris[0].kaedah, 'CASH');   // laporan asal tidak diubah
  assert.deepEqual(angkaLaporan(L), {tunai: 35, qr: 50, kad: 0, tf: 0, bop: 145, beza: 0});
});

test('pindaKaedahLaporan: kaedah sama diabaikan, baris tiada / kaedah salah ditolak', () => {
  assert.equal(pindaKaedahLaporan(L0, [{bil: 2, ke: 'QR / eWallet'}]).butiran.length, 0);
  assert.throws(() => pindaKaedahLaporan(L0, [{bil: 9, ke: 'Tunai'}]));
  assert.throws(() => pindaKaedahLaporan(L0, [{bil: 1, ke: 'Cek'}]));
  assert.throws(() => pindaKaedahLaporan({...L0, baris: [{bil: 1, kend: 'X', rm: 0, kaedah: 'FOC / LC'}]}, [{bil: 1, ke: 'Tunai'}]));
});

test('padanOrder: ikut id, atau kenderaan & amaun untuk laporan lama', () => {
  const orders = [
    {id: 'o1', kenderaan: 'Myvi', plat: 'WUR 232', jumlah: 20, bayar: {kaedah: 'Tunai'}},
    {id: 'o2', kenderaan: 'Axia', plat: 'ABC 1', jumlah: 30, bayar: {kaedah: 'QR / eWallet'}},
    {id: 'o3', kenderaan: 'Saga', plat: 'VBX 9', jumlah: 35, bayar: {kaedah: 'Tunai'}},
    {id: 'ob', kenderaan: 'Myvi', plat: 'WUR 232', jumlah: 20, status: 'Batal', bayar: {kaedah: 'Tunai'}}];
  const m = padanOrder(L0, orders);
  assert.equal(m[1].id, 'o1'); assert.equal(m[2].id, 'o2'); assert.equal(m[3].id, 'o3');
});

test('jualanHariDariOrder: ikut kaedah, abaikan batal', () => {
  assert.deepEqual(jualanHariDariOrder([
    {jumlah: 20, bayar: {kaedah: 'QR / eWallet'}}, {jumlah: 35, bayar: {kaedah: 'Tunai'}}, {jumlah: 10, status: 'Batal', bayar: {kaedah: 'Tunai'}}, {jumlah: 5}]),
    {tunai: 35, qr: 20, kad: 0, lain: 0, kereta: 2, amaun: 55});
});
