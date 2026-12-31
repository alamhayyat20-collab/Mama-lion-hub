// Run: node --test punch-auto.test.mjs — punch out automatik 12:00 malam (31 Dis 2026)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
process.env.TZ = 'Asia/Kuala_Lumpur';
const baca = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const url = s => 'data:text/javascript;base64,' + Buffer.from(s).toString('base64');
const pkUrl = url(baca('./pekerja-lib.js').replace(/^import .*paparan-lib\.js[^;]*;$/m, 'const bukaPaparan = () => {};'));
const m = await import(pkUrl);
const lap = await import(url(baca('./laporan-lib.js')
  .replace(/^import .*paparan-lib\.js[^;]*;$/m, '').replace(/^import .*pembetulan-lib\.js[^;]*;$/m, '')
  .replace(/^import .*safari-lib\.js[^;]*;$/m, 'const hariOperasi = () => "2027-01-01";').replace(/'\.\/pekerja-lib\.js[^']*'/, `'${pkUrl}'`)));
const ms = t => Date.parse(t + ':00+08:00');
const p = (t, jenis, c = 'mama-lion', tarikh = t.slice(0, 10)) => ({stafId: 'S1', jenis, cawangan: c, tarikh, masaPeranti: ms(t)});
const esok = {kini: ms('2027-01-01T08:00')};
test('masuk 3 petang tanpa keluar → keluar automatik 12 malam (9 jam), hujung tahun', () => {
  const k = m.jamKerja([p('2026-12-31T15:00', 'masuk')], esok);
  assert.equal(k.minit, 540); assert.equal(k.masihMasuk, false); assert.equal(k.keluar.auto, true); assert.equal(k.keluar.masaPeranti, ms('2027-01-01T00:00')); assert.equal(k.rekod.length, 1);
  assert.equal(m.hariKontrak({'2026-12-31': k.minit}).hari, 1);
});
test('sebelum 12 malam sesi masih berjalan', () => {
  const r = [p('2026-12-31T15:00', 'masuk')];
  assert.equal(m.jamKerja(r, {kini: ms('2026-12-31T23:59')}).masihMasuk, true); assert.equal(m.jamKerja(r, {kini: ms('2027-01-01T00:00')}).masihMasuk, false);
});
test('punch keluar manual dihormati; tarikh sebelum 31 Dis 2026 tidak berubah', () => {
  assert.equal(m.jamKerja([p('2026-12-31T09:00', 'masuk'), p('2026-12-31T18:00', 'keluar')], esok).minit, 540);
  const l = m.jamKerja([p('2026-12-30T15:00', 'masuk')], esok); assert.equal(l.minit, 0); assert.equal(l.masihMasuk, true);
});
test('keluar 00:10 dari apps lama (tarikh esok) tidak menjejaskan mana-mana hari', () => {
  assert.equal(m.jamKerja([p('2026-12-31T15:00', 'masuk')], esok).minit, 540);
  assert.equal(m.jamKerja([p('2027-01-01T00:10', 'keluar')], esok).minit, 0);
});
test('pindah cawangan: ML 9–3, LK 3–12, tiada kiraan berganda', () => {
  const k = m.jamKerja([p('2026-12-31T09:00', 'masuk'), p('2026-12-31T15:00', 'masuk', 'lion-king')], esok);
  assert.equal(k.minit, 900); assert.deepEqual(k.pasangan.map(x => [x[0].cawangan, x[2]]), [['mama-lion', 360], ['lion-king', 540]]);
});
test('punch in dua kali di cawangan sama = satu sesi', () => {
  assert.equal(m.jamKerja([p('2026-12-31T15:00', 'masuk'), p('2026-12-31T16:00', 'masuk')], esok).minit, 540);
});
test('part-time dari laci & borang PT', () => {
  const staf = [{id: 'S1', nama: 'A', jenisPekerja: 'parttime', kadarJamPT: 10, kaedahBayar: 'harian'}];
  const L = (c, kehadiran, pinda = []) => lap.kiraLaporan({tarikh: '2026-12-31', c, orders: [], staf, kehadiran, pinda}).bayaran.reduce((t, b) => t + b.amaun, 0);
  const satu = [p('2026-12-31T18:00', 'masuk')], dua = [p('2026-12-31T18:00', 'masuk'), p('2026-12-31T21:00', 'masuk', 'lion-king')];
  const asal = Date.now; Date.now = () => esok.kini;
  try{
    assert.equal(L('mama-lion', satu), 60); assert.equal(L('lion-king', satu), 0);
    assert.equal(L('mama-lion', dua), 30); assert.equal(L('lion-king', dua), 30);
    const pd = [{stafId: 'S1', tarikh: '2026-12-31', minit: 240}]; assert.equal(L('mama-lion', dua, pd) + L('lion-king', dua, pd), 40);
    Date.now = () => ms('2026-12-31T23:00'); assert.equal(L('mama-lion', satu), 50);
    Date.now = () => esok.kini;
    assert.equal(lap.hariPT(satu)[0].jam, 6); assert.match(lap.hariPT(satu)[0].keluar, /auto/); assert.equal(lap.hariPT(satu, {'2026-12-31__S1': {minit: 240}})[0].jam, 4);
  } finally { Date.now = asal; }
});
test('butang TAMAT SYIF: hanya syif yang tamat sebelum 12 malam', () => {
  const S = k => m.SYIF_ROSTER.find(x => x.kod === k), jam9 = ms('2026-12-31T09:00'), jam15 = ms('2026-12-31T15:00');
  assert.equal(m.bolehTamatSyif(S('9-6'), jam9), true);
  for(const k of ['3-12', '9-12', 'SPLIT']) assert.equal(m.bolehTamatSyif(S(k), jam9), false);
  assert.equal(m.bolehTamatSyif(undefined, jam9), true); assert.equal(m.bolehTamatSyif(undefined, jam15), false);
});
test('syif pagi: tamat 6 petang = 9 jam; terlupa → automatik 12 malam', () => {
  const a = m.jamKerja([p('2026-12-31T09:00', 'masuk'), p('2026-12-31T18:00', 'keluar')], esok); assert.equal(a.minit, 540); assert.ok(!a.keluar.auto);
  assert.equal(m.jamKerja([p('2026-12-31T09:00', 'masuk')], esok).keluar.auto, true);
});
test('OT automatik syif pagi: 9–6 tamat 9 malam = 3 jam', () => {
  const S = k => m.SYIF_ROSTER.find(x => x.kod === k), T = '2027-01-05', kini = {kini: ms('2027-01-06T08:00')};
  const O = (l, sy = S('9-6'), pd) => m.otAutomatik(T, m.jamKerja(l, kini), sy, pd), q = (j, jenis) => p(`${T}T${j}`, jenis);
  assert.equal(O([q('09:00', 'masuk'), q('21:00', 'keluar')]), 180);
  assert.equal(O([q('09:00', 'masuk'), q('18:00', 'keluar')]), 0); assert.equal(O([q('09:00', 'masuk'), q('17:00', 'keluar')]), 0);
  assert.equal(O([q('09:00', 'masuk')]), 0);                                                   // terlupa → automatik 12 malam, tiada OT
  assert.equal(O([q('09:00', 'masuk')], S('9-6'), {minit: 720}), 180);                          // dipinda pengurus kepada 12 jam
  assert.equal(O([q('15:00', 'masuk'), q('23:00', 'keluar')], S('3-12')), 0);
  assert.equal(O([q('09:00', 'masuk'), q('21:00', 'keluar')], null), 180); assert.equal(O([q('15:00', 'masuk'), q('21:00', 'keluar')], null), 0);
  assert.equal(O([q('09:00', 'masuk'), q('18:00', 'keluar'), q('19:00', 'masuk'), q('22:00', 'keluar')]), 180);
  assert.equal(m.otAutomatik('2026-12-31', m.jamKerja([p('2026-12-31T09:00', 'masuk'), p('2026-12-31T21:00', 'keluar')], kini), S('9-6')), 0);
});
test('jam harian semasa tutup kaunter: 4 jam = 4 jam sahaja, OT & yang masih bekerja', () => {
  const T = '2027-01-05', q = (id, j, jenis) => ({...p(`${T}T${j}`, jenis), stafId: id}), staf = ['A', 'B', 'C', 'D'].map(id => ({id, idStaf: id, nama: id}));
  const asal = Date.now; Date.now = () => ms(`${T}T23:30`);
  try{
    const J = m.jamHarian({tarikh: T, staf, tetapan: {syif: m.SYIF_ROSTER}, syifStaf: {A: '9-6', B: '9-6', C: '3-12', D: '9-6'},
      kehadiran: [q('A', '09:00', 'masuk'), q('A', '13:00', 'keluar'), q('B', '09:00', 'masuk'), q('B', '21:00', 'keluar'), q('C', '17:30', 'masuk')]});
    assert.deepEqual(J.map(x => [x.stafId, x.biasa, x.ot, x.semasa, x.belumTamat]), [['A', 240, 0, false, false], ['B', 480, 180, false, false], ['C', 360, 0, true, false]]);
    assert.ok(!JSON.stringify(J).match(/kadar|rm/i));
  } finally { Date.now = asal; }
});
