// Ujian logik 📊 Dashboard Safari Members (dikongsi kaunter & MCP). node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { ringkasanAhli, senaraiHampirFW, copKad, lawatanTerakhir, sorokTel, hariOp } from './ringkasan-ahli.js';

const H = 864e5;
const KINI = Date.parse('2026-12-21T12:00:00Z');   // 20:00 MYT, hari operasi 2026-12-21
const cop = n => Array.from({length: n}, (_, i) => ({t: KINI - (i + 1) * H, c: 'mama-lion'}));
const L = [
  // ahli baharu hari ini, kad belum dihantar, belum lewat 2 jam
  {id: 'a1', nama: 'Ali', telefon: '60121111111', daftarOleh: 'Siti', daftarMasa: KINI - 3600e3, cawanganUtama: 'mama-lion'},
  // baharu 3 hari lalu, kad belum dihantar & lewat; 4 cop → hampir Free Wash
  {id: 'a2', nama: 'Bala', telefon: '60122222222', plat: ['VAB1234'], daftarOleh: 'Siti', daftarMasa: KINI - 3 * H, cawanganUtama: 'mama-lion', cop: cop(4), lawatan: [{t: KINI - H, rm: 30}]},
  // Lion King, kad sudah dihantar, 9 cop (hampir FW ke-10), senyap 45 hari
  {id: 'a3', nama: 'Chong', telefon: '60123333333', daftarOleh: 'Kaunter', daftarMasa: KINI - 200 * H, cawanganUtama: 'lion-king', kadDihantar: {masa: 1},
    cop: Array.from({length: 9}, () => ({t: KINI - 45 * H})), lawatan: [{t: KINI - 45 * H}]},
  // rekod lama MONZ tanpa cawangan, tiada lawatan; Free Wash ditebus di Lion King bulan ini + satu sedia
  {id: 'a4', nama: 'Devi', telefon: '60124444444', daftarOleh: 'import', daftarMasa: KINI - 100 * H, sumber: 'monz',
    freeWash: [{guna: {t: KINI - 2 * H, c: 'lion-king'}, tamat: KINI + H}, {guna: null, tamat: KINI + 10 * H}]},
  // daftar sendiri (tidak dikira kad belum dihantar), senyap 90 hari
  {id: 'a5', nama: 'Eva', telefon: '60125555555', daftarOleh: 'pelanggan', daftarMasa: KINI - 120 * H, cawanganUtama: 'lion-king', lawatan: [{t: KINI - 90 * H}], kadAktif: true},
  // cop luput (lebih 12 bulan) tidak dikira; Free Wash ditebus bulan lepas tidak dikira
  {id: 'a6', nama: 'Fuad', telefon: '0123', daftarOleh: 'Siti', daftarMasa: KINI - 400 * H, cawanganUtama: 'mama-lion',
    cop: Array.from({length: 4}, () => ({t: KINI - 400 * H})), freeWash: [{guna: {t: Date.parse('2026-11-20T05:00:00Z'), c: 'mama-lion'}, tamat: KINI + H}]},
  {id: 'x', latihan: true, nama: 'Latihan', daftarMasa: KINI, daftarOleh: 'Siti', telefon: '60126666666'}
];

test('hariOp: 00:00–03:59 MYT = hari sebelumnya', () => {
  assert.equal(hariOp(Date.parse('2026-12-21T19:30:00Z')), '2026-12-21');   // 03:30 MYT 22 Dis
  assert.equal(hariOp(Date.parse('2026-12-21T20:30:00Z')), '2026-12-22');   // 04:30 MYT 22 Dis
});

test('copKad & lawatanTerakhir', () => {
  assert.deepEqual(copKad(L[1], {}, KINI), {bil: 4, seterusnya: 5, lagi: 1});
  assert.equal(copKad(L[2], {}, KINI).lagi, 1);
  assert.equal(copKad(L[5], {}, KINI).bil, 0);
  assert.equal(copKad({cop: cop(2)}, {saiz: 8, ganjaranPada: [3, 8]}, KINI).seterusnya, 3);
  assert.equal(lawatanTerakhir(L[3]), KINI - 2 * H);
  assert.equal(lawatanTerakhir(L[0]), null);
});

test('ringkasanAhli: jumlah & pecahan ikut cawangan', () => {
  const r = ringkasanAhli(L, {kini: KINI});
  assert.equal(r.hariOperasi, '2026-12-21'); assert.equal(r.bulan, '2026-12');
  const J = r.jumlah;
  assert.equal(J.ahli, 6);   // latihan diabaikan
  assert.equal(J.baharuHariIni, 1); assert.equal(J.baharu7Hari, 2); assert.equal(J.baharuBulanIni, 2);
  assert.equal(J.kadBelumDihantar, 3);   // a1, a2, a4 (a5 daftar sendiri, a6 telefon tidak sah, a3 sudah)
  assert.equal(J.kadBelumBaharu7Hari, 2); assert.equal(J.kadBelumLewat2Jam, 1);
  assert.equal(J.rekodLamaMONZ, 1);
  assert.equal(J.aktif30Hari, 2);   // a2 (lawatan semalam), a4 (Free Wash ditebus 2 hari lalu)
  assert.equal(J.senyap31hingga60Hari, 2); assert.equal(J.senyapLebih60Hari, 1);   // a3 45 hari & a6 (Free Wash ditebus 20 Nov); a5 90 hari
  assert.equal(J.tiadaRekodLawatan, 1);   // a1
  assert.equal(J.hampirFreeWash, 2); assert.equal(J.freeWashBelumTebus, 1);
  assert.equal(J.kadAktif, 5);   // semua kecuali a1 (tiada servis / cop)
  const [ml, lk, tiada] = r.ikutCawangan;
  assert.deepEqual([ml.ahli, lk.ahli, tiada.ahli], [3, 2, 1]);
  assert.deepEqual([ml.kadBelumDihantar, lk.kadBelumDihantar, tiada.kadBelumDihantar], [2, 0, 1]);
  assert.deepEqual(r.freeWashDitebusBulanIni, {'Mama Lion': 0, 'Lion King': 1, 'Lain / tidak direkod': 0, jumlah: 1});
  const s = JSON.stringify(r); for(const x of ['Ali', 'Bala', '60121111111', 'VAB1234', 'a2']) assert.ok(!s.includes(`"${x}"`) && !s.includes(x + '"'), x);
});

test('senaraiHampirFW: tapis cawangan (termasuk tanpa cawangan), telefon disorok, terbaru dahulu', () => {
  const ml = senaraiHampirFW(L, {kini: KINI, cawangan: 'mama-lion'});
  assert.deepEqual(ml.map(x => x.id), ['a2']);
  assert.equal(ml[0].telefon, '012-2xx xx22'); assert.equal(ml[0].cop, 4); assert.equal(ml[0].keFreeWash, 5);
  const semua = senaraiHampirFW(L, {kini: KINI});
  assert.deepEqual(semua.map(x => x.id), ['a2', 'a3']);
  assert.ok(!JSON.stringify(semua).includes('60122222222'));
});

test('sorokTel', () => { assert.equal(sorokTel('60123456789'), '012-3xx xx89'); assert.equal(sorokTel(''), ''); });
