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
test('pro-rata jam (13 Dis 2026): minit ÷ jam sehari, maks 1 hari', () => {
  const r = m.hariKontrak({'2026-12-01': 480, '2026-12-02': 420, '2026-12-03': 600, '2026-12-04': 239, '2026-12-05': 0}, {prorata: true, jamSehari: 8});
  assert.equal(r.hari, 1 + 0.88 + 1 + 0.5); assert.equal(r.penuh, 2); assert.equal(r.separuh, 2); assert.deepEqual(r.tiadaKeluar, ['2026-12-05']);
});
test('bahagian dapur dibahagi sama rata', () => {
  assert.equal(m.bahagianDapur({amaun: 100, peserta: ['a', 'b', 'c']}), 33.33); assert.equal(m.bahagianDapur({amaun: 50, peserta: []}), 0);
  assert.equal(m.idDapurSah('D1', 'S1'), 'D1__S1');
});
test('lampiran harian slip: jumlah jam & hari dibayar', () => {
  const h = m.htmlLampiranHarian({harian: [{t: '2026-12-01', m: 1, k: 2, min: 480, h: 1}, {t: '2026-12-02', m: 1, k: 0, min: 0, h: 0, lw: 30, pd: true}]});
  assert.match(h, /Lampiran kehadiran harian/); assert.match(h, /16j 00m|8j 00m/); assert.match(h, /tiada punch keluar/); assert.match(h, /lewat 30 min/); assert.match(h, /jam dipinda/);
  assert.equal(m.htmlLampiranHarian({}), '');
  assert.match(m.htmlSlipGaji({bulan: '2026-12', nama: 'A', baris: [], harian: [{t: '2026-12-01', m: 1, k: 2, min: 480}]}), /Lampiran kehadiran harian/);
});
test('senarai advance dalam slip & peratus potongan (14 Dis 2026)', () => {
  const h = m.htmlSenaraiAdvance({advanceL: [{t: '2026-12-03', a: 50, s: 'apps', p: 'TEL-ABC123', oleh: 'Datin'}, {t: '2026-12-10', a: 30, s: 'manual', ket: 'petty cash'}]});
  assert.match(h, /Dimohon sendiri di apps/); assert.match(h, /TEL-ABC123/); assert.match(h, /RM80\.00/); assert.match(h, /Rekod Akaun: petty cash/);
  assert.equal(m.htmlSenaraiAdvance({}), '');
  assert.equal(m.peratusPotongan(600, 1000), 60); assert.equal(m.peratusPotongan(0, 0), 0); assert.equal(m.peratusPotongan(50, 0), 100);
});
test('gaji ikut jam (31 Dis 2026): RM1,700 ÷ 30 ÷ 8, bundar pada jumlah sahaja', () => {
  const k = m.kadarSejamTepat(1700); assert.equal(Math.round(k * 1e4) / 1e4, 7.0833);
  assert.equal(m.asasIkutJam(480, k), 56.67); assert.equal(m.asasIkutJam(300, k), 35.42);
  assert.equal(m.asasIkutJam(26 * 480, k), 1473.33); assert.equal(m.asasIkutJam(30 * 480, k), 1700);
  assert.equal(m.minitDibayar(900), 480); assert.equal(m.minitDibayar(-5), 0);
  assert.equal(m.obbIkutJam({}, '2026-12'), false); assert.equal(m.obbIkutJam({}, '2027-01'), true); assert.equal(m.obbIkutJam({jamMula: '2026-12'}, '2026-12'), true);
});
test('Fail Pekerja: carian nama / No. IC / ID & dokumen kurang', () => {
  const L = [{idStaf: 'ML001', nama: 'Ahmad Bin Ali', info: {ic: '900101-06-5555'}}, {idStaf: 'LK002', nama: 'Siti Aminah', aktif: false, info: {ic: '880202065123'}}, {nama: 'Tanpa IC', info: {}}];
  const C = t => m.cariPekerja(L, t).map(x => x.nama);
  assert.deepEqual(C('ali ahmad'), ['Ahmad Bin Ali']); assert.deepEqual(C('900101065555'), ['Ahmad Bin Ali']); assert.deepEqual(C('900101-06-55'), ['Ahmad Bin Ali']);
  assert.deepEqual(C('880202-06'), ['Siti Aminah']); assert.deepEqual(C('lk002'), ['Siti Aminah']); assert.equal(C('').length, 3); assert.deepEqual(C('zzz'), []);
  assert.deepEqual(m.dokumenKurang([{kategori: 'ic'}], 'obb'), ['lesen']); assert.deepEqual(m.dokumenKurang([{}], 'tetap'), ['ic']); assert.equal(m.katDokumen({}), 'lain');
});
