// Ujian: notis persetujuan, akuan pelanggan & ahli automatik dari Order Baru (26 Dis 2026)
import test from 'node:test';
import assert from 'node:assert/strict';
import { ahliBaru, rekodAkuan, htmlNotisSetuju, htmlAkuan, htmlTerimaBaik, NOTIS_SETUJU, AKUAN_TEKS, AKUAN_VERSI, AKUAN_RESIT } from './safari-lib.js';

test('ahliBaru dari order: rekod asas persetujuan & WhatsApp', () => {
  const a = ahliBaru({nama: 'Ali', telefon: '60121234567', oleh: 'Ina (mama-lion)', persetujuan: {oleh: 'Ina'}});
  assert.equal(a.persetujuan.asas, 'telefon-order');
  assert.equal(a.persetujuan.oleh, 'Ina');
  assert.equal(a.persetujuan.wa, true);
  assert.equal(a.setujuWA, true);
  assert.equal(a.cop.length, 0); assert.equal(a.jumlahServis, 0);   // syarat rules sahAhliBaru tidak berubah
  const b = ahliBaru({nama: 'Bo', telefon: '60121234568', persetujuan: {oleh: 'Ina', tolakWA: true}});
  assert.equal(b.setujuWA, false); assert.equal(b.persetujuan.wa, false);
});

test('ahliBaru daftar sendiri (Apps Pelanggan) — bentuk lama kekal', () => {
  const a = ahliBaru({nama: 'Cik', telefon: '60121234569'});
  assert.equal('persetujuan' in a, false); assert.equal('setujuWA' in a, false);
  assert.equal(a.daftarOleh, 'pelanggan'); assert.equal(a.setujuPDPA, true);
});

test('rekodAkuan & teks', () => {
  const r = rekodAkuan('Ina');
  assert.equal(r.v, AKUAN_VERSI); assert.equal(r.oleh, 'Ina'); assert.ok(r.masa > 0);
  assert.match(NOTIS_SETUJU, /Lion Members/);
  assert.match(AKUAN_TEKS, /sebelum kenderaan meninggalkan premis/);
  assert.ok(AKUAN_RESIT.ms && AKUAN_RESIT.en);
});

test('blok HTML borang', () => {
  const n = htmlNotisSetuju();
  assert.match(n, /id="oTolakWA"/); assert.match(n, /id="oPromo"/);
  assert.doesNotMatch(htmlNotisSetuju({promo: false}), /oPromo/);
  assert.match(htmlAkuan(), /id="oAkuan"/);
  assert.match(htmlTerimaBaik('pBaik'), /id="pBaik"/);
});
