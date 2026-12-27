// =====================================================================
// fw.js — Fasa 3: notis Free Wash automatik melalui WhatsApp (templat Utility Meta, melalui YCloud)
//   • LAYAK  : Free Wash baharu hasil cop (sebab "Cop ke-N") → templat free_wash_layak
//              {{1}} nama · {{2}} cop ke-N · {{3}} tarikh luput · butang URL kad (?k=token)
//   • INGAT  : Free Wash belum ditebus yang luput dalam FW_INGAT_HARI (lalai 14) hari → templat free_wash_peringatan
//              {{1}} nama · {{2}} tarikh luput · butang URL kad. Sekali sahaja setiap Free Wash; sekali imbasan sehari.
//   • Tiada perubahan Firestore Rules: rekod notis dalam ahli.notisFW.{fwId}.{layak|ingat} (ditulis perkhidmatan ini
//     sahaja; apps tidak menulis medan ini) & kad_wa_mesej/{mesejId} (untuk webhook status).
//   • Hidup hanya bila AKTIF=ya DAN FW_AKTIF=ya; selain itu mod cubaan (log sahaja). Tanpa FW_MULA → tiada apa dibuat.
//   • Ahli 'tidak mahu WhatsApp' / telefon tidak sah dilangkau. Dalam JAM_HANTAR sahaja.
// =====================================================================
import { bersih, telefonSah, TOKEN_SAH, dalamJamHantar, tarikhMY, kelasRalat, RalatTetapan, MINIT } from './hantar.js';

const HARI = 864e5;
const BLN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
/** Tarikh Malaysia ringkas: 27 Dis 2027 */
export const tarikhPapar = ms => { const d = new Date(ms + 8 * 3600e3); return `${d.getUTCDate()} ${BLN[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
export const copKe = fw => (String(fw?.sebab || '').match(/^Cop ke-(\d+)$/) || [])[1] || '';

export function bacaTetapanFW(env = process.env){
  const mula = Date.parse(env.FW_MULA || '');
  return {
    fwAktif: env.FW_AKTIF === 'ya',
    fwMula: Number.isFinite(mula) ? mula : null,
    templatLayak: env.WA_TEMPLAT_FW || 'free_wash_layak',
    templatIngat: env.WA_TEMPLAT_INGAT || 'free_wash_peringatan',
    ingatHari: Math.max(1, Math.min(60, Number(env.FW_INGAT_HARI) || 14)),
    ingatSehari: Math.max(0, Math.min(500, env.FW_INGAT_SEHARI === undefined ? 50 : Number(env.FW_INGAT_SEHARI) || 0)),
    layakHari: Math.max(1, Math.min(14, Number(env.FW_LAYAK_HARI) || 3)),          // Free Wash lebih lama daripada ini tidak dinotis 'layak'
    hadFW: Math.max(1, Math.min(50, Number(env.FW_HAD_SEKALI) || 20))
  };
}

function semakAhli(a){
  if(!a) return 'tiada';
  if(!telefonSah(a.telefon)) return 'telefon-tidak-sah';
  if(a.setujuWA === false || a.persetujuan?.wa === false) return 'tolak-whatsapp';
  return null;
}
/** Free Wash yang layak notis 'layak' (baru diperoleh daripada cop, belum ditebus, belum luput, belum dinotis). */
export function fwLayak(a, t, kini){
  if(semakAhli(a) || t.fwMula == null) return [];
  const dari = Math.max(t.fwMula, kini - t.layakHari * HARI);
  return (a.freeWash || []).filter(f => f?.id && /^[A-Za-z0-9]+$/.test(f.id) && !f.guna && f.tamat > kini && f.t >= dari && copKe(f)
    && f.dariOrder !== 'kad-lama'          // pindah kad lama: pelanggan berada di kaunter, dimaklumkan terus
    && !a.notisFW?.[f.id]?.layak);
}
/** Free Wash yang perlu peringatan (luput dalam ingatHari, belum ditebus, belum diperingatkan; sekurang-kurangnya 1 hari lagi). */
export function fwIngat(a, t, kini){
  if(semakAhli(a) || t.fwMula == null) return [];
  return (a.freeWash || []).filter(f => f?.id && /^[A-Za-z0-9]+$/.test(f.id) && !f.guna && f.tamat > kini + HARI && f.tamat <= kini + t.ingatHari * HARI
    && !a.notisFW?.[f.id]?.ingat
    // Free Wash yang baru diperoleh dalam tempoh peringatan (tempoh pendek) — cukup dengan notis 'layak'
    && !(a.notisFW?.[f.id]?.layak && f.tamat - (a.notisFW[f.id].layak.masa || 0) <= t.ingatHari * HARI));
}

export function binaMesejFW(id, a, fw, jenis, t, bahasa = 'ms'){
  if(!TOKEN_SAH.test(id)) throw new Error('token kad tidak sah');
  const nama = bersih(a.nama) || 'Pelanggan', luput = tarikhPapar(fw.tamat);
  const isi = jenis === 'layak' ? [nama, copKe(fw) || '-', luput] : [nama, luput];
  return {
    messaging_product: 'whatsapp', recipient_type: 'individual', to: a.telefon, type: 'template',
    template: {name: jenis === 'layak' ? t.templatLayak : t.templatIngat, language: {code: bahasa}, components: [
      {type: 'body', parameters: isi.map(x => ({type: 'text', text: x}))},
      {type: 'button', sub_type: 'url', index: '0', parameters: [{type: 'text', text: id}]}]}
  };
}

/** Hantar satu notis (tuntut dalam transaksi → hantar → rekod). Pulangkan hasil. */
export async function hantarNotis(db, id, fwId, jenis, {wa, t, kini = Date.now(), log = console, aktif}){
  const ref = db.collection('ahli').doc(id), medan = `notisFW.${fwId}.${jenis}`;
  const tuntut = await db.runTransaction(async tx => {
    const s = await tx.get(ref); if(!s.exists) return {sebab: 'tiada'};
    const a = s.data(), senarai = jenis === 'layak' ? fwLayak(a, t, kini) : fwIngat(a, t, kini);
    const fw = senarai.find(f => f.id === fwId);
    if(!fw) return {sebab: a.notisFW?.[fwId]?.[jenis] ? 'sudah' : 'tidak-layak'};
    if(aktif) tx.update(ref, {[medan]: {status: 'menghantar', masa: kini}});
    return {a, fw};
  });
  if(!tuntut.a) return {id, fwId, jenis, hasil: 'langkau', sebab: tuntut.sebab};
  const {a, fw} = tuntut, body = binaMesejFW(id, a, fw, jenis, t, t.bahasa);
  if(!aktif){ log.info?.(`[cubaan] akan hantar notis Free Wash (${jenis}) kepada ${a.kod || ''}, luput ${tarikhPapar(fw.tamat)}`); return {id, fwId, jenis, hasil: 'cubaan'}; }
  try{
    const {mesejId} = await wa.hantar(body);
    await ref.update({[medan]: {status: 'dihantar', masa: kini, mesejId: mesejId || ''}});
    if(mesejId) await db.collection('kad_wa_mesej').doc(mesejId).set({ahliId: id, fwId, jenis, masa: kini});
    await db.collection('ahli_log').add({ahliId: id, kod: a.kod || '', tindakan: jenis === 'layak' ? 'Notis Free Wash' : 'Peringatan Free Wash luput',
      butiran: `WhatsApp automatik · luput ${tarikhPapar(fw.tamat)}`, oleh: 'WhatsApp automatik', masa: kini});
    return {id, fwId, jenis, hasil: 'dihantar'};
  }catch(e){
    const kelas = kelasRalat(e), sebab = bersih(`${e?.kod ?? ''} ${e?.mesej ?? e?.message ?? ''}`, 200);
    if(kelas === 'tetapan'){
      // Lepaskan tuntutan (null = belum dinotis) supaya dicuba semula selepas tetapan / templat dibaiki
      await ref.update({[medan]: null}).catch(() => {});
      throw new RalatTetapan(`Tetapan WhatsApp (notis Free Wash) bermasalah: ${sebab}`);
    }
    // Notis bukan kritikal: gagal = tidak dicuba lagi (elak mesej berganda); staf masih boleh maklumkan di kaunter
    await ref.update({[medan]: {status: 'gagal', masa: kini, sebab}}).catch(() => {});
    log.warn?.(`notis FW ${a.kod || id.slice(0, 4)} (${jenis}): gagal (${sebab})`);
    return {id, fwId, jenis, hasil: 'gagal', sebab};
  }
}

/**
 * Satu pusingan notis Free Wash (dipanggil selepas jalan() kad).
 *   tk = tetapan kad (bacaTetapan) — guna aktif, jamHantar, bahasa
 *   tf = tetapan Free Wash (bacaTetapanFW)
 */
export async function jalanFW(db, {wa, tk, tf, kini = Date.now(), log = console}){
  if(tf.fwMula == null) return {fw: 'mati'};
  const t = {...tk, ...tf}, aktif = tk.aktif && tf.fwAktif, hasil = [];
  if(!dalamJamHantar(t, kini)) return {fw: 'luar-waktu'};
  let ralat = '';
  const satu = async (id, fwId, jenis) => {
    try{ hasil.push(await hantarNotis(db, id, fwId, jenis, {wa, t, kini, log, aktif})); return true; }
    catch(e){ if(e instanceof RalatTetapan){ log.error?.(e.message); ralat = e.message; return false; } throw e; }
  };

  // 1) LAYAK — hanya ahli yang berubah sejak tanda air (cop baharu menukar 'dikemaskini'); bacaan Firestore kecil
  const metaL = db.collection('kad_wa').doc('fw'), mL = (await metaL.get()).data?.() || {};
  const sehingga = Math.max(tf.fwMula, Number(mL.sehingga) || 0) - 10 * MINIT;   // 10 minit bertindih (jam peranti berbeza)
  const docs = (await db.collection('ahli').where('dikemaskini', '>=', sehingga).get()).docs;
  const calon = [];
  for(const d of docs) for(const f of fwLayak(d.data(), t, kini)) calon.push([d.id, f.id]);
  for(const [id, fwId] of calon.slice(0, tf.hadFW)) if(!await satu(id, fwId, 'layak')) return {fw: 'ralat', mesej: ralat, hasil};
  if(calon.length <= tf.hadFW) await metaL.set({sehingga: kini, dikemaskini: kini});   // baki (jika > had) diambil pusingan seterusnya

  // 2) INGAT — imbas sekali sehari (selepas waktu hantar bermula), had sehari
  let ingat = 0;
  if(tf.ingatSehari > 0){
    const metaI = db.collection('kad_wa').doc('fw_ingat'), hari = tarikhMY(kini), mI = (await metaI.get()).data?.() || {};
    if(mI.tarikh !== hari){
      const senarai = [];
      for(const d of (await db.collection('ahli').get()).docs) for(const f of fwIngat(d.data(), t, kini)) senarai.push([d.id, f.id, f.tamat]);
      senarai.sort((x, y) => x[2] - y[2]);   // luput paling hampir dahulu
      for(const [id, fwId] of senarai.slice(0, tf.ingatSehari)){
        const n = hasil.length;
        if(!await satu(id, fwId, 'ingat')) return {fw: 'ralat', mesej: ralat, hasil};
        if(['dihantar', 'cubaan'].includes(hasil[n]?.hasil)) ingat++;
      }
      await metaI.set({tarikh: hari, calon: senarai.length, bil: ingat, dikemaskini: kini});
    }
  }
  const kira = hasil.reduce((m, h) => (m[`${h.jenis}-${h.hasil}`] = (m[`${h.jenis}-${h.hasil}`] || 0) + 1, m), {});
  return {fw: aktif ? 'aktif' : 'cubaan', calonLayak: calon.length, ingat, kira};
}

/** Webhook: status mesej notis Free Wash (kad_wa_mesej/{mesejId}). Pulangkan true jika mesej ini notis FW. */
export async function statusNotisFW(db, x){
  const s = await db.collection('kad_wa_mesej').doc(x.id).get();
  if(!s.exists) return false;
  const {ahliId, fwId, jenis} = s.data() || {};
  if(!ahliId || !/^[A-Za-z0-9]+$/.test(fwId || '') || !['layak', 'ingat'].includes(jenis)) return true;
  const st = x.status === 'failed' ? 'gagal-sampai' : x.status === 'read' ? 'dibaca' : 'sampai';
  const medan = `notisFW.${fwId}.${jenis}`, upd = {[`${medan}.status`]: st, [`${medan}.dikemaskini`]: Date.now()};
  if(x.status === 'failed'){ const e = x.errors?.[0] || {}; upd[`${medan}.sebab`] = bersih(`${e.code ?? ''} ${e.title ?? ''}`, 200); }
  await db.collection('ahli').doc(ahliId).update(upd).catch(() => {});
  return true;
}
