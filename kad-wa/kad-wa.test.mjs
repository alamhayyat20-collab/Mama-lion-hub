// Ujian Kad WA dengan Firestore palsu & WhatsApp palsu (tiada sambungan ke Firebase atau Meta)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { layak, layakTertunggak, dalamJamHantar, tarikhMY, binaMesej, bersih, kelasRalat, jalan, hantarSatu, terimaStatus, bacaTetapan, senaraiStatus, MINIT } from './hantar.js';
import { binaHttp, tandatanganSah, tandatanganYCloudSah } from './server.js';
import { klienWA } from './wa.js';

const dapat = (o, k) => k.split('.').reduce((v, p) => v?.[p], o);
function palsu(awal){
  const data = structuredClone(awal), log = []; let kunciTx = Promise.resolve();
  const ubah = (path, d) => { const o = data[path]; if(!o) throw new Error('tiada ' + path);
    for(const [k, v] of Object.entries(d)){ const p = k.split('.'); let x = o; for(const s of p.slice(0, -1)) x = x[s] ??= {}; x[p.at(-1)] = v; } };
  const rujuk = (col, id) => ({id, path: `${col}/${id}`,
    get: async () => ({id, exists: `${col}/${id}` in data, data: () => structuredClone(data[`${col}/${id}`])}),
    update: async d => ubah(`${col}/${id}`, d),
    set: async d => { data[`${col}/${id}`] = structuredClone(d); }});
  const koleksi = (col, f = [], had = 1e9) => ({
    doc: id => rujuk(col, id),
    add: async d => { const id = 'x' + Object.keys(data).length; data[`${col}/${id}`] = d; log.push(d); return rujuk(col, id); },
    where: (m, op, n) => koleksi(col, [...f, v => op === '==' ? dapat(v, m) === n : op === '>=' ? dapat(v, m) >= n : false], had),
    limit: n => koleksi(col, f, n),
    get: async () => ({docs: Object.entries(data).filter(([k]) => k.startsWith(col + '/') && !k.slice(col.length + 1).includes('/'))
      .filter(([, v]) => f.every(g => g(v))).slice(0, had)
      .map(([k, v]) => ({id: k.slice(col.length + 1), ref: rujuk(col, k.slice(col.length + 1)), data: () => structuredClone(v)}))})
  });
  return {data, log, collection: n => koleksi(n),
    // Transaksi bersiri (seperti Firestore: transaksi bercanggah diulang, kesannya bersiri)
    runTransaction: fn => (kunciTx = kunciTx.then(() => fn({get: r => r.get(), update: (r, d) => ubah(r.path, d)})))};
}

const KINI = Date.parse('2026-12-20T04:00:00Z');
const MULA = Date.parse('2026-12-20T00:00:00Z');
const T = {...bacaTetapan({AKTIF: 'ya', MULA: '2026-12-20T00:00:00Z'})};
const TOK = n => ('TOKEN' + n).padEnd(24, 'a');
const ahli = (o = {}) => ({nama: 'Ali Bin Abu', kod: 'SM-1A2B', telefon: '60123456789', daftarOleh: 'Siti (mama-lion)', daftarMasa: KINI - 5 * MINIT, cawanganUtama: 'mama-lion', ...o});
const senyap = {info(){}, warn(){}, error(){}};
function waPalsu(fn = () => ({mesejId: 'wamid.OK'})){ const dihantar = []; return {dihantar, hantar: async b => { dihantar.push(b); return fn(b); }}; }

test('layak: ahli baharu (kaunter, Geng Lion & daftar sendiri), selepas MULA, telefon sah, belum dihantar', () => {
  assert.equal(layak(ahli(), T, KINI), null);
  assert.equal(layak(ahli({kadDihantar: {masa: 1}}), T, KINI), 'sudah-dihantar');
  assert.equal(layak(ahli({daftarOleh: 'pelanggan'}), T, KINI), null);                 // keputusan Dato': daftar sendiri juga dihantar
  assert.equal(layak(ahli({daftarOleh: 'Ina (MO lion-king)'}), T, KINI), null);         // Geng Lion
  const TX = bacaTetapan({AKTIF: 'ya', MULA: '2026-12-20T00:00:00Z', DAFTAR_SENDIRI: 'tidak'});
  assert.equal(layak(ahli({daftarOleh: 'pelanggan'}), TX, KINI), 'daftar-sendiri');
  assert.equal(layak(ahli({daftarOleh: undefined}), TX, KINI), 'daftar-sendiri');
  assert.equal(layak(ahli({daftarMasa: MULA - 1}), T, KINI), 'sebelum-mula');     // senarai lama tidak disentuh
  assert.equal(layak(ahli(), {...T, mula: null}, KINI), 'sebelum-mula');
  assert.equal(layak(ahli({telefon: '0123'}), T, KINI), 'telefon-tidak-sah');
  assert.equal(layak(ahli({telefon: '6591234567'}), T, KINI), 'telefon-tidak-sah'); // nombor luar negara
  assert.equal(layak(ahli({setujuWA: false}), T, KINI), 'tolak-whatsapp');            // pilih 'tidak mahu WhatsApp' di kaunter
  assert.equal(layak(ahli({setujuWA: true}), T, KINI), null);
  assert.equal(layak(ahli({daftarMasa: KINI - 25 * 3600e3}), {...T, mula: 0}, KINI), 'terlalu-lama');
  assert.equal(layak(ahli({waAuto: {status: 'menghantar', masa: KINI - MINIT}}), T, KINI), 'sedang-dihantar');
  assert.equal(layak(ahli({waAuto: {status: 'menghantar', masa: KINI - 11 * MINIT}}), T, KINI), 'tergantung');
  assert.equal(layak(ahli({waAuto: {status: 'gagal'}}), T, KINI), 'status-gagal');
  assert.equal(layak(ahli({waAuto: {status: 'cuba-lagi', cubaan: 1, masa: KINI - 2 * MINIT}}), T, KINI), 'tunggu-cuba-lagi');
  assert.equal(layak(ahli({waAuto: {status: 'cuba-lagi', cubaan: 1, masa: KINI - 6 * MINIT}}), T, KINI), null);
  assert.equal(layak(ahli({waAuto: {status: 'cuba-lagi', cubaan: 3, masa: 0}}), T, KINI), 'cubaan-habis');
});

test('binaMesej: templat kad_lion_members {{1}} nama, {{2}} cawangan, {{3}} no. ahli & token pada butang URL', () => {
  const b = binaMesej(TOK(1), ahli({nama: 'Ali\nBin   Abu\t'}), T);
  assert.equal(b.to, '60123456789');
  assert.equal(b.template.name, 'kad_lion_members');
  assert.equal(b.template.language.code, 'ms');
  assert.deepEqual(b.template.components[0].parameters.map(p => p.text), ['Ali Bin Abu', 'Mama Lion', 'SM-1A2B']);   // susunan templat yang dihantar ke Meta
  assert.equal(binaMesej(TOK(1), ahli({cawanganUtama: '', daftarOleh: 'Ina (MO lion-king)'}), T).template.components[0].parameters[1].text, 'Lion King');
  const T3 = bacaTetapan({AKTIF: 'ya', MULA: '2026-12-20T00:00:00Z', WA_PARAM: 'nama,kod,cawangan', WA_TEMPLAT: 'lain'});
  assert.deepEqual(binaMesej(TOK(1), ahli(), T3).template.components[0].parameters.map(p => p.text), ['Ali Bin Abu', 'SM-1A2B', 'Mama Lion']);
  assert.equal(binaMesej(TOK(1), ahli(), T3).template.name, 'lain');
  assert.deepEqual(b.template.components[1], {type: 'button', sub_type: 'url', index: '0', parameters: [{type: 'text', text: TOK(1)}]});
  assert.equal(binaMesej(TOK(1), ahli({cawanganUtama: '', nama: '', daftarOleh: 'pelanggan'}), T3).template.components[0].parameters[2].text, 'Mama Lion & Lion King');
  assert.equal(binaMesej(TOK(1), ahli({nama: ''}), T).template.components[0].parameters[0].text, 'Pelanggan');
  assert.throws(() => binaMesej('../x', ahli(), T));
  assert.equal(bersih('a'.repeat(100)).length, 60);
});

test('kelasRalat: tetapan / sementara / kekal', () => {
  assert.equal(kelasRalat({kod: 190}), 'tetapan');
  assert.equal(kelasRalat({kod: 132001}), 'tetapan');
  assert.equal(kelasRalat({kod: 131048}), 'sementara');
  assert.equal(kelasRalat({http: 503}), 'sementara');
  assert.equal(kelasRalat({rangkaian: true}), 'sementara');
  assert.equal(kelasRalat({kod: 131026, http: 400}), 'kekal');
});

test('jalan: hantar ahli baharu (termasuk daftar sendiri), tanda kadDihantar & log; senarai lama tidak disentuh tanpa TERTUNGGAK_SEHARI', async () => {
  const db = palsu({
    [`ahli/${TOK(1)}`]: ahli(),
    [`ahli/${TOK(2)}`]: ahli({daftarMasa: MULA - 3600e3, kod: 'LAMA'}),           // tertunggak lama
    [`ahli/${TOK(3)}`]: ahli({daftarOleh: 'pelanggan'}),
    [`ahli/${TOK(4)}`]: ahli({kadDihantar: {masa: KINI, oleh: 'Siti'}}),
    [`ahli/${TOK(5)}`]: ahli({telefon: '0123'})
  });
  const wa = waPalsu();
  const r = await jalan(db, {wa, t: T, kini: KINI, log: senyap});
  assert.deepEqual(r, {ok: true, aktif: true, calon: 2, kira: {dihantar: 2}});
  assert.equal(wa.dihantar.length, 2);
  assert.equal(db.data[`ahli/${TOK(3)}`].kadDihantar.cara, 'api');      // daftar sendiri
  const a = db.data[`ahli/${TOK(1)}`];
  assert.equal(a.kadDihantar.oleh, 'WhatsApp automatik');
  assert.equal(a.kadDihantar.cara, 'api');
  assert.equal(a.kadDihantar.status, 'dihantar');
  assert.equal(a.kadDihantar.bil, 1);
  assert.equal(a.kadDihantar.mesejId, 'wamid.OK');
  assert.equal(a.waAuto.status, 'dihantar');
  assert.equal(a.waAuto.mesejId, 'wamid.OK');
  assert.equal(db.data[`ahli/${TOK(2)}`].kadDihantar, undefined);
  assert.equal(db.log[0].tindakan, 'Hantar kad');
  // Pusingan kedua: tiada apa dihantar lagi (tiada pendua)
  const r2 = await jalan(db, {wa, t: T, kini: KINI + 2 * MINIT, log: senyap});
  assert.equal(r2.calon, 0); assert.equal(wa.dihantar.length, 2);
});

test('layakTertunggak: ahli lama aktif dalam 180 hari, belum terima kad, bukan tolak WhatsApp', () => {
  const TT = bacaTetapan({AKTIF: 'ya', MULA: '2026-12-20T00:00:00Z', TERTUNGGAK_SEHARI: '100'});
  const lama = (o = {}) => ahli({daftarMasa: Date.parse('2026-06-01'), dikemaskini: Date.parse('2026-12-01'), ...o});
  assert.equal(layakTertunggak(lama(), T, KINI), 'tertunggak-mati');                 // lalai: tertunggak mati
  assert.equal(layakTertunggak(lama(), TT, KINI), null);
  assert.equal(layakTertunggak(ahli(), TT, KINI), 'ahli-baharu');                    // diurus laluan baharu
  assert.equal(layakTertunggak(lama({dikemaskini: Date.parse('2026-05-01'), daftarMasa: Date.parse('2026-04-01')}), TT, KINI), 'tidak-aktif');
  assert.equal(layakTertunggak(lama({kadDihantar: {masa: 1, cara: 'tanda'}}), TT, KINI), 'sudah-dihantar');
  assert.equal(layakTertunggak(lama({setujuWA: false}), TT, KINI), 'tolak-whatsapp');
  assert.equal(layakTertunggak(lama({telefon: '012'}), TT, KINI), 'telefon-tidak-sah');
  assert.equal(TT.tertunggakSehari, 100); assert.deepEqual(TT.jamHantar, [9, 21]);
  assert.equal(tarikhMY(Date.parse('2026-12-27T17:00:00Z')), '2026-12-28');           // 1 pagi waktu Malaysia
  assert.equal(dalamJamHantar(TT, Date.parse('2026-12-27T02:00:00Z')), true);       // 10 pagi
  assert.equal(dalamJamHantar(TT, Date.parse('2026-12-27T14:00:00Z')), false);      // 10 malam
});

test('jalan tertunggak: terbaharu dahulu, had sehari dikira, dalam waktu hantar sahaja, mod cubaan tidak mengira', async () => {
  const K = Date.parse('2026-12-20T03:00:00Z');   // 11 pagi MY
  const TT = bacaTetapan({AKTIF: 'ya', MULA: '2026-12-20T00:00:00Z', TERTUNGGAK_SEHARI: '2', HAD_SEKALI: '20'});
  const awal = {};
  for(let i = 1; i <= 4; i++) awal[`ahli/${TOK(10 + i)}`] = ahli({kod: 'L' + i, daftarMasa: Date.parse('2026-08-01'), dikemaskini: Date.parse('2026-12-0' + i)});
  awal[`ahli/${TOK(20)}`] = ahli({kod: 'BARU', daftarMasa: K - MINIT, dikemaskini: K - MINIT});
  awal[`ahli/${TOK(21)}`] = ahli({kod: 'TOLAK', daftarMasa: Date.parse('2026-08-01'), dikemaskini: Date.parse('2026-12-09'), setujuWA: false});
  // mod cubaan: tiada mesej, kuota tidak dikira
  const db0 = palsu(awal), wa0 = waPalsu();
  const r0 = await jalan(db0, {wa: wa0, t: {...TT, aktif: false}, kini: K, log: senyap});
  assert.equal(wa0.dihantar.length, 0); assert.equal(r0.kira.cubaan, 3); assert.equal(db0.data['kad_wa/harian'], undefined);
  const db = palsu(awal), wa = waPalsu();
  const r = await jalan(db, {wa, t: TT, kini: K, log: senyap});
  assert.equal(r.tertunggak, 2);
  assert.deepEqual(wa.dihantar.map(b => b.template.components[0].parameters[2].text), ['BARU', 'L4', 'L3']);   // baharu dahulu, kemudian terbaharu datang
  assert.equal(db.data['kad_wa/harian'].bil, 2);
  const r2 = await jalan(db, {wa, t: TT, kini: K + 2 * MINIT, log: senyap});         // kuota hari ini habis
  assert.equal(r2.tertunggak, 0); assert.equal(wa.dihantar.length, 3);
  const malam = Date.parse('2026-12-20T14:00:00Z');                                      // 10 malam MY
  assert.equal((await jalan(db, {wa, t: TT, kini: malam, log: senyap})).tertunggak, 0);
  const esok = Date.parse('2026-12-21T02:00:00Z');                                       // hari baharu → kuota baharu
  assert.equal((await jalan(db, {wa, t: TT, kini: esok, log: senyap})).tertunggak, 2);
  assert.equal(db.data[`ahli/${TOK(21)}`].kadDihantar, undefined);                     // tolak WhatsApp tidak dihantar
  assert.equal(db.log.at(-1).butiran, 'WhatsApp automatik (tertunggak)');
  // Semua tertunggak sudah dihantar → hari berikutnya ditanda habis, tidak baca semula koleksi
  const lusa = Date.parse('2026-12-22T02:00:00Z');
  assert.equal((await jalan(db, {wa, t: TT, kini: lusa, log: senyap})).tertunggak, 0);
  assert.equal(db.data['kad_wa/harian'].habis, true);
});

test('mod cubaan (AKTIF bukan ya): tiada mesej & tiada perubahan pada ahli', async () => {
  const db = palsu({[`ahli/${TOK(1)}`]: ahli()});
  const wa = waPalsu();
  const r = await jalan(db, {wa, t: {...T, aktif: false}, kini: KINI, log: senyap});
  assert.deepEqual(r.kira, {cubaan: 1});
  assert.equal(wa.dihantar.length, 0);
  assert.deepEqual(db.data[`ahli/${TOK(1)}`], ahli());
});

test('tanpa MULA: tiada apa dihantar', async () => {
  const db = palsu({[`ahli/${TOK(1)}`]: ahli()}); const wa = waPalsu();
  const r = await jalan(db, {wa, t: {...T, mula: null}, kini: KINI, log: senyap});
  assert.equal(r.ok, false); assert.equal(wa.dihantar.length, 0);
});

test('ralat sementara → cuba lagi kemudian; selepas 3 cubaan → gagal (staf hantar manual)', async () => {
  const db = palsu({[`ahli/${TOK(1)}`]: ahli()});
  const wa = waPalsu(() => { throw {http: 503, mesej: 'down'}; });
  let k = KINI;
  await jalan(db, {wa, t: T, kini: k, log: senyap});
  assert.equal(db.data[`ahli/${TOK(1)}`].waAuto.status, 'cuba-lagi');
  assert.equal((await jalan(db, {wa, t: T, kini: k + MINIT, log: senyap})).calon, 0);   // tunggu
  k = KINI + 60 * MINIT; await jalan(db, {wa, t: {...T, tetingkapJam: 48}, kini: k, log: senyap});
  k += 60 * MINIT; await jalan(db, {wa, t: {...T, tetingkapJam: 48}, kini: k, log: senyap});
  const w = db.data[`ahli/${TOK(1)}`].waAuto;
  assert.equal(w.status, 'gagal'); assert.equal(w.cubaan, 3);
  assert.equal(db.data[`ahli/${TOK(1)}`].kadDihantar, undefined);
});

test('ralat kekal (tiada WhatsApp) → gagal terus, kekal dalam senarai Belum terima kad', async () => {
  const db = palsu({[`ahli/${TOK(1)}`]: ahli()});
  await jalan(db, {wa: waPalsu(() => { throw {http: 400, kod: 131026, mesej: 'Message undeliverable'}; }), t: T, kini: KINI, log: senyap});
  const a = db.data[`ahli/${TOK(1)}`];
  assert.equal(a.waAuto.status, 'gagal'); assert.match(a.waAuto.sebab, /131026/); assert.equal(a.kadDihantar, undefined);
});

test('ralat tetapan (token / templat) → henti pusingan, tuntutan dilepaskan, ahli tidak dihukum', async () => {
  const db = palsu({[`ahli/${TOK(1)}`]: ahli(), [`ahli/${TOK(2)}`]: ahli({daftarMasa: KINI - MINIT})});
  const wa = waPalsu(() => { throw {http: 401, kod: 190, mesej: 'token expired'}; });
  const r = await jalan(db, {wa, t: T, kini: KINI, log: senyap});
  assert.equal(r.ok, false); assert.match(r.mesej, /190/);
  assert.equal(wa.dihantar.length, 1);                                 // berhenti selepas ralat pertama
  assert.equal(db.data[`ahli/${TOK(1)}`].waAuto, null);
  assert.equal(layak(db.data[`ahli/${TOK(1)}`], T, KINI), null);      // akan dicuba semula selepas dibaiki
});

test('proses terhenti semasa menghantar → tidak-pasti, tidak dihantar semula', async () => {
  const db = palsu({[`ahli/${TOK(1)}`]: ahli({waAuto: {status: 'menghantar', masa: KINI - 15 * MINIT, cubaan: 1}})});
  const wa = waPalsu();
  await jalan(db, {wa, t: T, kini: KINI, log: senyap});
  assert.equal(wa.dihantar.length, 0);
  assert.equal(db.data[`ahli/${TOK(1)}`].waAuto.status, 'tidak-pasti');
});

test('dua pusingan serentak tidak menghantar dua kali (tuntutan transaksi)', async () => {
  const db = palsu({[`ahli/${TOK(1)}`]: ahli()});
  const wa = waPalsu();
  const t1 = hantarSatu(db, TOK(1), {wa, t: T, kini: KINI, log: senyap});
  const t2 = hantarSatu(db, TOK(1), {wa, t: T, kini: KINI, log: senyap});
  const r = await Promise.all([t1, t2]);
  assert.equal(wa.dihantar.length, 1);
  assert.deepEqual(r.map(x => x.hasil).sort(), ['dihantar', 'langkau']);
});

test('webhook failed → kadDihantar dibuang (muncul semula untuk staf); delivered/read → status', async () => {
  const db = palsu({[`ahli/${TOK(1)}`]: ahli({kadDihantar: {masa: 1, oleh: 'WhatsApp automatik', cara: 'api'}, waAuto: {status: 'dihantar', mesejId: 'wamid.A'}}),
    [`ahli/${TOK(2)}`]: ahli({kadDihantar: {masa: 1, oleh: 'WhatsApp automatik', cara: 'api'}, waAuto: {status: 'dihantar', mesejId: 'wamid.B'}})});
  const st = (id, status, errors) => ({entry: [{changes: [{value: {statuses: [{id, status, ...(errors ? {errors} : {})}]}}]}]});
  assert.equal(await terimaStatus(db, st('wamid.A', 'failed', [{code: 131026, title: 'Message undeliverable'}]), {log: senyap}), 1);
  assert.equal(db.data[`ahli/${TOK(1)}`].kadDihantar.status, 'gagal');
  assert.match(db.data[`ahli/${TOK(1)}`].kadDihantar.sebab, /131026/);
  assert.equal(db.data[`ahli/${TOK(1)}`].waAuto.status, 'gagal-sampai');
  await terimaStatus(db, st('wamid.B', 'delivered'), {log: senyap});
  assert.equal(db.data[`ahli/${TOK(2)}`].waAuto.status, 'sampai');
  assert.equal(db.data[`ahli/${TOK(2)}`].kadDihantar.status, 'sampai');
  await terimaStatus(db, st('wamid.B', 'read'), {log: senyap});
  await terimaStatus(db, st('wamid.B', 'delivered'), {log: senyap});
  assert.equal(db.data[`ahli/${TOK(2)}`].waAuto.status, 'dibaca');
  assert.equal(db.data[`ahli/${TOK(2)}`].kadDihantar.status, 'dibaca');
  assert.equal(await terimaStatus(db, st('wamid.TIADA', 'failed'), {log: senyap}), 0);
});

test('klienWA: hantar ke Graph API dengan token; ralat dipetakan', async () => {
  let dipanggil;
  const ok = klienWA({token: 'T0K', phoneId: '123', fetchFn: async (u, o) => { dipanggil = {u, o}; return {ok: true, status: 200, json: async () => ({messages: [{id: 'wamid.X'}]})}; }});
  assert.deepEqual(await ok.hantar({a: 1}), {mesejId: 'wamid.X'});
  assert.equal(dipanggil.u, 'https://graph.facebook.com/v23.0/123/messages');
  assert.equal(dipanggil.o.headers.authorization, 'Bearer T0K');
  const salah = klienWA({token: 'T', phoneId: '1', fetchFn: async () => ({ok: false, status: 400, json: async () => ({error: {code: 132001, message: 'Template does not exist'}})})});
  await assert.rejects(salah.hantar({}), e => e.kod === 132001 && e.http === 400);
  assert.throws(() => klienWA({token: '', phoneId: '1'}));
});

test('HTTP: /jalan perlu kunci; webhook perlu tandatangan Meta', async () => {
  const KUNCI = 'k'.repeat(40), RAHSIA = 'rahsia-app';
  const db = palsu({[`ahli/${TOK(1)}`]: ahli({daftarMasa: Date.now() - MINIT})});
  const wa = waPalsu();
  const srv = binaHttp(db, {kunci: KUNCI, appSecret: RAHSIA, wa, env: {AKTIF: 'ya', MULA: '2026-01-01'}, log: senyap}).listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  try{
    assert.equal((await fetch(base + '/jalan', {method: 'POST'})).status, 401);
    assert.equal((await fetch(base + '/jalan', {method: 'POST', headers: {'x-kunci': 'salah'}})).status, 401);
    const r = await fetch(base + '/jalan', {method: 'POST', headers: {'x-kunci': KUNCI}});
    assert.equal(r.status, 200); assert.equal((await r.json()).kira.dihantar, 1);
    assert.equal(wa.dihantar.length, 1);
    // pengesahan webhook
    assert.equal(await (await fetch(`${base}/webhook?hub.mode=subscribe&hub.verify_token=${KUNCI}&hub.challenge=123`)).text(), '123');
    assert.equal((await fetch(`${base}/webhook?hub.mode=subscribe&hub.verify_token=salah&hub.challenge=1`)).status, 403);
    const body = JSON.stringify({entry: []});
    assert.equal((await fetch(base + '/webhook', {method: 'POST', body})).status, 401);
    const sig = 'sha256=' + createHmac('sha256', RAHSIA).update(body).digest('hex');
    assert.equal((await fetch(base + '/webhook', {method: 'POST', body, headers: {'x-hub-signature-256': sig}})).status, 200);
    assert.equal((await fetch(base + '/lain')).status, 404);
  }finally{ srv.close(); }
  assert.equal(tandatanganSah(Buffer.from('x'), 'sha256=00', ''), false);
});

test('klienWA 360dialog (coexistence): endpoint & header D360-API-KEY, badan mesej sama', async () => {
  let dipanggil;
  const k = klienWA({penyedia: '360dialog', token: 'KUNCI360', fetchFn: async (u, o) => { dipanggil = {u, o}; return {ok: true, status: 200, json: async () => ({messages: [{id: 'wamid.360'}]})}; }});
  const body = binaMesej(TOK(1), ahli(), T);
  assert.deepEqual(await k.hantar(body), {mesejId: 'wamid.360'});
  assert.equal(dipanggil.u, 'https://waba-v2.360dialog.io/messages');
  assert.equal(dipanggil.o.headers['D360-API-KEY'], 'KUNCI360');
  assert.equal(dipanggil.o.headers.authorization, undefined);
  assert.deepEqual(JSON.parse(dipanggil.o.body), body);
  const salah = klienWA({penyedia: '360dialog', token: 'X', fetchFn: async () => ({ok: false, status: 401, json: async () => ({})})});
  await assert.rejects(salah.hantar({}), e => e.http === 401 && kelasRalat(e) === 'tetapan');
  assert.throws(() => klienWA({penyedia: 'lain', token: 'X'}));
  assert.doesNotThrow(() => klienWA({penyedia: '360dialog', token: 'X'}));   // tiada WA_PHONE_ID diperlukan
});

test('HTTP webhook 360dialog: disahkan dengan header X-Kunci (tiada tandatangan Meta)', async () => {
  const KUNCI = 'k'.repeat(40);
  const db = palsu({[`ahli/${TOK(1)}`]: ahli({kadDihantar: {masa: 1, oleh: 'WhatsApp automatik', cara: 'api'}, waAuto: {status: 'dihantar', mesejId: 'wamid.Z'}})});
  const srv = binaHttp(db, {kunci: KUNCI, appSecret: '', penyedia: '360dialog', wa: waPalsu(), env: {}, log: senyap}).listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const body = JSON.stringify({object: 'whatsapp_business_account', entry: [{changes: [{value: {statuses: [{id: 'wamid.Z', status: 'failed', errors: [{code: 131026, title: 'Message undeliverable'}]}]}}]}]});
  try{
    assert.equal((await fetch(base + '/webhook', {method: 'POST', body})).status, 401);
    assert.equal((await fetch(base + '/webhook', {method: 'POST', body, headers: {'x-kunci': KUNCI}})).status, 200);
    await new Promise(r => setTimeout(r, 20));
    assert.equal(db.data[`ahli/${TOK(1)}`].waAuto.status, 'gagal-sampai');
    assert.equal(db.data[`ahli/${TOK(1)}`].kadDihantar.status, 'gagal');
  }finally{ srv.close(); }
});

test('klienWA YCloud (coexistence): sendDirectly, X-API-Key, from & to E.164, tiada messaging_product', async () => {
  let dipanggil;
  const k = klienWA({penyedia: 'ycloud', token: 'KUNCIYC', dari: '011-6947 0000', fetchFn: async (u, o) => { dipanggil = {u, o}; return {ok: true, status: 200, json: async () => ({id: 'yc123', wamid: 'wamid.Y', status: 'accepted'})}; }});
  const body = binaMesej(TOK(1), ahli(), T);
  assert.deepEqual(await k.hantar(body), {mesejId: 'yc123'});
  assert.equal(dipanggil.u, 'https://api.ycloud.com/v2/whatsapp/messages/sendDirectly');
  assert.equal(dipanggil.o.headers['X-API-Key'], 'KUNCIYC');
  const dihantar = JSON.parse(dipanggil.o.body);
  assert.equal(dihantar.from, '+601169470000');
  assert.equal(dihantar.to, '+60123456789');
  assert.equal(dihantar.messaging_product, undefined);
  assert.deepEqual(dihantar.template, body.template);
  // status failed dalam jawapan segerak → ralat kekal (cth tiada WhatsApp)
  const gagal = klienWA({penyedia: 'ycloud', token: 'X', dari: '+60123456780', fetchFn: async () => ({ok: true, status: 200, json: async () => ({id: 'y', status: 'failed', errorCode: '131026', errorMessage: 'Message undeliverable'})})});
  await assert.rejects(gagal.hantar(body), e => e.kod === 131026 && kelasRalat(e) === 'kekal');
  // ralat HTTP dengan whatsappApiError templat → tetapan
  const tpl = klienWA({penyedia: 'ycloud', token: 'X', dari: '+60123456780', fetchFn: async () => ({ok: false, status: 400, json: async () => ({error: {status: 400, code: 'WHATSAPP_ERROR', message: 'Template does not exist', whatsappApiError: {code: 132001}}})})});
  await assert.rejects(tpl.hantar(body), e => e.kod === 132001 && kelasRalat(e) === 'tetapan');
  assert.throws(() => klienWA({penyedia: 'ycloud', token: 'X'}), /WA_DARI/);
});

test('webhook YCloud: whatsapp.message.updated dipetakan & tandatangan YCloud-Signature disahkan', async () => {
  assert.deepEqual(senaraiStatus({type: 'whatsapp.message.updated', whatsappMessage: {id: 'yc1', wamid: 'w', status: 'delivered'}}), [{id: 'yc1', status: 'delivered'}]);
  assert.deepEqual(senaraiStatus({type: 'whatsapp.message.updated', whatsappMessage: {id: 'yc1', status: 'failed', errorCode: '131026', errorMessage: 'Message undeliverable'}}),
    [{id: 'yc1', status: 'failed', errors: [{code: '131026', title: 'Message undeliverable'}]}]);
  assert.deepEqual(senaraiStatus({type: 'whatsapp.inbound_message.received'}), []);
  const RAHSIA = 'rahsia-yc', KUNCI = 'k'.repeat(40);
  const db = palsu({[`ahli/${TOK(1)}`]: ahli({kadDihantar: {masa: 1, oleh: 'WhatsApp automatik', cara: 'api'}, waAuto: {status: 'dihantar', mesejId: 'yc1'}})});
  const srv = binaHttp(db, {kunci: KUNCI, appSecret: RAHSIA, penyedia: 'ycloud', wa: waPalsu(), env: {}, log: senyap}).listen(0);
  const base = `http://127.0.0.1:${srv.address().port}`;
  const body = JSON.stringify({id: 'evt_1', type: 'whatsapp.message.updated', apiVersion: 'v2', whatsappMessage: {id: 'yc1', status: 'failed', errorCode: '131026', errorMessage: 'Message undeliverable'}});
  const t = Math.floor(Date.now() / 1000), sig = `t=${t},s=` + createHmac('sha256', RAHSIA).update(`${t}.${body}`).digest('hex');
  try{
    assert.equal((await fetch(base + '/webhook', {method: 'POST', body})).status, 401);
    assert.equal((await fetch(base + '/webhook', {method: 'POST', body, headers: {'ycloud-signature': `t=${t},s=00`}})).status, 401);
    assert.equal((await fetch(base + '/webhook', {method: 'POST', body, headers: {'ycloud-signature': sig}})).status, 200);
    await new Promise(r => setTimeout(r, 20));
    assert.equal(db.data[`ahli/${TOK(1)}`].waAuto.status, 'gagal-sampai');
    assert.equal(db.data[`ahli/${TOK(1)}`].kadDihantar.status, 'gagal');
  }finally{ srv.close(); }
  const lama = t - 1000, sigLama = `t=${lama},s=` + createHmac('sha256', RAHSIA).update(`${lama}.${body}`).digest('hex');
  assert.equal(tandatanganYCloudSah(Buffer.from(body), sigLama, RAHSIA), false);   // terlalu lama (> 300 s)
});
