// Run: node --test parol-lib.test.mjs  (fungsi tulen Lion Parol; tanpa Firebase)
import { test } from 'node:test';
import assert from 'node:assert/strict';
const src = (await import('node:fs')).readFileSync(new URL('./parol-lib.js', import.meta.url), 'utf8').replace(/^import .*firebase-firestore\.js';$/m, '');
const m = await import('data:text/javascript,' + encodeURIComponent(src));
test('masa global mesti dua masa sah yang berbeza', () => {
  assert.equal(m.masaSah(['07:00', '19:00']), true);
  for(const x of [['07:00'], ['07:00', '07:00'], ['7:00', '19:00'], ['24:00', '19:00'], 'x']) assert.equal(m.masaSah(x), false);
});
test('sebab wajib sekurang-kurangnya 5 aksara', () => {
  assert.equal(m.sebabSah('tukar giliran'), true);
  for(const x of ['', '   abc  ', null]) assert.equal(m.sebabSah(x), false);
});
test('slot paling hampir ikut masa semasa (termasuk lepas tengah malam)', () => {
  const pada = (h, min) => { const d = new Date(2026, 11, 10, h, min); return d; };
  assert.equal(m.slotHampir(['07:00', '19:00'], pada(6, 40)), 0);
  assert.equal(m.slotHampir(['07:00', '19:00'], pada(18, 50)), 1);
  assert.equal(m.slotHampir(['07:00', '19:00'], pada(0, 30)), 1);
  assert.equal(m.slotHampir(['07:00', '19:00'], pada(12, 59)), 0);
});
test('maksimum dua CHECKERS & hash gambar konsisten', async () => {
  assert.equal(m.MAKS_CHECKERS, 2);
  assert.equal(await m.hashTeks('abc'), await m.hashTeks('abc'));
  assert.notEqual(await m.hashTeks('abc'), await m.hashTeks('abd'));
});
test('gred A–D ikut julat diluluskan', () => {
  assert.deepEqual([100, 90, 89, 75, 74, 60, 59, 0].map(x => m.gred(x).g), ['A', 'A', 'B', 'B', 'C', 'C', 'D', 'D']);
});
test('markah = purata 7 kriteria, semua wajib 0–100', () => {
  const k = Object.fromEntries(m.KRITERIA.map(([x]) => [x, 80]));
  assert.equal(m.purataMarkah(k), 80);
  assert.equal(m.purataMarkah({...k, sikap: 101}), null);
  assert.equal(m.purataMarkah({...k, sikap: NaN}), null);
});
test('baki lesen dalam hari', () => {
  assert.equal(m.bakiLesen('2026-12-20', '2026-12-10'), 10);
  assert.equal(m.bakiLesen('2026-12-01', '2026-12-10'), -9);
  assert.equal(m.bakiLesen('', '2026-12-10'), null);
});
test('queue tanpa RM / nama / telefon; batal & latihan dikecualikan', () => {
  const q = m.ringkasQueue([{status: 'Menunggu', plat: 'a1', nama: 'X', telefon: '012', jumlah: 50}, {status: 'Cuci'}, {status: 'QC'}, {status: 'Siap'}, {status: 'Selesai'}, {status: 'Batal'}, {status: 'Menunggu', latihan: true}]);
  assert.deepEqual([q.menunggu, q.diproses, q.siapBelumBayar, q.siapDibayar, q.daftar], [1, 2, 1, 1, 5]);
  assert.equal(JSON.stringify(q).includes('012') || JSON.stringify(q).includes('"X"') || JSON.stringify(q).includes('50'), false);
  assert.equal(q.plat[0].plat, 'A1');
});
