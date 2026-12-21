// Ujian pelayan MCP Kaunter dengan Firestore palsu (tiada sambungan ke Firebase)
import test from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import * as A from './alat.js';
import { binaHttp, kunciSah } from './server.js';

// --- Firestore palsu: koleksi bersarang, where (==, >=, <=, array-contains), limit, doc().get()
function palsu(data){
  const ambil = path => Object.entries(data).filter(([k]) => k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/')).map(([k, v]) => ({id: k.slice(path.length + 1), v}));
  const snap = rows => ({docs: rows.map(r => ({id: r.id, data: () => r.v}))});
  const koleksi = (path, f = [], had = 1e9) => ({
    where: (m, op, n) => koleksi(path, [...f, r => op === '==' ? r.v[m] === n : op === '>=' ? r.v[m] >= n : op === '<=' ? r.v[m] <= n : op === 'array-contains' ? (r.v[m] || []).includes(n) : false], had),
    limit: n => koleksi(path, f, n),
    select: () => koleksi(path, f, had),
    get: async () => snap(ambil(path).filter(r => f.every(g => g(r))).slice(0, had)),
    doc: id => ({collection: n => koleksi(`${path}/${id}/${n}`), get: async () => ({exists: (`${path}/${id}`) in data, data: () => data[`${path}/${id}`]})})
  });
  return {collection: n => koleksi(n)};
}

const KINI = Date.parse('2026-12-14T11:00:00Z');   // 19:00 MYT → hari operasi 2026-12-14
const ML = 'lionsafari/mama-lion/order', LK = 'lionsafari/lion-king/order';
const db = palsu({
  [`${ML}/a`]: {no: 'ML001', plat: 'WXY1234', pakej: 'Premium Wash', status: 'Selesai', aktif: false, tarikh: '2026-12-14', tarikhBayar: '2026-12-14', jumlah: 25, bayar: {kaedah: 'Tunai'}, ahli: {id: 'TOKENRAHSIA'}},
  [`${ML}/b`]: {no: 'ML002', plat: 'ABC1', pakej: 'Basic Wash', status: 'Selesai', aktif: false, tarikh: '2026-12-14', tarikhBayar: '2026-12-14', jumlah: 15, bayar: {kaedah: 'QR / eWallet'}},
  [`${ML}/c`]: {no: 'ML003', plat: 'DEF2', pakej: 'Basic Wash', status: 'Batal', aktif: false, tarikh: '2026-12-14', tarikhBayar: '2026-12-14', jumlah: 99},
  [`${ML}/d`]: {no: 'ML004', plat: 'LAT1', pakej: 'Basic Wash', status: 'Selesai', aktif: false, tarikh: '2026-12-14', tarikhBayar: '2026-12-14', jumlah: 50, latihan: true},
  [`${ML}/e`]: {no: 'ML005', plat: 'GHI3', pakej: 'Wash & Wax', status: 'Cuci', aktif: true, tarikh: '2026-12-14', jumlah: 45, masaDibuat: KINI - 30 * 60e3},
  [`${ML}/f`]: {no: 'ML099', plat: 'OLD9', pakej: 'Basic Wash', status: 'Siap', aktif: true, tarikh: '2026-12-12', jumlah: 15, masaDibuat: KINI - 2 * 86400e3, dibuatOleh: 'Ali'},
  [`${ML}/g`]: {no: 'ML010', plat: 'JKL4', pakej: 'Basic Wash', status: 'Selesai', aktif: false, tarikh: '2026-12-10', tarikhBayar: '2026-12-10', jumlah: 15, bayar: {kaedah: 'Kad'}},
  [`${LK}/h`]: {no: 'LK001', plat: 'MNO5', pakej: 'Premium Wash', status: 'Selesai', aktif: false, tarikh: '2026-12-14', tarikhBayar: '2026-12-14', jumlah: 30, bayar: {kaedah: 'Transfer'}},
  'lionsafari/mama-lion/tutup/2026-12-13': {tarikh: '2026-12-13', status: 'disahkan', ditutupOleh: 'Siti', masaTutup: KINI - 86400e3, laporan: {jumlah: 500, kereta: 20, tunai: 300, qr: 200, kad: 0, tf: 0, keluar: 50, bop: 350, dikira: 349, beza: -1, bayaran: [{nama: 'Ali', amaun: 40}]}},
  'akaun/mama-lion/entri/ls-2026-12-14': {jenis: 'jualan', tarikh: '2026-12-14', bulan: '2026-12', amaun: 40, kereta: 2},
  'akaun/mama-lion/entri/p1': {jenis: 'pembelian', tarikh: '2026-12-14', kategori: 'Sabun & Kimia', pembekal: 'Kedai Rahsia Sdn Bhd', amaun: 120, hutang: true},
  'akaun/mama-lion/entri/b1': {jenis: 'belanja', tarikh: '2026-12-13', kategori: 'Elektrik', perkara: 'Bil TNB', amaun: 300.5},
  'akaun/mama-lion/entri/pc1': {jenis: 'petty', petty_arah: 'keluar', tarikh: '2026-12-14', kategori: 'Makan', amaun: 20},
  'akaun/mama-lion/entri/pc2': {jenis: 'petty', petty_arah: 'masuk', tarikh: '2026-12-14', kategori: 'Top-up', amaun: 500},
  'akaun/mama-lion/entri/pd1': {jenis: 'pindahan', tarikh: '2026-12-14', kategori: 'Pengangkutan & Minyak', amaun: 80, keUnit: 'pejabat'},
  'akaun/mama-lion/entri/lama': {jenis: 'belanja', tarikh: '2026-11-01', kategori: 'Sewa', amaun: 2000},
  'ahli/TOKENRAHSIA': {kod: 'SMABC123', nama: 'Ahmad', telefon: '60123456789', ic: '900101-01-1234', emel: 'a@b.c', tarikhLahir: '1990-01-01', plat: ['WXY1234'], cop: [{t: KINI - 10 * 86400e3}, {t: KINI - 400 * 86400e3}], freeWash: [{guna: false, tamat: KINI + 1e9}, {guna: true, tamat: KINI + 1e9}], jumlahServis: 7, lawatan: [{t: KINI - 86400e3, rm: 25}, {t: KINI - 500 * 86400e3, rm: 99}], cawanganUtama: 'mama-lion'},
  // Kad belum dihantar: TOKENRAHSIA di atas tiada daftarOleh (tidak dikira)
  'ahli/K1': {nama: 'Baru ML', kod: 'SMK1', telefon: '60111111111', daftarOleh: 'Siti', daftarMasa: KINI - 3 * 3600e3, cawanganUtama: 'mama-lion'},
  'ahli/K2': {nama: 'Baru LK', kod: 'SMK2', telefon: '60122222222', daftarOleh: 'Kaunter', daftarMasa: KINI - 30 * 60e3, cawanganUtama: 'lion-king'},
  'ahli/K3': {nama: 'Lama MONZ', kod: 'SMK3', telefon: '60133333333', daftarOleh: 'import', daftarMasa: KINI - 40 * 86400e3, sumber: 'monz'},
  'ahli/K4': {nama: 'Sudah hantar', telefon: '60144444444', daftarOleh: 'Siti', daftarMasa: KINI - 86400e3, cawanganUtama: 'mama-lion', kadDihantar: {masa: KINI, oleh: 'Siti'}},
  'ahli/K5': {nama: 'Daftar sendiri', telefon: '60155555555', daftarOleh: 'pelanggan', daftarMasa: KINI, cawanganUtama: 'mama-lion'},
  'ahli/K6': {nama: 'Telefon salah', telefon: '0123', daftarOleh: 'Siti', daftarMasa: KINI, cawanganUtama: 'mama-lion'}
});

test('hari operasi: 03:59 MYT = semalam, 04:00 = hari ini', () => {
  assert.equal(A.hariOperasi(Date.parse('2026-12-13T19:59:00Z')), '2026-12-13');
  assert.equal(A.hariOperasi(Date.parse('2026-12-13T20:00:00Z')), '2026-12-14');
});

test('ringkasan hari: abaikan Batal & latihan, pecah ikut kaedah & cawangan', async () => {
  const [ml, lk] = await A.ringkasanHari(db, {tarikh: '2026-12-14'});
  assert.equal(ml.jualan, 40); assert.equal(ml.bilDibayar, 2);
  assert.deepEqual(ml.ikutKaedah, {'Tunai': 25, 'QR / eWallet': 15});
  assert.equal(ml.kenderaanMasuk, 3); assert.equal(ml.dibatalkan, 1); assert.equal(ml.tutupKaunter, 'belum');
  assert.equal(lk.cawangan, 'Lion King'); assert.equal(lk.jualan, 30);
});

test('ringkasan julat + had 62 hari', async () => {
  const [ml] = await A.ringkasanJulat(db, {cawangan: 'mama-lion', dari: '2026-12-08', hingga: '2026-12-14'});
  assert.equal(ml.jualan, 55); assert.equal(ml.ikutHari.length, 2); assert.equal(ml.ahli, 1);
  await assert.rejects(A.ringkasanJulat(db, {dari: '2026-01-01', hingga: '2026-12-31'}), /62 hari/);
});

test('queue & order tertunggak', async () => {
  const [q] = await A.queueSemasa(db, {cawangan: 'mama-lion'}, KINI);
  assert.equal(q.jumlahDalamQueue, 2); assert.equal(q.queue[1].minitDalamQueue, 30);
  const [t] = await A.orderTertunggak(db, {cawangan: 'mama-lion'}, KINI);
  assert.equal(t.bil, 1); assert.equal(t.order[0].no, 'ML099');
});

test('status tutup: jumlah sahaja, tiada nama/bayaran staf', async () => {
  const [r] = await A.statusTutup(db, {cawangan: 'mama-lion'}, KINI);
  assert.equal(r.rekod.length, 1); assert.equal(r.rekod[0].beza, -1);
  assert.ok(r.tiadaRekod.includes('2026-12-14'));
  assert.ok(!JSON.stringify(r).includes('Ali'));
});

test('cari ahli: PDPA — tiada token, IC, e-mel; telefon disorok', async () => {
  const r = await A.cariAhli(db, {plat: 'wxy 1234'}, KINI);
  assert.equal(r.length, 1); const s = JSON.stringify(r);
  for(const x of ['TOKENRAHSIA', '900101', 'a@b.c', '1990-01-01', '60123456789']) assert.ok(!s.includes(x), x);
  assert.equal(r[0].telefon, '6012****789');
  assert.equal(r[0].cop, 1); assert.equal(r[0].freeWashSedia, 1); assert.equal(r[0].lawatan12Bulan, 1);
  await assert.rejects(A.cariAhli(db, {plat: 'W'}), /plat/);
});

test('ringkasan akaun: jualan, pembelian, belanja + petty keluar; tiada pindahan/top-up/nama pembekal', async () => {
  const [ml] = await A.ringkasanAkaun(db, {cawangan: 'mama-lion', dari: '2026-12-08', hingga: '2026-12-14'});
  assert.equal(ml.jualan, 40); assert.equal(ml.pembelian, 120); assert.equal(ml.belanja, 320.5);
  assert.equal(ml.untungKasar, -80); assert.equal(ml.untungBersih, -400.5); assert.equal(ml.hutangPembekal, 120);
  assert.deepEqual(ml.belanjaIkutKategori, [{kategori: 'Elektrik', jumlah: 300.5}, {kategori: 'Makan', jumlah: 20}]);
  assert.deepEqual(ml.ikutHari, [{tarikh: '2026-12-13', jualan: 0, pembelian: 0, belanja: 300.5}, {tarikh: '2026-12-14', jualan: 40, pembelian: 120, belanja: 20}]);
  const s = JSON.stringify(ml); for(const x of ['Kedai Rahsia', 'Bil TNB']) assert.ok(!s.includes(x), x);
  const [lk] = await A.ringkasanAkaun(db, {cawangan: 'lion-king', dari: '2026-12-08', hingga: '2026-12-14'});
  assert.equal(lk.belanja, 0); assert.deepEqual(lk.ikutHari, []);
  await assert.rejects(A.ringkasanAkaun(db, {dari: '2026-01-01', hingga: '2026-12-31'}), /62 hari/);
});

test('kad belum dihantar: bilangan sahaja, logik sama seperti kaunter', async () => {
  const r = await A.kadBelumDihantar(db, {}, KINI);
  assert.equal(r.keseluruhanTanpaBertindih.jumlah, 3);
  const [ml, lk] = r.ikutCawangan;
  assert.equal(ml.cawangan, 'Mama Lion'); assert.equal(ml.jumlah, 2); assert.equal(ml.baharu7Hari, 1); assert.equal(ml.baharuLewatLebih2Jam, 1);
  assert.equal(ml.rekodLamaMONZ, 1); assert.equal(ml.tanpaCawanganUtama, 1);
  assert.equal(lk.jumlah, 2); assert.equal(lk.baharuLewatLebih2Jam, 0);
  const s = JSON.stringify(r); for(const x of ['Baru ML', 'SMK1', '60111111111', 'K1', 'Lama MONZ']) assert.ok(!s.includes(x), x);
  const [hanyaLK] = (await A.kadBelumDihantar(db, {cawangan: 'lion-king'}, KINI)).ikutCawangan;
  assert.equal(hanyaLK.jumlah, 2);
});

test('ringkasan ahli: bilangan sahaja ikut cawangan utama', async () => {
  const r = await A.ringkasanAhli(db, {}, KINI);
  assert.equal(r.jumlah.ahli, 7); assert.equal(r.jumlah.kadBelumDihantar, 3);
  const [ml, lk, tiada] = r.ikutCawangan;
  assert.equal(ml.ahli, 5); assert.equal(lk.ahli, 1); assert.equal(tiada.ahli, 1);
  assert.equal(ml.kadBelumDihantar, 1); assert.equal(lk.kadBelumLewat2Jam, 0); assert.equal(tiada.rekodLamaMONZ, 1);
  assert.equal(ml.aktif30Hari, 1); assert.equal(r.jumlah.freeWashBelumTebus, 1);
  const s = JSON.stringify(r); for(const x of ['Ahmad', 'Baru ML', 'SMK1', '60111111111', 'WXY1234', 'TOKENRAHSIA']) assert.ok(!s.includes(x), x);
  const hanyaLK = await A.ringkasanAhli(db, {cawangan: 'lion-king'}, KINI);
  assert.deepEqual(hanyaLK.ikutCawangan.map(c => c.id), ['lion-king', 'tiada']);
});

test('kunci: tolak tanpa/salah/pendek', () => {
  const k = 'x'.repeat(40);
  assert.equal(kunciSah('Bearer ' + k, k), true);
  assert.equal(kunciSah('Bearer salah', k), false);
  assert.equal(kunciSah(undefined, k), false);
  assert.equal(kunciSah('Bearer pendek', 'pendek'), false);
});

test('HTTP hujung ke hujung: 401 tanpa kunci, alat boleh dipanggil dengan kunci', async () => {
  const kunci = 'k'.repeat(48);
  const srv = binaHttp(db, kunci); await new Promise(r => srv.listen(0, r));
  const url = `http://127.0.0.1:${srv.address().port}/mcp`;
  try{
    const r401 = await fetch(url, {method: 'POST', headers: {'content-type': 'application/json'}, body: '{}'});
    assert.equal(r401.status, 401);
    const client = new Client({name: 'ujian', version: '1'});
    await client.connect(new StreamableHTTPClientTransport(new URL(url), {requestInit: {headers: {Authorization: 'Bearer ' + kunci}}}));
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map(t => t.name).sort(), ['cari_ahli', 'kad_belum_dihantar', 'order_tertunggak', 'queue_semasa', 'ringkasan_ahli', 'ringkasan_akaun_julat', 'ringkasan_jualan_hari', 'ringkasan_jualan_julat', 'status_tutup_kaunter']);
    assert.ok(tools.every(t => t.annotations?.readOnlyHint));
    const h = await client.callTool({name: 'ringkasan_jualan_hari', arguments: {cawangan: 'lion-king', tarikh: '2026-12-14'}});
    assert.equal(JSON.parse(h.content[0].text)[0].jualan, 30);
    const e = await client.callTool({name: 'cari_ahli', arguments: {plat: 'ZZZ999'}});
    assert.deepEqual(JSON.parse(e.content[0].text), []);
    await client.close();
  } finally { srv.close(); }
});

test('HTTP: kunci dalam URL /mcp/<kunci> (custom connector claude.ai)', async () => {
  const kunci = 'k'.repeat(48);
  const srv = binaHttp(db, kunci); await new Promise(r => srv.listen(0, r));
  const asas = `http://127.0.0.1:${srv.address().port}`;
  try{
    const salah = await fetch(`${asas}/mcp/${'x'.repeat(48)}`, {method: 'POST', headers: {'content-type': 'application/json'}, body: '{}'});
    assert.equal(salah.status, 401);
    assert.equal((await fetch(`${asas}/mcp/${kunci}/lain`, {method: 'POST'})).status, 404);
    const client = new Client({name: 'ujian-url', version: '1'});
    await client.connect(new StreamableHTTPClientTransport(new URL(`${asas}/mcp/${kunci}`)));
    const { tools } = await client.listTools();
    assert.equal(tools.length, 9);
    await client.close();
  } finally { srv.close(); }
});
