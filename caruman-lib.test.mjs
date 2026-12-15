// Run: node --test caruman-lib.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from './caruman-lib.js';

test('KWSP: 11% / 13% ikut kumpulan RM20, bundar ke ringgit', () => {
  assert.deepEqual(C.kwsp(1500), {p: 165, m: 195});
  assert.deepEqual(C.kwsp(1510), {p: 168, m: 198});   // kumpulan RM1,500.01–1,520
  assert.deepEqual(C.kwsp(15), {p: 3, m: 3});
  assert.deepEqual(C.kwsp(8), {p: 0, m: 0});
  assert.deepEqual(C.kwsp(5050), {p: 561, m: 612});   // > RM5,000: kumpulan RM100 (5,100), majikan 12%
  assert.deepEqual(C.kwsp(1500, {umur: 61}), {p: 0, m: 60});
  assert.deepEqual(C.kwsp(1500, {warganegara: false}), {p: 30, m: 30});
});

test('PERKESO: jadual rasmi Akta 4 (65 kumpulan, siling RM6,000)', () => {
  assert.equal(C.JADUAL_PERKESO.length, 64);
  assert.deepEqual(C.barisPerkeso(1500), [1500, 25.35, 7.25, 10.85, 18.10]);
  assert.deepEqual(C.barisPerkeso(1500.01)[0], 1600);
  assert.deepEqual(C.barisPerkeso(9000)[0], 6000);
  assert.deepEqual(C.barisPerkeso(25)[0], 30);
});

test('SIP / EIS 0.2% ikut kumpulan', () => {
  assert.equal(C.sipSatuPihak(1500), 2.9);
  assert.equal(C.sipSatuPihak(6000), 11.9);
  assert.equal(C.sipSatuPihak(8000), 11.9);
  assert.equal(C.sipSatuPihak(25), 0.05);
  assert.equal(C.sipSatuPihak(250), 0.5);
});

test('umur dari No. IC & kategori PERKESO', () => {
  assert.equal(C.tarikhLahirIC('900115-06-5123'), '1990-01-15');
  assert.equal(C.tarikhLahirIC('650301065123'), '1965-03-01');
  assert.equal(C.umurPada('1965-03-01', '2026-12'), 61);
  const info = {perkeso: 'ya', kwsp: 'ya', ic: '650301-06-5123'};
  const c = C.kiraCaruman([{k: 'asas', jenis: '+', amaun: 1500}], info, {bulan: '2026-12'});
  assert.deepEqual(c.perkeso, {p: 0, m: 18.10});   // Jenis Kedua
  assert.deepEqual(c.sip, {p: 0, m: 0});           // 60+ tiada SIP
  assert.deepEqual(c.kwsp, {p: 0, m: 60});
  assert.equal(c.lindung.p, 10.85);
});

test('gaji caruman: OT dikecualikan KWSP, claim dikecualikan semua', () => {
  const B = [{k: 'asas', jenis: '+', amaun: 1400}, {k: 'ot', jenis: '+', amaun: 100}, {k: 'claim', jenis: '+', amaun: 30, kos: 'claim'}, {k: 'advance', jenis: '-', amaun: 200}];
  assert.deepEqual(C.gajiCaruman(B), {kwsp: 1400, perkeso: 1500});
  const c = C.kiraCaruman(B, {kwsp: 'ya', perkeso: 'ya', ic: '900115-06-5123'}, {bulan: '2026-12'});
  assert.deepEqual(c.kwsp, {p: 154, m: 182});
  assert.deepEqual(c.perkeso, {p: 7.25, m: 25.35});
  assert.deepEqual(c.sip, {p: 2.9, m: 2.9});
  assert.equal(C.jumPekerja(c), 154 + 7.25 + 2.9 + 10.85);
  assert.equal(C.jumMajikanC(c), 182 + 25.35 + 2.9);
});

test('LINDUNG 24 Jam hanya dari Jun 2026', () => {
  const c = C.kiraCaruman([{k: 'asas', jenis: '+', amaun: 1500}], {perkeso: 'ya'}, {bulan: '2026-05'});
  assert.equal(c.lindung.p, 0);
});

test('segarCaruman: tambah baris auto, kekalkan pindaan manual, buang bila tidak berdaftar', () => {
  const B = [{k: 'asas', jenis: '+', amaun: 1500, auto: true}];
  const a = C.segarCaruman(B, {kwsp: 'ya', perkeso: 'ya'}, {bulan: '2026-12'});
  assert.deepEqual(a.baris.map(b => b.k), ['asas', 'kwsp', 'perkeso', 'sip', 'lindung']);
  const ubah = a.baris.map(b => b.k === 'perkeso' ? {...b, amaun: 8, diubah: {dari: 7.25}} : b);
  const b2 = C.segarCaruman(ubah, {kwsp: 'ya', perkeso: 'ya'}, {bulan: '2026-12'});
  assert.equal(b2.baris.find(x => x.k === 'perkeso').amaun, 8);
  assert.equal(b2.caruman.perkeso.p, 8);
  assert.equal(b2.baris.filter(x => x.k === 'kwsp').length, 1);
  const c3 = C.segarCaruman(a.baris, {}, {bulan: '2026-12'});
  assert.deepEqual(c3.baris.map(b => b.k), ['asas']);
  assert.equal(C.jumMajikanC(c3.caruman), 0);
});

test('mod manual guna amaun tetap', () => {
  const c = C.kiraCaruman([{k: 'asas', jenis: '+', amaun: 900}], {carumanMod: 'manual', perkeso: 'ya', perkesoPekerja: 4, perkesoMajikan: 14, kwsp: 'ya', kwspPekerja: 99, kwspMajikan: 117});
  assert.deepEqual(c.perkeso, {p: 4, m: 14});
  assert.deepEqual(c.kwsp, {p: 99, m: 117});
});

test('ringkasan caruman ikut agensi & tarikh akhir', () => {
  const s = C.segarCaruman([{k: 'asas', jenis: '+', amaun: 1500, auto: true}, {k: 'mpcb', label: 'PCB (cukai bulanan)', jenis: '-', amaun: 10}], {kwsp: 'ya', perkeso: 'ya'}, {bulan: '2026-12'});
  const R = C.ringkasCaruman([{baris: s.baris, caruman: s.caruman}]);
  assert.deepEqual(R.KWSP, {p: 165, m: 195, bil: 1});
  assert.equal(R.PERKESO.p, 7.25 + 2.9 + 10.85);
  assert.equal(R.PERKESO.m, 25.35 + 2.9);
  assert.equal(R.LHDN.p, 10);
  assert.equal(C.tarikhAkhirCaruman('2026-12'), '2027-01-15');
});
