// =====================================================================
// server.js — "Kad WA": hantar kad Lion Members ke WhatsApp secara automatik selepas daftar
//   Hos: Google Cloud Run (projek lion-safari). Firestore melalui akaun servis Cloud Run (kad-wa).
//   POST /jalan     ← Cloud Scheduler setiap 2 minit, header  X-Kunci: <KAD_WA_KUNCI>
//   GET  /webhook   ← pengesahan webhook Meta (hub.verify_token = KAD_WA_KUNCI)
//   POST /push/daftar ← Apps Lion Members: daftar/buang peranti notifikasi push (CORS: PUSH_ASAL sahaja)
//   POST /webhook   ← status mesej: Meta terus (X-Hub-Signature-256 + WA_APP_SECRET)
//                     atau 360dialog (header X-Kunci yang ditetapkan dalam konfigurasi webhook 360dialog)
//                     atau YCloud (YCloud-Signature + WA_APP_SECRET = signing secret endpoint webhook YCloud)
//   WA_PENYEDIA = meta (lalai) | 360dialog | ycloud — 360dialog / ycloud untuk coexistence (nombor kedai sedia ada)
//   Rahsia (WA_TOKEN, WA_APP_SECRET, KAD_WA_KUNCI) dari Secret Manager — JANGAN simpan dalam repo.
// =====================================================================
import http from 'node:http';
import { timingSafeEqual, createHash, createHmac } from 'node:crypto';
import { bacaTetapan, jalan, terimaStatus } from './hantar.js';
import { bacaTetapanFW, jalanFW, statusNotisFW } from './fw.js';
import { klienWA } from './wa.js';
import { bacaTetapanPush, statusPush, daftarPush, jalanPush, klienFCM } from './push.js';

export const VERSI = '1.5.0';
const cincang = x => createHash('sha256').update(String(x)).digest();
export const samaSelamat = (a, b) => !!a && !!b && timingSafeEqual(cincang(a), cincang(b));
/** YCloud-Signature: t=<saat>,s=<hex HMAC-SHA256(rahsia, "<t>.<badan mentah>")>; tolak jika > 300 s. */
export function tandatanganYCloudSah(raw, header, rahsia, kini = Date.now()){
  if(!rahsia || !header) return false;
  const m = Object.fromEntries(String(header).split(',').map(x => x.trim().split('=')).filter(x => x.length === 2));
  const t = Number(m.t); if(!m.s || !Number.isFinite(t) || Math.abs(kini / 1000 - t) > 300) return false;
  const jangka = createHmac('sha256', rahsia).update(Buffer.concat([Buffer.from(`${m.t}.`), Buffer.from(raw)])).digest('hex');
  return samaSelamat(m.s, jangka);
}
export function tandatanganSah(raw, header, rahsia){
  if(!rahsia || !header) return false;
  const jangka = 'sha256=' + createHmac('sha256', rahsia).update(raw).digest('hex');
  return samaSelamat(header, jangka);
}

// 🤖 tetapan_ahli/kadWa — dibaca apps (Kaunter, Akaun, Geng Lion) untuk status "Kad automatik" (T8). Ditulis bila berubah
// atau setiap 6 jam (jimat tulisan). Tiada data peribadi: hidup/mati, MULA & tetingkap sahaja.
let statusAkhir = '', statusMasa = 0;
export async function tulisStatus(db, t, tf, log = console, kini = Date.now(), tp = null){
  const d = {aktif: !!(t.aktif && t.mula != null), mula: t.mula, tetingkapJam: t.tetingkapJam, daftarSendiri: t.daftarSendiri,
    fwAktif: !!(t.aktif && tf?.fwAktif && tf?.fwMula != null), ...statusPush(tp || bacaTetapanPush({})), versi: VERSI};
  const k = JSON.stringify(d);
  if(k === statusAkhir && kini - statusMasa < 6 * 3600e3) return false;
  try{ await db.collection('tetapan_ahli').doc('kadWa').set({...d, dikemaskini: kini}); statusAkhir = k; statusMasa = kini; return true; }
  catch(e){ log.warn?.('status kadWa: ' + e.message); return false; }
}

// Had kadar ringkas /push/daftar: 20 permintaan / minit / IP (memori sahaja; cukup untuk satu instance Cloud Run)
const kadar = new Map();
export function lepasHad(ip, kini = Date.now()){
  const x = kadar.get(ip); if(!x || kini - x.t > 60e3){ kadar.set(ip, {t: kini, n: 1}); if(kadar.size > 5000) kadar.clear(); return true; }
  return ++x.n <= 20;
}

export function binaHttp(db, {kunci, appSecret, wa, fcm = null, penyedia = 'meta', env = process.env, log = console}){
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const kors = {};
    const balas = (k, o, jenis = 'application/json') => { res.writeHead(k, {'content-type': jenis, ...kors}); res.end(typeof o === 'string' ? o : JSON.stringify(o)); };
    try{
      if(url.pathname === '/' || url.pathname === '/sihat') return balas(200, 'ok', 'text/plain');
      if(url.pathname === '/push/daftar'){
        const tp = bacaTetapanPush(env), asal = req.headers.origin || '';
        if(!tp.asal.includes(asal)) return balas(403, {error: 'asal tidak dibenarkan'});
        Object.assign(kors, {'access-control-allow-origin': asal, 'vary': 'Origin', 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400'});
        if(req.method === 'OPTIONS'){ res.writeHead(204, kors); return res.end(); }
        if(req.method !== 'POST') return balas(405, {error: 'POST sahaja'});
        const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
        if(!lepasHad(ip)) return balas(429, {error: 'terlalu banyak cubaan'});
        const bah = []; let n = 0;
        for await (const c of req){ n += c.length; if(n > 8192) return balas(413, {error: 'terlalu besar'}); bah.push(c); }
        let b; try{ b = JSON.parse(Buffer.concat(bah).toString('utf8')); }catch(_){ return balas(400, {error: 'bad json'}); }
        const r = await daftarPush(db, b, tp);
        return balas(r.kod, r.badan);
      }
      if(url.pathname === '/jalan'){
        if(req.method !== 'POST') return balas(405, {error: 'POST sahaja'});
        if(!samaSelamat(req.headers['x-kunci'], kunci)) return balas(401, {error: 'unauthorized'});
        const t = bacaTetapan(env), tf = bacaTetapanFW(env), tp = bacaTetapanPush(env);
        await tulisStatus(db, t, tf, log, Date.now(), tp);
        const r = await jalan(db, {wa, t, log});
        // Fasa 3: notis Free Wash — hanya jika kad tidak berhenti kerana ralat tetapan
        if(r.ok || r.mesej?.startsWith('MULA')){ try{ Object.assign(r, await jalanFW(db, {wa, tk: t, tf, log})); }catch(e){ log.error?.(e); r.fw = 'ralat'; } }
        // 🔔 Push Lion Members — bebas daripada WhatsApp (tidak bergantung AKTIF)
        if(fcm){ try{ Object.assign(r, await jalanPush(db, {fcm, tp, log})); }catch(e){ log.error?.(e); r.push = 'ralat'; } }
        log.info?.(JSON.stringify(r));
        return balas(r.ok || r.mesej?.startsWith('MULA') ? 200 : 500, r);
      }
      if(url.pathname === '/webhook'){
        if(req.method === 'GET'){
          const q = url.searchParams;
          if(q.get('hub.mode') === 'subscribe' && samaSelamat(q.get('hub.verify_token'), kunci)) return balas(200, q.get('hub.challenge') || '', 'text/plain');
          return balas(403, 'forbidden', 'text/plain');
        }
        if(req.method !== 'POST') return balas(405, {error: 'GET/POST sahaja'});
        const bah = []; let n = 0;
        for await (const c of req){ n += c.length; if(n > 1e6) return balas(413, {error: 'terlalu besar'}); bah.push(c); }
        const raw = Buffer.concat(bah);
        const sah = penyedia === '360dialog' ? samaSelamat(req.headers['x-kunci'], kunci)
          : penyedia === 'ycloud' ? tandatanganYCloudSah(raw, req.headers['ycloud-signature'], appSecret)
          : tandatanganSah(raw, req.headers['x-hub-signature-256'], appSecret);
        if(!sah) return balas(401, {error: 'tidak sah'});
        let j; try{ j = JSON.parse(raw.toString('utf8')); }catch(_){ return balas(400, {error: 'bad json'}); }
        // Balas 200 serta-merta (360dialog mahu jawapan < ~80 ms), kemudian proses status
        balas(200, {ok: true});
        try{ await terimaStatus(db, j, {log, statusLain: statusNotisFW}); }catch(e){ log.error?.(e); }
        return;
      }
      return balas(404, {error: 'tiada'});
    }catch(e){ log.error?.(e); if(!res.headersSent) balas(500, {error: 'ralat dalaman'}); }
  });
}

if(process.argv[1] && import.meta.url === `file://${process.argv[1]}`){
  const { initializeApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  initializeApp({projectId: process.env.FIREBASE_PROJECT || 'lion-safari'});
  const kunci = (process.env.KAD_WA_KUNCI || '').trim();
  if(kunci.length < 32){ console.error('KAD_WA_KUNCI tiada atau terlalu pendek (min 32 aksara)'); process.exit(1); }
  const t = bacaTetapan();
  // Tanpa token Meta, pelayan masih boleh jalan dalam mod cubaan (AKTIF bukan 'ya')
  const penyedia = (process.env.WA_PENYEDIA || 'meta').trim();
  let wa;
  try{ wa = klienWA({penyedia, token: (process.env.WA_TOKEN || '').trim(), phoneId: (process.env.WA_PHONE_ID || '').trim(), dari: (process.env.WA_DARI || '').trim(), versi: process.env.WA_VERSI || undefined}); }
  catch(e){ console.warn(e.message); wa = {hantar: async () => { throw {kod: 190, mesej: e.message}; }}; }
  const port = Number(process.env.PORT) || 8080;
  let fcm = null; try{ fcm = await klienFCM(); }catch(e){ console.warn('FCM: ' + e.message); }
  binaHttp(getFirestore(), {kunci, appSecret: (process.env.WA_APP_SECRET || '').trim(), wa, fcm, penyedia})
    .listen(port, () => console.log(`Kad WA v${VERSI} (${penyedia}) di port ${port} · ${t.aktif ? 'AKTIF' : 'mod cubaan (tiada mesej dihantar)'} · mula ${t.mula ? new Date(t.mula).toISOString() : 'BELUM DITETAPKAN'}`));
}
