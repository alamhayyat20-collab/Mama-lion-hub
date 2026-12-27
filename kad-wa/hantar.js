// =====================================================================
// hantar.js — logik penghantaran kad Lion Members ke WhatsApp (WhatsApp Business Platform / Cloud API)
//   • Cari ahli BAHARU yang didaftar di kaunter / Akaun (bukan daftar sendiri) & kad belum dihantar.
//   • Tuntut ahli dalam transaksi (elak hantar dua kali), hantar templat, tanda kadDihantar.
//   • Ahli yang didaftar sebelum MULA TIDAK PERNAH dihantar (senarai lama 906 kekal keputusan Dato').
//   • AKTIF !== 'ya' → mod cubaan: tiada mesej dihantar, tiada perubahan pada ahli (log sahaja).
// =====================================================================

export const MINIT = 60e3;
export const telefonSah = t => /^601\d{8,9}$/.test(String(t || ''));
const NAMA_CAW = {'mama-lion': 'Mama Lion', 'lion-king': 'Lion King'};
export const TOKEN_SAH = /^[A-Za-z0-9]{20,40}$/;

/** Teks parameter templat: Meta menolak baris baharu, tab & > 4 ruang berturut. */
export function bersih(s, had = 60){
  const t = String(s ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
  return t.slice(0, had);
}

/** Tetapan dari env (rahsia datang dari Secret Manager sebagai env). */
export function bacaTetapan(env = process.env){
  const mula = Date.parse(env.MULA || '');
  return {
    aktif: env.AKTIF === 'ya',
    mula: Number.isFinite(mula) ? mula : null,            // wajib: tanpa MULA, tiada apa dihantar
    tetingkapJam: Math.max(1, Number(env.TETINGKAP_JAM) || 24),
    hadSekali: Math.max(1, Math.min(50, Number(env.HAD_SEKALI) || 20)),
    templat: env.WA_TEMPLAT || 'kad_lion_members',
    // Isian badan templat, ikut susunan {{1}}, {{2}}, …: nama, kod, cawangan (lalai: nama,kod — ayat 2 isian Lion Members)
    param: String(env.WA_PARAM || 'nama,kod').split(',').map(x => x.trim()).filter(x => ['nama', 'kod', 'cawangan'].includes(x)),
    bahasa: env.WA_BAHASA || 'ms',
    cubaanMaks: Math.max(1, Number(env.CUBAAN_MAKS) || 3)
  };
}

/** Patutkah ahli ini dihantar sekarang? Pulangkan sebab jika tidak. */
export function layak(a, t, kini){
  if(!a) return 'tiada';
  if(a.kadDihantar) return 'sudah-dihantar';
  if(!a.daftarOleh || a.daftarOleh === 'pelanggan') return 'daftar-sendiri';
  if(t.mula == null || !(a.daftarMasa >= t.mula)) return 'sebelum-mula';
  if(a.daftarMasa < kini - t.tetingkapJam * 3600e3) return 'terlalu-lama';
  if(!telefonSah(a.telefon)) return 'telefon-tidak-sah';
  if(a.setujuWA === false || a.persetujuan?.wa === false) return 'tolak-whatsapp';   // pelanggan pilih 'tidak mahu WhatsApp'
  const w = a.waAuto;
  if(w){
    if(w.status === 'menghantar') return (kini - (w.masa || 0) > 10 * MINIT) ? 'tergantung' : 'sedang-dihantar';
    if(w.status === 'cuba-lagi'){
      if((w.cubaan || 0) >= t.cubaanMaks) return 'cubaan-habis';
      if(kini < (w.masa || 0) + 5 * MINIT * 2 ** ((w.cubaan || 1) - 1)) return 'tunggu-cuba-lagi';
      return null;
    }
    return 'status-' + w.status;   // dihantar, gagal, tidak-pasti, sampai, dibaca, gagal-sampai
  }
  return null;
}

const isian = {
  nama: a => bersih(a.nama) || 'Pelanggan',
  kod: a => bersih(a.kod, 20) || '-',
  cawangan: a => NAMA_CAW[a.cawanganUtama] || 'Mama Lion & Lion King'
};
/** Badan permintaan Cloud API (templat utiliti). Butang URL: .../pelanggan/?k={{1}} → {{1}} = token kad. */
export function binaMesej(id, a, t){
  if(!TOKEN_SAH.test(id)) throw new Error('token kad tidak sah');
  return {
    messaging_product: 'whatsapp', recipient_type: 'individual', to: a.telefon, type: 'template',
    template: {name: t.templat, language: {code: t.bahasa}, components: [
      {type: 'body', parameters: (t.param?.length ? t.param : ['nama', 'kod']).map(p => ({type: 'text', text: isian[p](a)}))},
      {type: 'button', sub_type: 'url', index: '0', parameters: [{type: 'text', text: id}]}]}
  };
}

// Kod ralat Graph API → tindakan. https://developers.facebook.com/documentation/business-messaging/whatsapp/support/error-codes
const RALAT_TETAPAN = new Set([0, 3, 10, 100, 190, 200, 368, 131031, 131042, 131045, 131051, 132000, 132001, 132005, 132007, 132012, 132015, 132016, 133010]);
const RALAT_SEMENTARA = new Set([1, 2, 4, 80007, 130429, 131000, 131016, 131048, 131056, 133004]);
export function kelasRalat(e){
  if(e?.rangkaian) return 'sementara';
  const k = Number(e?.kod);
  if(RALAT_TETAPAN.has(k)) return 'tetapan';     // token / templat / akaun bermasalah → henti semua, jangan salahkan ahli
  if(e?.http === 401 || e?.http === 403) return 'tetapan';   // token / kunci API 360dialog salah
  if(RALAT_SEMENTARA.has(k) || e?.http === 429 || e?.http >= 500) return 'sementara';
  return 'kekal';                                 // cth 131026 tiada WhatsApp → staf hantar manual
}
export class RalatTetapan extends Error {}

/**
 * Hantar kad kepada SATU ahli. Pulangkan {id, hasil}.
 * wa.hantar(body) → {mesejId} atau throw {kod, http, mesej, rangkaian}
 */
export async function hantarSatu(db, id, {wa, t, kini = Date.now(), log = console}){
  const ref = db.collection('ahli').doc(id);
  // 1) Tuntut dalam transaksi
  const tuntut = await db.runTransaction(async tx => {
    const s = await tx.get(ref); if(!s.exists) return {sebab: 'tiada'};
    const a = s.data(), sebab = layak(a, t, kini);
    if(sebab === 'tergantung' && t.aktif){
      // Proses sebelum ini terhenti semasa menghantar — mungkin sudah sampai. Jangan hantar lagi; staf semak.
      tx.update(ref, {'waAuto.status': 'tidak-pasti', 'waAuto.sebab': 'terhenti semasa menghantar', 'waAuto.masa': kini});
      return {sebab};
    }
    if(sebab) return {sebab};
    if(t.aktif) tx.update(ref, {waAuto: {status: 'menghantar', masa: kini, cubaan: (a.waAuto?.cubaan || 0) + 1}});
    return {a};
  });
  if(!tuntut.a) return {id, hasil: 'langkau', sebab: tuntut.sebab};
  const a = tuntut.a, cubaan = (a.waAuto?.cubaan || 0) + 1, body = binaMesej(id, a, t);
  if(!t.aktif){ log.info?.(`[cubaan] akan hantar kad ${a.kod || ''} (${NAMA_CAW[a.cawanganUtama] || 'tiada cawangan'})`); return {id, hasil: 'cubaan'}; }

  // 2) Hantar
  try{
    const {mesejId} = await wa.hantar(body);
    const masa = kini;
    // Sama dengan model statusKad (pelanggan-lib.js): {masa, oleh, cara, status, bil, mesejId}
    await ref.update({kadDihantar: {masa, oleh: 'WhatsApp automatik', cara: 'api', status: 'dihantar', bil: (a.kadDihantar?.bil || 0) + 1, mesejId: mesejId || ''},
      waAuto: {status: 'dihantar', masa, cubaan, mesejId: mesejId || ''}});
    await db.collection('ahli_log').add({ahliId: id, kod: a.kod || '', tindakan: 'Hantar kad', butiran: 'WhatsApp automatik', oleh: 'WhatsApp automatik', masa});
    return {id, hasil: 'dihantar'};
  }catch(e){
    const kelas = kelasRalat(e), masa = kini, sebab = bersih(`${e?.kod ?? ''} ${e?.mesej ?? e?.message ?? ''}`, 200);
    if(kelas === 'tetapan'){
      // Lepaskan tuntutan supaya dicuba semula selepas tetapan dibaiki
      await ref.update({waAuto: a.waAuto || null}).catch(() => {});
      throw new RalatTetapan(`Tetapan WhatsApp bermasalah: ${sebab}`);
    }
    const status = kelas === 'sementara' && cubaan < t.cubaanMaks ? 'cuba-lagi' : 'gagal';
    await ref.update({waAuto: {status, masa, cubaan, sebab}}).catch(() => {});
    log.warn?.(`kad ${a.kod || id.slice(0, 4)}: ${status} (${sebab})`);
    return {id, hasil: status, sebab};
  }
}

/** Satu pusingan (dipanggil Cloud Scheduler). */
export async function jalan(db, {wa, t, kini = Date.now(), log = console}){
  if(t.mula == null) return {ok: false, mesej: 'MULA belum ditetapkan — tiada apa dihantar'};
  const dari = Math.max(t.mula, kini - t.tetingkapJam * 3600e3);
  const s = await db.collection('ahli').where('daftarMasa', '>=', dari).get();
  const calon = s.docs.filter(d => !layak(d.data(), t, kini) || layak(d.data(), t, kini) === 'tergantung')
    .sort((x, y) => (x.data().daftarMasa || 0) - (y.data().daftarMasa || 0)).slice(0, t.hadSekali);
  const hasil = [];
  for(const d of calon){
    try{ hasil.push(await hantarSatu(db, d.id, {wa, t, kini, log})); }
    catch(e){ if(e instanceof RalatTetapan){ log.error?.(e.message); return {ok: false, mesej: e.message, hasil}; } throw e; }
  }
  const kira = hasil.reduce((m, h) => (m[h.hasil] = (m[h.hasil] || 0) + 1, m), {});
  return {ok: true, aktif: t.aktif, calon: calon.length, kira};
}

/** Senarai status dari webhook: format Meta / 360dialog (entry→changes→value→statuses) atau YCloud (whatsapp.message.updated). */
export function senaraiStatus(payload){
  if(payload?.type === 'whatsapp.message.updated' && payload.whatsappMessage){
    const w = payload.whatsappMessage;   // YCloud: mesejId kita = id mesej YCloud
    return [{id: w.id, status: w.status, ...(w.errorCode || w.errorMessage ? {errors: [{code: w.errorCode, title: w.errorMessage}]} : {})}];
  }
  return (payload?.entry || []).flatMap(e => (e.changes || []).flatMap(c => c.value?.statuses || []));
}

/** Webhook status: 'failed' → kad dianggap BELUM dihantar (kembali ke senarai staf). */
export async function terimaStatus(db, payload, {log = console} = {}){
  const st = senaraiStatus(payload);
  let n = 0;
  for(const x of st){
    if(!x?.id || !['failed', 'delivered', 'read'].includes(x.status)) continue;
    const s = await db.collection('ahli').where('waAuto.mesejId', '==', x.id).limit(1).get();
    const d = s.docs[0]; if(!d) continue;
    const a = d.data(), masa = Date.now();
    if(x.status === 'failed'){
      const e = x.errors?.[0] || {};
      const sebab = bersih(`${e.code ?? ''} ${e.title ?? ''}`, 200);
      const upd = {'waAuto.status': 'gagal-sampai', 'waAuto.masa': masa, 'waAuto.sebab': sebab};
      // statusKad 'gagal' → muncul semula dalam "Belum terima kad" (⚠ Kad gagal sampai)
      if(a.kadDihantar?.cara === 'api'){ upd['kadDihantar.status'] = 'gagal'; upd['kadDihantar.sebab'] = sebab || 'Gagal sampai'; }
      await d.ref.update(upd);
      log.warn?.(`kad ${a.kod || ''}: gagal sampai (${upd['waAuto.sebab']})`);
    } else if(a.waAuto?.status !== 'dibaca'){
      const st = x.status === 'read' ? 'dibaca' : 'sampai', upd = {'waAuto.status': st, 'waAuto.masa': masa};
      if(a.kadDihantar?.cara === 'api' && a.kadDihantar.status !== 'dibaca') upd['kadDihantar.status'] = st;
      await d.ref.update(upd);
    }
    n++;
  }
  return n;
}
