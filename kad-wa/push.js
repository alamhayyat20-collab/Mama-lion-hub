// =====================================================================
// push.js — Notifikasi push Apps Lion Members (Firebase Cloud Messaging, percuma)
//   • POST /push/daftar  ← Apps Lion Members: {k: token kad, fcm: token FCM, buang?: true}
//       Pelayan sahkan ahli/{k} wujud → simpan dalam ahli_push/{k}.peranti (Admin SDK sahaja;
//       pelanggan tidak boleh baca/tulis koleksi ini terus → TIADA perubahan Firestore Rules).
//   • jalanPush() (setiap /jalan, 2 minit): ahli yang dikemaskini sejak tanda air → jika ada ahli_push,
//       baca sejarah cop/Free Wash terbaru → hantar SATU notifikasi (cop terkini sahaja) ke setiap peranti.
//   • PUSH_AKTIF = tidak (lalai) | perintis (telefon PUSH_TELEFON sahaja) | ya
//   • Tiada data peribadi dalam repo. Kunci VAPID AWAM (PUSH_VAPID) & URL pelayan (PUSH_URL) dari env Cloud Run.
// =====================================================================
import { createHash } from 'node:crypto';
import { TOKEN_SAH } from './hantar.js';

const MINIT = 60e3, HARI = 864e5;
export const FCM_SAH = /^[A-Za-z0-9_:.\-]{20,4096}$/;
export const ASAL_LALAI = ['https://alamhayyat20-collab.github.io'];
const NAMA_CAW = {'mama-lion': 'Mama Lion', 'lion-king': 'Lion King'};

export function bacaTetapanPush(env = process.env){
  const mod = ['ya', 'perintis'].includes(env.PUSH_AKTIF) ? env.PUSH_AKTIF : 'tidak';
  const mula = Date.parse(env.PUSH_MULA || '');
  return {
    mod,
    mula: Number.isFinite(mula) ? mula : null,
    telefon: String(env.PUSH_TELEFON || '').split(',').map(x => x.replace(/\D/g, '')).filter(x => x.length >= 9),
    vapid: String(env.PUSH_VAPID || '').trim(),
    url: String(env.PUSH_URL || '').trim().replace(/\/+$/, ''),
    asal: env.PUSH_ASAL ? String(env.PUSH_ASAL).split(',').map(x => x.trim()).filter(Boolean) : ASAL_LALAI,
    had: Math.max(1, Math.min(300, Number(env.PUSH_HAD_SEKALI) || 100)),
    maxPeranti: 3
  };
}
/** Maklumat awam untuk tetapan_ahli/kadWa (dibaca Apps Lion Members). */
export const statusPush = tp => ({pushMod: tp.mod, pushVapid: tp.mod !== 'tidak' ? tp.vapid : '', pushUrl: tp.mod !== 'tidak' ? tp.url : ''});

const kunciPeranti = fcm => createHash('sha256').update(fcm).digest('hex').slice(0, 16);
const bolehHantar = (a, tp) => tp.mod === 'ya' || (tp.mod === 'perintis' && tp.telefon.includes(String(a?.telefon || '').replace(/\D/g, '')));

/** Daftar / buang peranti. Pulang {kod, badan}. */
export async function daftarPush(db, b, tp, kini = Date.now()){
  if(tp.mod === 'tidak') return {kod: 503, badan: {error: 'Notifikasi belum dibuka'}};
  const k = String(b?.k || ''), fcm = String(b?.fcm || '');
  if(!TOKEN_SAH.test(k) || !FCM_SAH.test(fcm)) return {kod: 400, badan: {error: 'data tidak sah'}};
  const ahli = await db.collection('ahli').doc(k).get();
  if(!ahli.exists) return {kod: 404, badan: {error: 'kad tidak dijumpai'}};
  const ref = db.collection('ahli_push').doc(k), h = kunciPeranti(fcm);
  await db.runTransaction(async tx => {
    const s = await tx.get(ref), p = {...(s.exists ? s.data().peranti || {} : {})};
    if(b.buang) delete p[h];
    else {
      p[h] = {fcm, masa: kini};
      Object.keys(p).sort((x, y) => p[y].masa - p[x].masa).slice(tp.maxPeranti).forEach(x => delete p[x]);
    }
    tx.set(ref, {peranti: p, akhir: s.exists ? s.data().akhir || kini : kini, dikemaskini: kini}, {merge: true});
  });
  return {kod: 200, badan: {ok: true, buang: !!b.buang}};
}

/** Kandungan notifikasi daripada satu rekod sejarah. kad = {saiz, ganjaranPada}. */
export function binaPush(a, s, kad = {saiz: 10, ganjaranPada: [5, 10]}){
  const caw = NAMA_CAW[s.cawangan] || 'Mama Lion', plat = String(s.plat || '').slice(0, 12);
  if(s.freeWash) return {tajuk: '🎁 Free Wash digunakan', isi: `Terima kasih kerana mencuci di ${caw}${plat ? ` (${plat})` : ''}. Jumpa lagi!`};
  const fw = (a.freeWash || []).find(f => f && f.dariOrder === s.id);
  if(fw){
    const n = (String(fw.sebab || '').match(/(\d+)/) || [])[1];
    return {tajuk: '🎉 Tahniah! Anda dapat 1 Free Wash', isi: `${n ? `Cop ke-${n}` : 'Cop'} di ${caw}${plat ? ` (${plat})` : ''}. Tunjukkan kad ahli di kaunter untuk tebus.`};
  }
  const n = (a.cop || []).length, saiz = kad.saiz || 10;
  const seterus = (kad.ganjaranPada || [saiz]).find(g => g > n) ?? saiz, lagi = Math.max(0, seterus - n);
  const rm = Number(s.jumlah) > 0 ? ` · RM${Number(s.jumlah).toFixed(Number(s.jumlah) % 1 ? 2 : 0)}` : '';
  return {tajuk: `⭐ Cop ${n}/${saiz} diterima — ${caw}`, isi: `${plat || 'Cucian'}${rm}. ${lagi ? `${lagi} cop lagi untuk Free Wash.` : 'Terima kasih!'}`};
}

const RALAT_TOKEN = ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token', 'messaging/invalid-argument'];

/** Satu pusingan. fcm = {hantar(token, mesej)}. */
export async function jalanPush(db, {fcm, tp, kini = Date.now(), log = console}){
  if(tp.mod === 'tidak' || tp.mula == null) return {push: tp.mod === 'tidak' ? 'mati' : 'PUSH_MULA belum ditetapkan'};
  const metaRef = db.collection('kad_wa').doc('push');
  const wm = Math.max(tp.mula, (await metaRef.get()).data?.()?.wm || 0);
  const dari = Math.max(tp.mula, wm - 10 * MINIT, kini - HARI);          // tindih 10 minit: sejarah ditulis sejurus selepas ahli
  const berubah = (await db.collection('ahli').where('dikemaskini', '>=', dari).limit(tp.had).get()).docs;
  let dihantar = 0, dibuang = 0, dilangkau = 0;
  if(berubah.length){
    const pushDocs = await db.getAll(...berubah.map(d => db.collection('ahli_push').doc(d.id)));
    const kadDoc = (await db.collection('tetapan_ahli').doc('kad').get()).data?.() || {};
    const saiz = Math.max(2, Math.min(20, parseInt(kadDoc.saiz) || 10));
    const g = (Array.isArray(kadDoc.ganjaranPada) ? kadDoc.ganjaranPada : [5, 10]).map(Number).filter(x => x > 0 && x <= saiz).sort((x, y) => x - y);
    const kad = {saiz, ganjaranPada: g.length ? g : [saiz]};
    for(let i = 0; i < berubah.length; i++){
      const p = pushDocs[i]; if(!p.exists) continue;
      const peranti = p.data().peranti || {}; if(!Object.keys(peranti).length) continue;
      const a = berubah[i].data();
      if(!bolehHantar(a, tp)){ dilangkau++; continue; }
      const sejak = Math.max(p.data().akhir || 0, tp.mula, kini - HARI);
      const sj = await db.collection('ahli').doc(berubah[i].id).collection('sejarah').where('masa', '>', sejak).orderBy('masa', 'desc').limit(1).get();
      if(sj.empty) continue;
      const s = {id: sj.docs[0].id, ...sj.docs[0].data()};
      const m = binaPush(a, s, kad), baki = {...peranti};
      for(const [h, x] of Object.entries(peranti)){
        try{ await fcm.hantar(x.fcm, {...m, pautan: './', tag: 'cop-' + s.id}); dihantar++; }
        catch(e){ if(RALAT_TOKEN.includes(e?.code)){ delete baki[h]; dibuang++; } else log.warn?.(`push ${a.kod || ''}: ${e?.code || e?.message}`); }
      }
      await p.ref.set({akhir: s.masa, peranti: baki, dihantar: (p.data().dihantar || 0) + 1, dikemaskini: kini}, {merge: true});
    }
  }
  await metaRef.set({wm: kini, dikemaskini: kini}, {merge: true});
  return {push: tp.mod, pushDihantar: dihantar, pushDibuang: dibuang, pushDilangkau: dilangkau};
}

/** Penghantar FCM sebenar (firebase-admin). Mesej data sahaja — sw.js Apps Lion Members yang papar notifikasi. */
export async function klienFCM(){
  const { getMessaging } = await import('firebase-admin/messaging');
  const m = getMessaging();
  return {hantar: (token, x) => m.send({token, data: {tajuk: x.tajuk, isi: x.isi, pautan: x.pautan || './', tag: x.tag || 'lion'},
    webpush: {headers: {Urgency: 'high', TTL: '86400'}}})};
}
