// =====================================================================
// server.js — pelayan MCP "Kaunter Lion Safari" (BACA SAHAJA) untuk custom connector Claude
//   Hos: Google Cloud Run (projek Firebase lion-safari). Log masuk Firestore melalui akaun servis Cloud Run.
//   Pengesahan: header  Authorization: Bearer <MCP_KUNCI>  (kunci dari Secret Manager — JANGAN simpan dalam repo)
// =====================================================================
import http from 'node:http';
import { timingSafeEqual, createHash } from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import * as A from './alat.js';

const VERSI = '1.2.0';
const cawEnum = z.enum(['mama-lion', 'lion-king', 'semua']).optional().describe('mama-lion, lion-king atau semua (lalai: semua)');
const tarikh = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export function binaServer(db){
  const s = new McpServer({name: 'kaunter-lion-safari', version: VERSI},
    {instructions: 'Data Kaunter Mama Lion & Lion King Premium Carwash (baca sahaja). Tarikh ialah "hari operasi" Malaysia: 00:00–03:59 dikira hari sebelumnya. Jumlah dalam RM. Angka rasmi untuk akaun/audit tetap dari apps Akaun.'});
  const balas = f => async args => {
    try{ return {content: [{type: 'text', text: JSON.stringify(await f(args), null, 1)}]}; }
    catch(e){ return {isError: true, content: [{type: 'text', text: 'Ralat: ' + e.message}]}; }
  };
  const ro = {readOnlyHint: true, openWorldHint: false};
  s.registerTool('ringkasan_jualan_hari', {title: 'Ringkasan jualan sehari',
    description: 'Jualan, bilangan kenderaan, kaedah bayaran, pakej dan status Tutup Kaunter bagi satu hari operasi.',
    inputSchema: {cawangan: cawEnum, tarikh: tarikh.optional().describe('YYYY-MM-DD (lalai: hari operasi kini)')}, annotations: ro},
    balas(a => A.ringkasanHari(db, a)));
  s.registerTool('ringkasan_jualan_julat', {title: 'Ringkasan jualan bagi julat tarikh',
    description: 'Jumlah jualan, purata sehari, pecahan ikut hari, kaedah bayaran, pakej dan ahli vs bukan ahli (maks 62 hari).',
    inputSchema: {cawangan: cawEnum, dari: tarikh.describe('YYYY-MM-DD'), hingga: tarikh.describe('YYYY-MM-DD')}, annotations: ro},
    balas(a => A.ringkasanJulat(db, a)));
  s.registerTool('queue_semasa', {title: 'Queue kenderaan semasa',
    description: 'Kenderaan yang sedang aktif di kaunter (Menunggu/Cuci/Kering/QC/Siap) dengan masa menunggu.',
    inputSchema: {cawangan: cawEnum}, annotations: ro},
    balas(a => A.queueSemasa(db, a)));
  s.registerTool('order_tertunggak', {title: 'Order tertunggak',
    description: 'Order yang masih aktif dari hari operasi sebelumnya (belum dibayar/dibatalkan) — punca biasa Tutup Kaunter tersekat.',
    inputSchema: {cawangan: cawEnum}, annotations: ro},
    balas(a => A.orderTertunggak(db, a)));
  s.registerTool('status_tutup_kaunter', {title: 'Status Tutup Kaunter',
    description: 'Status Tutup Kaunter (draf/dihantar/disahkan), jumlah tunai/QR/kad/transfer, baki dijangka vs dikira dan beza. Lalai 7 hari terakhir.',
    inputSchema: {cawangan: cawEnum, dari: tarikh.optional(), hingga: tarikh.optional()}, annotations: ro},
    balas(a => A.statusTutup(db, a)));
  s.registerTool('cari_ahli', {title: 'Cari ahli Safari Members',
    description: 'Cari ahli ikut nombor plat: cop, Free Wash sedia, lawatan & belanja 12 bulan. Telefon disorok; tiada IC/e-mel (PDPA).',
    inputSchema: {plat: z.string().min(3).describe('Nombor plat, cth WXY1234')}, annotations: ro},
    balas(a => A.cariAhli(db, a)));
  s.registerTool('ringkasan_akaun_julat', {title: 'Ringkasan apps Akaun bagi julat tarikh',
    description: 'Dari apps Akaun: jualan, pembelian, belanja (termasuk petty cash keluar), untung kasar & bersih, jumlah ikut kategori dan pecahan ikut hari (maks 62 hari). Jumlah sahaja; tiada nama pembekal atau penerima.',
    inputSchema: {cawangan: cawEnum, dari: tarikh.describe('YYYY-MM-DD'), hingga: tarikh.describe('YYYY-MM-DD')}, annotations: ro},
    balas(a => A.ringkasanAkaun(db, a)));
  s.registerTool('kad_belum_dihantar', {title: 'Kad ahli belum dihantar',
    description: 'Bilangan ahli Safari Members yang didaftar di kaunter / Akaun / rekod lama tetapi kad digital belum dihantar (sama seperti butang "Belum terima kad" di kaunter), ikut cawangan: jumlah, baharu 7 hari, lewat lebih 2 jam, rekod lama MONZ. Bilangan sahaja; tiada nama, telefon atau kod ahli (PDPA).',
    inputSchema: {cawangan: cawEnum}, annotations: ro},
    balas(a => A.kadBelumDihantar(db, a)));
  s.registerTool('ringkasan_ahli', {title: 'Ringkasan Safari Members',
    description: 'Dashboard Safari Members (sama seperti 📊 Dashboard di kaunter): jumlah ahli ikut cawangan utama, ahli baharu hari ini / 7 hari / bulan ini, kad digital belum dihantar (dan lewat lebih 2 jam), ahli aktif 30 hari vs senyap, hampir Free Wash (tinggal 1 cop), Free Wash belum ditebus dan Free Wash ditebus bulan ini ikut cawangan. Bilangan sahaja; tiada nama, telefon atau kod ahli (PDPA).',
    inputSchema: {cawangan: cawEnum}, annotations: ro},
    balas(a => A.ringkasanAhli(db, a)));
  return s;
}

const cincang = x => createHash('sha256').update(String(x)).digest();
export function kunciSah(header, kunci){
  if(!kunci || kunci.length < 32) return false;   // kunci mesti panjang
  const m = /^Bearer\s+(.+)$/i.exec(header || '');
  return !!m && timingSafeEqual(cincang(m[1].trim()), cincang(kunci));
}

export function binaHttp(db, kunci){
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    if(url.pathname === '/' || url.pathname === '/sihat'){ res.writeHead(200, {'content-type': 'text/plain'}); return res.end('ok'); }
    // Dua cara: /mcp + header "Authorization: Bearer <kunci>", atau /mcp/<kunci> (untuk custom connector claude.ai — URL itu sendiri rahsia)
    const mKunci = /^\/mcp\/([^/]+)\/?$/.exec(url.pathname);
    if(url.pathname !== '/mcp' && !mKunci){ res.writeHead(404); return res.end(); }
    const auth = mKunci ? 'Bearer ' + decodeURIComponent(mKunci[1]) : req.headers.authorization;
    if(!kunciSah(auth, kunci)){ res.writeHead(401, {'content-type': 'application/json'}); return res.end('{"error":"unauthorized"}'); }
    if(req.method !== 'POST'){ res.writeHead(405, {allow: 'POST'}); return res.end(); }
    let body = '';
    for await (const c of req){ body += c; if(body.length > 1e6){ res.writeHead(413); return res.end(); } }
    let json; try{ json = JSON.parse(body); }catch(_){ res.writeHead(400); return res.end('bad json'); }
    // Tanpa sesi (stateless): satu pelayan & transport bagi setiap permintaan
    const server = binaServer(db);
    const transport = new StreamableHTTPServerTransport({sessionIdGenerator: undefined, enableJsonResponse: true});
    res.on('close', () => { transport.close(); server.close(); });
    try{ await server.connect(transport); await transport.handleRequest(req, res, json); }
    catch(e){ console.error(e); if(!res.headersSent){ res.writeHead(500); res.end(); } }
  });
}

if(process.argv[1] && import.meta.url === `file://${process.argv[1]}`){
  const { initializeApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  initializeApp({projectId: process.env.FIREBASE_PROJECT || 'lion-safari'});
  const kunci = (process.env.MCP_KUNCI || '').trim();
  if(kunci.length < 32){ console.error('MCP_KUNCI tiada atau terlalu pendek (min 32 aksara)'); process.exit(1); }
  const port = Number(process.env.PORT) || 8080;
  binaHttp(getFirestore(), kunci).listen(port, () => console.log(`MCP Kaunter v${VERSI} di port ${port}`));
}
