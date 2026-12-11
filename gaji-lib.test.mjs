// Run: node --test gaji-lib.test.mjs  (kiraan hari Kontrak OBB dalam pekerja-lib; tanpa Firebase)
import { test } from 'node:test';
import assert from 'node:assert/strict';
const src = (await import('node:fs')).readFileSync(new URL('./pekerja-lib.js', import.meta.url), 'utf8').replace(/^import .*paparan-lib\.js[^;]*;$/m, 'const bukaPaparan = () => {};');
const m = await import('data:text/javascript,' + encodeURIComponent(src));
test('hari penuh, separuh hari & tiada punch keluar', () => {
  const r = m.hariKontrak({'2026-12-01': 480, '2026-12-02': 200, '2026-12-03': 240, '2026-12-04': 0}, {jamPenuh: 4});
  assert.equal(r.hari, 2.5); assert.equal(r.penuh, 2); assert.equal(r.separuh, 1); assert.deepEqual(r.tiadaKeluar, ['2026-12-04']);
});
test('hari selepas tarikh bebas & sebelum tarikh mula tidak dibayar', () => {
  const r = m.hariKontrak({'2026-11-30': 480, '2026-12-01': 480, '2026-12-15': 480, '2026-12-16': 480, '2026-12-17': 480}, {mula: '2026-12-01', tamat: '2026-12-15'});
  assert.equal(r.hari, 2); assert.equal(r.selepasBebas, 2); assert.equal(r.sebelumMula, 1);
});
test('tarikh bebas dikira hari terakhir dibayar', () => {
  assert.equal(m.hariKontrak({'2026-12-15': 480}, {tamat: '2026-12-15'}).hari, 1);
});
test('kadar OT lalai 1.5 × kadar harian ÷ 8', () => {
  assert.equal(m.kadarOTKontrak(80), 15); assert.equal(m.kadarOTKontrak(0), 0);
});
test('kategori pekerja lengkap', () => {
  assert.deepEqual(Object.keys(m.JENIS_PEKERJA).sort(), ['obb', 'parttime', 'pengurusan', 'tetap']);
});
test('claim operasi dibayar bersama gaji tetapi bukan kos gaji', () => {
  const t = m.jumlahGaji([{jenis: '+', amaun: 1000}, {jenis: '+', amaun: 50, kos: 'claim'}, {jenis: '+', amaun: 20}, {jenis: '-', amaun: 30, kos: 'kurang'}, {jenis: '-', amaun: 100}]);
  assert.equal(t.kasar, 1070); assert.equal(t.bersih, 940); assert.equal(t.claimOps, 50); assert.equal(t.kos, 990);
});
test('kategori claim: perubatan = faedah pekerja, lain = operasi', () => {
  assert.equal(m.claimOperasi('Perubatan'), false); assert.equal(m.claimOperasi('Minyak / Tol'), true);
  assert.equal(m.katBelanjaClaim('Minyak / Tol'), 'Pengangkutan & Minyak'); assert.equal(m.katBelanjaClaim('xyz'), 'Lain-lain');
});
