// Ujian T8: status "🤖 Kad automatik" & butang manual jadi sandaran (27 Dis 2026)
import test from 'node:test';
import assert from 'node:assert/strict';
import { KAD_WA, terapKadWa, menungguAuto, statusKad, SAH_AUTO } from './pelanggan-lib.js';

const kini = Date.now(), MULA = kini - 3 * 3600e3;
const ahli = (x = {}) => ({nama: 'Ali', kod: 'SM-1', telefon: '60121234567', daftarOleh: 'Ina (mama-lion)', daftarMasa: kini - 600e3, ...x});

test('tanpa tetapan_ahli/kadWa (atau aktif false): tiada perubahan — kad "belum"', () => {
  terapKadWa(undefined);
  assert.equal(KAD_WA.aktif, false);
  assert.equal(menungguAuto(ahli()), false);
  assert.equal(statusKad(ahli()).id, 'belum');
  terapKadWa({aktif: false, mula: MULA});
  assert.equal(statusKad(ahli()).id, 'belum');
});

test('aktif: ahli baharu layak → 🤖 auto, bukan dalam senarai belum', () => {
  terapKadWa({aktif: true, mula: MULA, tetingkapJam: 24});
  const s = statusKad(ahli());
  assert.equal(s.id, 'auto'); assert.equal(s.belum, false);
  assert.match(SAH_AUTO(ahli()), /AUTOMATIK/);
});

test('aktif: tidak layak automatik → kekal belum (staf hantar)', () => {
  terapKadWa({aktif: true, mula: MULA, tetingkapJam: 24});
  assert.equal(statusKad(ahli({daftarMasa: MULA - 1})).id, 'belum');                 // sebelum MULA
  assert.equal(statusKad(ahli({daftarMasa: kini - 25 * 3600e3, })).id, 'belum');    // luar tetingkap
  assert.equal(statusKad(ahli({setujuWA: false})).id, 'belum');                      // tolak WhatsApp
  assert.equal(statusKad(ahli({persetujuan: {wa: false}})).id, 'belum');
  assert.equal(statusKad(ahli({telefon: '0123'})).id, 'tiadatel');
});

test('waAuto: menghantar / cuba-lagi = auto; gagal = belum dengan amaran', () => {
  terapKadWa({aktif: true, mula: MULA});
  assert.equal(statusKad(ahli({waAuto: {status: 'menghantar'}})).id, 'auto');
  assert.equal(statusKad(ahli({waAuto: {status: 'cuba-lagi'}})).id, 'auto');
  const g = statusKad(ahli({waAuto: {status: 'gagal', sebab: '131026 tiada WhatsApp'}}));
  assert.equal(g.id, 'belum'); assert.equal(g.belum, true); assert.match(g.label, /131026/);
  terapKadWa({aktif: false});
  assert.equal(statusKad(ahli({waAuto: {status: 'menghantar'}})).id, 'auto');   // sedang dihantar walaupun baru dimatikan
});

test('daftar sendiri: ikut daftarSendiri; kad sudah dihantar tidak terjejas', () => {
  terapKadWa({aktif: true, mula: MULA, daftarSendiri: false});
  assert.equal(statusKad(ahli({daftarOleh: 'pelanggan'})).id, 'sendiri');
  terapKadWa({aktif: true, mula: MULA});
  assert.equal(statusKad(ahli({daftarOleh: 'pelanggan'})).id, 'auto');
  assert.equal(statusKad(ahli({kadDihantar: {masa: kini, cara: 'api', status: 'sampai'}})).id, 'sampai');
  terapKadWa(undefined);
});
