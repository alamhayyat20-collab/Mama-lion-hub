// Ujian Fasa 3: notis Free Wash automatik (Firestore & WhatsApp palsu)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { bacaTetapan, terimaStatus, MINIT } from './hantar.js';
import { bacaTetapanFW, fwLayak, fwIngat, binaMesejFW, jalanFW, statusNotisFW, tarikhPapar, copKe } from './fw.js';
import { binaHttp, tulisStatus } from './server.js';

const dapat = (o, k) => k.split('.').reduce((v, p) => v?.[p], o);
function palsu(awal){
  const data = structuredClone(awal); let kunciTx = Promise.resolve();
  const ubah = (path, d) => { const o = data[path]; if(!o) throw new Error('tiada ' + path);
    for(const [k, v] of Object.entries(d)){ const p = k.split('.'); let x = o; for(const s of p.slice(0, -1)) x = x[s] ??= {}; x[p.at(-1)] = v; } };
  const rujuk = (col, id) => ({id, path: `${col}/${id}`,
    get: async () => ({id, exists: `${col}/${id}` in data, data: () => structuredClone(data[`${col}/${id}`])}),
    update: async d => ubah(`${col}/${id}`, d),
    set: async d => { data[`${col}/${id}`] = structuredClone(d); }});
  const koleksi = (col, f = []) => ({
    doc: id => rujuk(col, id),
    add: async d => { const id = 'x' + Object.keys(data).length; data[`${col}/${id}`] = d; return rujuk(col, id); },
    where: (m, op, n) => koleksi(col, [...f, v => op === '==' ? dapat(v, m) === n : op === '>=' ? dapat(v, m) >= n : false]),
    get: async () => ({docs: Object.entries(data).filter(([k]) => k.startsWith(col + '/') && !k.slice(col.length + 1).includes('/'))
      .filter(([, v]) => f.every(g => g(v))).map(([k, v]) => ({id: k.slice(col.length + 1), ref: rujuk(col, k.slice(col.length + 1)), data: () => structuredClone(v)}))})
  });
  return {data, collection: n => koleksi(n), runTransaction: fn => (kunciTx = kunciTx.then(() => fn({get: r => r.get(), update: (r, d) => ubah(r.path, d)})))};
}

const HARI = 864e5;
const KINI = Date.parse('2026-12-20T04:00:00Z');   // 12:00 tengah hari Malaysia
const TK = bacaTetapan({AKTIF: 'ya', MULA: '2026-12-19T00:00:00Z'});
const TF = bacaTetapanFW({FW_AKTIF: 'ya', FW_MULA: '2026-12-19T00:00:00Z'});
const T = {...TK, ...TF};
const TOK = n => ('TOKEN' + n).padEnd(24, 'a');
const fw = (o = {}) => ({id: 'fwABC1', t: KINI - 30 * MINIT, tamat: KINI + 365 * HARI, sebab: 'Cop ke-5', dariOrder: 'o1', cawangan: 'mama-lion', guna: null, ...o});
const ahli = (o = {}) => ({nama: 'Ali Bin Abu', kod: 'SM-1A2B', telefon: '60123456789', daftarOleh: 'Siti (mama-lion)', daftarMasa: KINI - 90 * HARI,
  dikemaskini: KINI - 30 * MINIT, freeWash: [fw()], ...o});
const senyap = {info(){}, warn(){}, error(){}};
function waPalsu(fn = () => ({mesejId: 'wamid.FW'})){ const dihantar = []; return {dihantar, hantar: async b => { dihantar.push(b); return fn(b); }}; }

test('tetapan: mati tanpa FW_MULA; lalai templat & 14 hari', () => {
  const t = bacaTetapanFW({});
  assert.equal(t.fwAktif, false); assert.equal(t.fwMula, null);
  assert.equal(t.templatLayak, 'free_wash_layak'); assert.equal(t.templatIngat, 'free_wash_peringatan');
  assert.equal(t.ingatHari, 14); assert.equal(t.ingatSehari, 50);
  assert.equal(copKe({sebab: 'Cop ke-10'}), '10'); assert.equal(copKe({sebab: 'Manual: hadiah'}), '');
  assert.equal(tarikhPapar(Date.parse('2027-12-19T20:00:00Z')), '20 Dis 2027');   // waktu Malaysia
});

test('fwLayak: Free Wash cop baharu sahaja; bukan ditebus / luput / kad lama / manual / sudah dinotis / tolak WhatsApp', () => {
  assert.deepEqual(fwLayak(ahli(), T, KINI).map(f => f.id), ['fwABC1']);
  assert.equal(fwLayak(ahli({freeWash: [fw({guna: {o: 'x'}})]}), T, KINI).length, 0);
  assert.equal(fwLayak(ahli({freeWash: [fw({tamat: KINI - 1})]}), T, KINI).length, 0);
  assert.equal(fwLayak(ahli({freeWash: [fw({dariOrder: 'kad-lama'})]}), T, KINI).length, 0);
  assert.equal(fwLayak(ahli({freeWash: [fw({sebab: 'Manual: hadiah'})]}), T, KINI).length, 0);
  assert.equal(fwLayak(ahli({freeWash: [fw({t: Date.parse('2026-12-18T00:00:00Z')})]}), T, KINI).length, 0);   // sebelum FW_MULA
  assert.equal(fwLayak(ahli({notisFW: {fwABC1: {layak: {status: 'dihantar'}}}}), T, KINI).length, 0);
  assert.equal(fwLayak(ahli({notisFW: {fwABC1: {layak: null}}}), T, KINI).length, 1);   // tuntutan dilepaskan = boleh cuba lagi
  assert.equal(fwLayak(ahli({setujuWA: false}), T, KINI).length, 0);
  assert.equal(fwLayak(ahli({telefon: '0123'}), T, KINI).length, 0);
});

test('fwIngat: luput dalam 14 hari, belum ditebus, sekali sahaja', () => {
  const dekat = fw({id: 'fwLAMA1', t: KINI - 360 * HARI, tamat: KINI + 5 * HARI});
  assert.deepEqual(fwIngat(ahli({freeWash: [dekat, fw()]}), T, KINI).map(f => f.id), ['fwLAMA1']);
  assert.equal(fwIngat(ahli({freeWash: [{...dekat, tamat: KINI + 15 * HARI}]}), T, KINI).length, 0);
  assert.equal(fwIngat(ahli({freeWash: [{...dekat, tamat: KINI + 12 * 3600e3}]}), T, KINI).length, 0);   // kurang 1 hari — tiada makna
  assert.equal(fwIngat(ahli({freeWash: [{...dekat, guna: {o: 'x'}}]}), T, KINI).length, 0);
  assert.equal(fwIngat(ahli({freeWash: [dekat], notisFW: {fwLAMA1: {ingat: {status: 'dihantar'}}}}), T, KINI).length, 0);
  assert.equal(fwIngat(ahli({freeWash: [{...dekat, sebab: 'Manual: hadiah'}]}), T, KINI).length, 1);   // FW manual juga diingatkan
});

test('binaMesejFW: layak {{1}} nama {{2}} cop {{3}} luput; ingat {{1}} nama {{2}} luput; token pada butang', () => {
  const L = binaMesejFW(TOK(1), ahli(), fw({tamat: Date.parse('2027-12-20T04:00:00Z')}), 'layak', T);
  assert.equal(L.template.name, 'free_wash_layak');
  assert.deepEqual(L.template.components[0].parameters.map(p => p.text), ['Ali Bin Abu', '5', '20 Dis 2027']);
  assert.equal(L.template.components[1].parameters[0].text, TOK(1));
  const I = binaMesejFW(TOK(1), ahli(), fw({tamat: Date.parse('2027-01-02T04:00:00Z')}), 'ingat', T);
  assert.equal(I.template.name, 'free_wash_peringatan');
  assert.deepEqual(I.template.components[0].parameters.map(p => p.text), ['Ali Bin Abu', '2 Jan 2027']);
  assert.throws(() => binaMesejFW('pendek', ahli(), fw(), 'layak', T));
});

test('jalanFW: hantar notis layak sekali, rekod notisFW, kad_wa_mesej & log; tanda air dikemas kini', async () => {
  const db = palsu({[`ahli/${TOK(1)}`]: ahli(), [`ahli/${TOK(2)}`]: ahli({dikemaskini: KINI - 3 * HARI, freeWash: [fw({id: 'fwLAIN', t: KINI - 3 * HARI})]})});
  const wa = waPalsu();
  const r = await jalanFW(db, {wa, tk: TK, tf: TF, kini: KINI, log: senyap});
  assert.equal(r.fw, 'aktif'); assert.equal(wa.dihantar.length, 1);   // ahli 2: Free Wash sebelum FW_MULA — tidak dinotis
  assert.equal(db.data[`ahli/${TOK(1)}`].notisFW.fwABC1.layak.status, 'dihantar');
  assert.deepEqual(db.data['kad_wa_mesej/wamid.FW'], {ahliId: TOK(1), fwId: 'fwABC1', jenis: 'layak', masa: KINI});
  assert.equal(db.data['kad_wa/fw'].sehingga, KINI);
  assert.ok(Object.values(db.data).some(v => v.tindakan === 'Notis Free Wash'));
  // Pusingan kedua: tiada mesej berganda
  await jalanFW(db, {wa, tk: TK, tf: TF, kini: KINI + 2 * MINIT, log: senyap});
  assert.equal(wa.dihantar.length, 1);
});

test('jalanFW: mod cubaan (AKTIF atau FW_AKTIF bukan ya) — log sahaja; tiada FW_MULA — mati; luar waktu — tiada', async () => {
  for(const [tk, tf] of [[bacaTetapan({AKTIF: 'tidak', MULA: '2026-12-19'}), TF], [TK, bacaTetapanFW({FW_MULA: '2026-12-19T00:00:00Z'})]]){
    const db = palsu({[`ahli/${TOK(1)}`]: ahli()}), wa = waPalsu();
    const r = await jalanFW(db, {wa, tk, tf, kini: KINI, log: senyap});
    assert.equal(r.fw, 'cubaan'); assert.equal(wa.dihantar.length, 0);
    assert.equal(db.data[`ahli/${TOK(1)}`].notisFW, undefined);
  }
  const db = palsu({[`ahli/${TOK(1)}`]: ahli()}), wa = waPalsu();
  assert.equal((await jalanFW(db, {wa, tk: TK, tf: bacaTetapanFW({FW_AKTIF: 'ya'}), kini: KINI, log: senyap})).fw, 'mati');
  assert.equal((await jalanFW(db, {wa, tk: TK, tf: TF, kini: Date.parse('2026-12-20T15:00:00Z'), log: senyap})).fw, 'luar-waktu');   // 11 malam
  assert.equal(wa.dihantar.length, 0);
});

test('jalanFW: peringatan sekali sehari, luput paling hampir dahulu, had sehari', async () => {
  const lama = (id, h) => fw({id, t: KINI - 300 * HARI, tamat: KINI + h * HARI});
  const db = palsu({[`ahli/${TOK(1)}`]: ahli({dikemaskini: KINI - 100 * HARI, freeWash: [lama('fwA', 10)]}),
    [`ahli/${TOK(2)}`]: ahli({dikemaskini: KINI - 100 * HARI, freeWash: [lama('fwB', 3)]}),
    [`ahli/${TOK(3)}`]: ahli({dikemaskini: KINI - 100 * HARI, freeWash: [lama('fwC', 7)]})});
  const wa = waPalsu(b => ({mesejId: 'wamid.' + wa.dihantar.length}));
  const tf = {...TF, ingatSehari: 2};
  const r = await jalanFW(db, {wa, tk: TK, tf, kini: KINI, log: senyap});
  assert.equal(r.ingat, 2); assert.equal(wa.dihantar.length, 2);
  assert.equal(db.data[`ahli/${TOK(2)}`].notisFW.fwB.ingat.status, 'dihantar');   // 3 hari — paling hampir
  assert.equal(db.data[`ahli/${TOK(3)}`].notisFW.fwC.ingat.status, 'dihantar');
  assert.equal(db.data[`ahli/${TOK(1)}`].notisFW, undefined);
  await jalanFW(db, {wa, tk: TK, tf, kini: KINI + 2 * MINIT, log: senyap});
  assert.equal(wa.dihantar.length, 2);   // hari yang sama: tiada imbasan semula
  await jalanFW(db, {wa, tk: TK, tf, kini: KINI + HARI, log: senyap});
  assert.equal(wa.dihantar.length, 3);   // esok: baki dihantar
  assert.equal(db.data[`ahli/${TOK(1)}`].notisFW.fwA.ingat.status, 'dihantar');
});

test('ralat tetapan (templat belum lulus) → henti, tuntutan dilepaskan; ralat kekal → gagal, tidak diulang', async () => {
  const db = palsu({[`ahli/${TOK(1)}`]: ahli()});
  const r = await jalanFW(db, {wa: waPalsu(() => { throw {kod: 132001, mesej: 'Template does not exist'}; }), tk: TK, tf: TF, kini: KINI, log: senyap});
  assert.equal(r.fw, 'ralat'); assert.equal(db.data[`ahli/${TOK(1)}`].notisFW.fwABC1.layak, null);
  assert.equal(db.data['kad_wa/fw'], undefined);   // tanda air tidak bergerak → dicuba semula
  const wa = waPalsu(() => { throw {kod: 131026, mesej: 'undeliverable'}; });
  await jalanFW(db, {wa, tk: TK, tf: TF, kini: KINI, log: senyap});
  assert.equal(db.data[`ahli/${TOK(1)}`].notisFW.fwABC1.layak.status, 'gagal');
  await jalanFW(db, {wa, tk: TK, tf: TF, kini: KINI + 2 * MINIT, log: senyap});
  assert.equal(wa.dihantar.length, 1);
});

test('webhook: status notis FW dikemas kini melalui kad_wa_mesej; kad ahli tidak terjejas', async () => {
  const db = palsu({[`ahli/${TOK(1)}`]: ahli({notisFW: {fwABC1: {layak: {status: 'dihantar', mesejId: 'wamid.FW'}}}}),
    'kad_wa_mesej/wamid.FW': {ahliId: TOK(1), fwId: 'fwABC1', jenis: 'layak'}});
  const st = (id, status) => ({entry: [{changes: [{value: {statuses: [{id, status}]}}]}]});
  assert.equal(await terimaStatus(db, st('wamid.FW', 'read'), {log: senyap, statusLain: statusNotisFW}), 1);
  assert.equal(db.data[`ahli/${TOK(1)}`].notisFW.fwABC1.layak.status, 'dibaca');
  assert.equal(db.data[`ahli/${TOK(1)}`].kadDihantar, undefined);
  assert.equal(await statusNotisFW(db, {id: 'wamid.LAIN', status: 'read'}), false);
});

test('tulisStatus: tetapan_ahli/kadWa untuk apps (T8) — ditulis bila berubah sahaja', async () => {
  const db = palsu({});
  assert.equal(await tulisStatus(db, TK, TF, senyap, KINI), true);
  assert.deepEqual({...db.data['tetapan_ahli/kadWa'], dikemaskini: 0, versi: ''},
    {aktif: true, mula: TK.mula, tetingkapJam: 24, daftarSendiri: true, fwAktif: true, pushMod: 'tidak', pushVapid: '', pushUrl: '', versi: '', dikemaskini: 0});
  assert.equal(await tulisStatus(db, TK, TF, senyap, KINI + MINIT), false);
  assert.equal(await tulisStatus(db, bacaTetapan({AKTIF: 'tidak', MULA: '2026-12-19'}), TF, senyap, KINI + 2 * MINIT), true);
  assert.equal(db.data['tetapan_ahli/kadWa'].aktif, false); assert.equal(db.data['tetapan_ahli/kadWa'].fwAktif, false);
});

test('HTTP /jalan: kad + notis Free Wash dalam satu pusingan', async () => {
  const KUNCI = 'k'.repeat(40);
  const db = palsu({[`ahli/${TOK(1)}`]: ahli({dikemaskini: Date.now(), freeWash: [fw({t: Date.now() - MINIT, tamat: Date.now() + 300 * HARI})]})});
  const wa = waPalsu();
  const srv = binaHttp(db, {kunci: KUNCI, wa, env: {AKTIF: 'ya', MULA: '2026-01-01', FW_AKTIF: 'ya', FW_MULA: '2026-01-01', JAM_HANTAR: '0-24'}, log: senyap}).listen(0);
  try{
    const r = await fetch(`http://127.0.0.1:${srv.address().port}/jalan`, {method: 'POST', headers: {'x-kunci': KUNCI}});
    const j = await r.json();
    assert.equal(r.status, 200); assert.equal(j.fw, 'aktif'); assert.equal(j.calonLayak, 1);
    assert.equal(wa.dihantar.filter(b => b.template.name === 'free_wash_layak').length, 1);
    assert.equal(db.data['tetapan_ahli/kadWa'].aktif, true);
  }finally{ srv.close(); }
});
