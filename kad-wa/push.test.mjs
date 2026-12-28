// Ujian notifikasi push Lion Members (Firestore & FCM palsu)
import test from 'node:test';
import assert from 'node:assert/strict';
import { bacaTetapanPush, statusPush, daftarPush, binaPush, jalanPush, FCM_SAH } from './push.js';
import { binaHttp, lepasHad } from './server.js';

function palsu(awal = {}){
  const data = structuredClone(awal); let kunciTx = Promise.resolve();
  const gabung = (p, d, merge) => { data[p] = merge ? {...(data[p] || {}), ...structuredClone(d)} : structuredClone(d); };
  const rujuk = path => ({id: path.split('/').at(-1), path,
    get: async () => ({id: path.split('/').at(-1), ref: rujuk(path), exists: path in data, data: () => structuredClone(data[path])}),
    set: async (d, o) => gabung(path, d, o?.merge),
    collection: n => koleksi(`${path}/${n}`)});
  const koleksi = (col, f = [], susun = null, had = Infinity) => ({
    doc: id => rujuk(`${col}/${id}`),
    where: (m, op, n) => koleksi(col, [...f, v => op === '>=' ? v[m] >= n : op === '>' ? v[m] > n : v[m] === n], susun, had),
    orderBy: (m, arah = 'asc') => koleksi(col, f, {m, arah}, had),
    limit: n => koleksi(col, f, susun, n),
    get: async () => {
      let l = Object.entries(data).filter(([k]) => k.startsWith(col + '/') && !k.slice(col.length + 1).includes('/')).filter(([, v]) => f.every(g => g(v)));
      if(susun) l.sort(([, a], [, b]) => (a[susun.m] - b[susun.m]) * (susun.arah === 'desc' ? -1 : 1));
      const docs = l.slice(0, had).map(([k, v]) => ({id: k.slice(col.length + 1), ref: rujuk(k), data: () => structuredClone(v)}));
      return {docs, empty: !docs.length};
    }
  });
  return {data, collection: n => koleksi(n), getAll: (...r) => Promise.all(r.map(x => x.get())),
    runTransaction: fn => (kunciTx = kunciTx.then(() => fn({get: r => r.get(), set: (r, d, o) => gabung(r.path, d, o?.merge)})))};
}
const MIN = 60e3, KINI = Date.parse('2026-12-28T10:00:00Z');
const TOK = 'TOKENaaaaaaaaaaaaaaaaaaa', FCM = 'fcmTOKEN:abc-def_1234567890';
const TP = bacaTetapanPush({PUSH_AKTIF: 'ya', PUSH_MULA: '2026-12-28T00:00:00Z', PUSH_VAPID: 'BPUB', PUSH_URL: 'https://kad-wa.example/'});
const senyap = {info(){}, warn(){}, error(){}};
const fcmPalsu = (gagal = null) => { const h = []; return {h, hantar: async (t, m) => { if(gagal?.(t)) throw {code: gagal(t)}; h.push({t, m}); }}; };
const ahli = (o = {}) => ({kod: 'SM-1', telefon: '60123456789', cop: [{}, {}, {}], freeWash: [], dikemaskini: KINI - 2 * MIN, ...o});

test('tetapan: lalai tidak; status awam kosong bila tidak', () => {
  const t = bacaTetapanPush({});
  assert.equal(t.mod, 'tidak'); assert.deepEqual(statusPush(t), {pushMod: 'tidak', pushVapid: '', pushUrl: ''});
  assert.equal(TP.url, 'https://kad-wa.example');
  assert.deepEqual(statusPush(TP), {pushMod: 'ya', pushVapid: 'BPUB', pushUrl: 'https://kad-wa.example'});
  assert.deepEqual(bacaTetapanPush({PUSH_AKTIF: 'perintis', PUSH_TELEFON: '+60 12-345 6789, 60199999999'}).telefon, ['60123456789', '60199999999']);
  assert.ok(FCM_SAH.test(FCM)); assert.ok(!FCM_SAH.test('a b<script>'));
});

test('daftar: tolak bila mati / data salah / kad tiada; simpan & had 3 peranti; buang', async () => {
  const db = palsu({[`ahli/${TOK}`]: ahli()});
  assert.equal((await daftarPush(db, {k: TOK, fcm: FCM}, bacaTetapanPush({}))).kod, 503);
  assert.equal((await daftarPush(db, {k: 'x', fcm: FCM}, TP)).kod, 400);
  assert.equal((await daftarPush(db, {k: 'TOKENbbbbbbbbbbbbbbbbbbb', fcm: FCM}, TP)).kod, 404);
  for(let i = 0; i < 5; i++) assert.equal((await daftarPush(db, {k: TOK, fcm: FCM + i}, TP, KINI + i)).kod, 200);
  let p = db.data[`ahli_push/${TOK}`].peranti;
  assert.equal(Object.keys(p).length, 3);
  assert.deepEqual(Object.values(p).map(x => x.fcm).sort(), [FCM + 2, FCM + 3, FCM + 4]);
  await daftarPush(db, {k: TOK, fcm: FCM + 4, buang: true}, TP);
  assert.equal(Object.keys(db.data[`ahli_push/${TOK}`].peranti).length, 2);
  assert.equal(db.data[`ahli/${TOK}`].peranti, undefined, 'dokumen ahli tidak disentuh');
});

test('binaPush: cop biasa, dapat Free Wash, tebus Free Wash', () => {
  const s = {id: 'o9', cawangan: 'mama-lion', plat: 'VAB1234', jumlah: 25, cop: true};
  assert.deepEqual(binaPush(ahli(), s), {tajuk: '⭐ Cop 3/10 diterima — Mama Lion', isi: 'VAB1234 · RM25. 2 cop lagi untuk Free Wash.'});
  assert.match(binaPush(ahli({cop: [{}, {}, {}, {}, {}, {}]}), s).isi, /4 cop lagi/);
  const fw = binaPush(ahli({freeWash: [{dariOrder: 'o9', sebab: 'Cop ke-5'}]}), s);
  assert.equal(fw.tajuk, '🎉 Tahniah! Anda dapat 1 Free Wash'); assert.match(fw.isi, /^Cop ke-5 di Mama Lion/);
  assert.equal(binaPush(ahli(), {...s, cop: false, freeWash: true, cawangan: 'lion-king'}).tajuk, '🎁 Free Wash digunakan');
});

test('jalanPush: hantar cop terkini sekali sahaja; buang token mati; perintis tapis telefon', async () => {
  const awal = {
    [`ahli/${TOK}`]: ahli(),
    [`ahli/${TOK}/sejarah/o1`]: {cawangan: 'mama-lion', plat: 'VAB1', jumlah: 20, cop: true, masa: KINI - 30 * MIN},
    [`ahli/${TOK}/sejarah/o2`]: {cawangan: 'mama-lion', plat: 'VAB1', jumlah: 25, cop: true, masa: KINI - MIN},
    [`ahli_push/${TOK}`]: {peranti: {a: {fcm: 'baik', masa: 1}, b: {fcm: 'mati', masa: 2}}, akhir: KINI - 60 * MIN},
    'ahli/TOKENtiadapushaaaaaaaa': ahli({telefon: '60111111111'})
  };
  const db = palsu(awal), f = fcmPalsu(t => t === 'mati' ? 'messaging/registration-token-not-registered' : null);
  const r = await jalanPush(db, {fcm: f, tp: TP, kini: KINI, log: senyap});
  assert.equal(r.pushDihantar, 1); assert.equal(r.pushDibuang, 1);
  assert.equal(f.h[0].t, 'baik'); assert.equal(f.h[0].m.tag, 'cop-o2'); assert.match(f.h[0].m.isi, /RM25/);
  assert.deepEqual(Object.keys(db.data[`ahli_push/${TOK}`].peranti), ['a']);
  assert.equal(db.data[`ahli_push/${TOK}`].akhir, KINI - MIN);
  // pusingan kedua: tiada sejarah baharu → tiada mesej
  const r2 = await jalanPush(db, {fcm: f, tp: TP, kini: KINI + 2 * MIN, log: senyap});
  assert.equal(r2.pushDihantar, 0); assert.equal(f.h.length, 1);
  // perintis: telefon lain dilangkau
  const db3 = palsu(awal), f3 = fcmPalsu();
  const r3 = await jalanPush(db3, {fcm: f3, tp: {...TP, mod: 'perintis', telefon: ['60199999999']}, kini: KINI, log: senyap});
  assert.equal(r3.pushDilangkau, 1); assert.equal(f3.h.length, 0);
  // mati → tiada apa dibuat
  assert.deepEqual(await jalanPush(db3, {fcm: f3, tp: bacaTetapanPush({}), kini: KINI}), {push: 'mati'});
});

test('HTTP /push/daftar: CORS asal sahaja, OPTIONS, had kadar', async () => {
  const db = palsu({[`ahli/${TOK}`]: ahli()});
  const env = {PUSH_AKTIF: 'ya', PUSH_MULA: '2026-12-28T00:00:00Z'};
  const srv = binaHttp(db, {kunci: 'k'.repeat(40), wa: {}, env, log: senyap}).listen(0);
  const u = `http://127.0.0.1:${srv.address().port}/push/daftar`, ASAL = 'https://alamhayyat20-collab.github.io';
  try{
    assert.equal((await fetch(u, {method: 'POST', headers: {origin: 'https://jahat.example'}, body: '{}'})).status, 403);
    const o = await fetch(u, {method: 'OPTIONS', headers: {origin: ASAL}});
    assert.equal(o.status, 204); assert.equal(o.headers.get('access-control-allow-origin'), ASAL);
    const r = await fetch(u, {method: 'POST', headers: {origin: ASAL, 'content-type': 'application/json'}, body: JSON.stringify({k: TOK, fcm: FCM})});
    assert.equal(r.status, 200); assert.ok(db.data[`ahli_push/${TOK}`]);
  } finally { srv.close(); }
  for(let i = 0; i < 20; i++) assert.ok(lepasHad('1.2.3.4', KINI));
  assert.ok(!lepasHad('1.2.3.4', KINI)); assert.ok(lepasHad('1.2.3.4', KINI + 61e3));
});
