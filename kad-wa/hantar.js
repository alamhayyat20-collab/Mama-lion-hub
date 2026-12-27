// =====================================================================
// hantar.js — logik penghantaran kad Lion Members ke WhatsApp (WhatsApp Business Platform / Cloud API)
//   • Ahli BAHARU (didaftar selepas MULA, dalam TETINGKAP_JAM): kaunter, Geng Lion, Pentadbiran & daftar sendiri
//     (DAFTAR_SENDIRI=tidak untuk kecualikan daftar sendiri).
//   • TERTUNGGAK (pilihan, TERTUNGGAK_SEHARI > 0): ahli lama yang belum terima kad, yang datang / didaftar dalam
//     TERTUNGGAK_HARI terakhir (lalai 180), terbaharu dahulu, had sehari (keputusan Dato': 100/hari), dalam JAM_HANTAR sahaja.
//   • Tuntut ahli dalam transaksi (elak hantar dua kali), hantar templat, tanda kadDihantar.
//   • Langkau ahli yang pilih 'tidak mahu WhatsApp' (setujuWA false) & yang kadnya sudah ditanda (manual / gagal).
//   • AKTIF !== 'ya' → mod cubaan: tiada mesej dihantar, tiada perubahan pada ahli (log sahaja).
// =====================================================================

export const MINIT = 60e3;
export const telefonSah = t => /^601\d{8,9}$/.test(String(t || ''));
const NAMA_CAW = {'mama-lion': 'Mama Lion', 'lion-king': 'Lion King'};
export const TOKEN_SAH = /^[A-Za-z0-9]{20,40}$/;
const JAM_MY = kini => new Date(kini + 8 * 3600e3);                       // Malaysia UTC+8
export const tarikhMY = kini => JAM_MY(kini).toISOString().slice(0, 10);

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
    // Isian badan templat, ikut susunan {{1}}, {{2}}, …. Templat kad_lion_members (dihantar ke Meta 27 Dis 2026):
    // {{1}} nama, {{2}} cawangan, {{3}} no. ahli → lalai 'nama,cawangan,kod'
    param: String(env.WA_PARAM || 'nama,cawangan,kod').split(',').map(x => x.trim()).filter(x => ['nama', 'kod', 'cawangan'].includes(x)),
    daftarSendiri: env.DAFTAR_SENDIRI !== 'tidak',
    tertunggakSehari: Math.max(0, Math.min(1000, Number(env.TERTUNGGAK_SEHARI) || 0)),   // 0 = tidak hantar tertunggak
    tertunggakHari: Math.max(1, Number(env.TERTUNGGAK_HARI) || 180),
    jamHantar: (String(env.JAM_HANTAR || '9-21').match(/^(\d{1,2})-(\d{1,2})$/) || [0, 9, 21]).slice(1, 3).map(Number),
    bahasa: env.WA_BAHASA || 'ms',
    cubaanMaks: Math.max(1, Number(env.CUBAAN_MAKS) || 3)
  };
}

/** Semakan sepunya (ahli baharu & tertunggak). */
function semakAsas(a, t, kini){
  if(!a) return 'tiada';
  if(a.kadDihantar) return 'sudah-dihantar';
  if(!t.daftarSendiri && (!a.daftarOleh || a.daftarOleh === 'pelanggan')) return 'daftar-sendiri';
  if(!telefonSah(a.telefon)) return 'telefon-tidak-sah';
  if(a.setujuWA === false || a.persetujuan?.wa === false) return 'tolak-whatsapp';   // pelanggan pilih 'tidak mahu WhatsApp'
  return null;
}

/** Patutkah ahli BAHARU ini dihantar sekarang? Pulangkan sebab jika tidak. */
export function layak(a, t, kini){
  if(!a) return 'tiada';
  if(t.mula == null || !(a.daftarMasa >= t.mula)) return a.kadDihantar ? 'sudah-dihantar' : 'sebelum-mula';
  if(a.daftarMasa < kini - t.tetingkapJam * 3600e3) return a.kadDihantar ? 'sudah-dihantar' : 'terlalu-lama';
  return semakAsas(a, t, kini) || semakWaAuto(a, t, kini);
}

/** Ahli TERTUNGGAK (bukan baharu) — pernah datang / didaftar dalam tertunggakHari, kad belum pernah dihantar. */
export function layakTertunggak(a, t, kini){
  if(!a) return 'tiada';
  if(!t.tertunggakSehari) return 'tertunggak-mati';
  const baharu = t.mula != null && a.daftarMasa >= t.mula && a.daftarMasa >= kini - t.tetingkapJam * 3600e3;
  if(baharu) return 'ahli-baharu';
  const akhir = Math.max(a.daftarMasa || 0, a.dikemaskini || 0);
  if(akhir < kini - t.tertunggakHari * 86400e3) return 'tidak-aktif';
  return semakAsas(a, t, kini) || semakWaAuto(a, t, kini);
}
export const dalamJamHantar = (t, kini) => { const j = JAM_MY(kini).getUTCHours(); return j >= t.jamHantar[0] && j < t.jamHantar[1]; };

function semakWaAuto(a, t, kini){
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
  cawangan: a => NAMA_CAW[a.cawanganUtama] || NAMA_CAW[(String(a.daftarOleh || '').match(/\((?:MO )?([a-z-]+)\)/) || [])[1]] || 'Mama Lion & Lion King'
};
/** Badan permintaan Cloud API (templat utiliti). Butang URL: .../pelanggan/?k={{1}} → {{1}} = token kad. */
export function binaMesej(id, a, t){
  if(!TOKEN_SAH.test(id)) throw new Error('token kad tidak sah');
  return {
    messaging_product: 'whatsapp', recipient_type: 'individual', to: a.telefon, type: 'template',
    template: {name: t.templat, language: {code: t.bahasa}, components: [
      {type: 'body', parameters: (t.param?.length ? t.param : ['nama', 'cawangan', 'kod']).map(p => ({type: 'text', text: isian[p](a)}))},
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
export async function hantarSatu(db, id, {wa, t, kini = Date.now(), log = console, jenis = 'baharu'}){
  const semak = jenis === 'tertunggak' ? layakTertunggak : layak;
  const ref = db.collection('ahli').doc(id);
  // 1) Tuntut dalam transaksi
  const tuntut = await db.runTransaction(async tx => {
    const s = await tx.get(ref); if(!s.exists) return {sebab: 'tiada'};
    const a = s.data(), sebab = semak(a, t, kini);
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
  if(!t.aktif){ log.info?.(`[cubaan] akan hantar kad ${a.kod || ''} (${isian.cawangan(a)}${jenis === 'tertunggak' ? ', tertunggak' : ''})`); return {id, hasil: 'cubaan'}; }

  // 2) Hantar
  try{
    const {mesejId} = await wa.hantar(body);
    const masa = kini;
    // Sama dengan model statusKad (pelanggan-lib.js): {masa, oleh, cara, status, bil, mesejId}
    await ref.update({kadDihantar: {masa, oleh: 'WhatsApp automatik', cara: 'api', status: 'dihantar', bil: (a.kadDihantar?.bil || 0) + 1, mesejId: mesejId || ''},
      waAuto: {status: 'dihantar', masa, cubaan, mesejId: mesejId || ''}});
    await db.collection('ahli_log').add({ahliId: id, kod: a.kod || '', tindakan: 'Hantar kad', butiran: jenis === 'tertunggak' ? 'WhatsApp automatik (tertunggak)' : 'WhatsApp automatik', oleh: 'WhatsApp automatik', masa});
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

/** Satu pusingan (dipanggil Cloud Scheduler). Ahli baharu dahulu; baki kapasiti untuk tertunggak. */
export async function jalan(db, {wa, t, kini = Date.now(), log = console}){
  if(t.mula == null) return {ok: false, mesej: 'MULA belum ditetapkan — tiada apa dihantar'};
  const dari = Math.max(t.mula, kini - t.tetingkapJam * 3600e3);
  const s = await db.collection('ahli').where('daftarMasa', '>=', dari).get();
  const calon = s.docs.filter(d => { const x = layak(d.data(), t, kini); return !x || x === 'tergantung'; })
    .sort((x, y) => (x.data().daftarMasa || 0) - (y.data().daftarMasa || 0)).slice(0, t.hadSekali);
  const hasil = [];
  const satu = async (id, jenis) => {
    try{ hasil.push({...await hantarSatu(db, id, {wa, t, kini, log, jenis}), jenis}); return true; }
    catch(e){ if(e instanceof RalatTetapan){ log.error?.(e.message); ralat = e.message; return false; } throw e; }
  };
  let ralat = '';
  for(const d of calon) if(!await satu(d.id, 'baharu')) return {ok: false, mesej: ralat, hasil};

  // Tertunggak: had sehari (dikira hanya bila benar-benar dihantar), dalam waktu hantar sahaja
  let tertunggak = 0;
  const baki = t.hadSekali - calon.length;
  if(t.tertunggakSehari > 0 && baki > 0 && dalamJamHantar(t, kini)){
    const meta = db.collection('kad_wa').doc('harian'), hari = tarikhMY(kini);
    const m = (await meta.get()).data?.() || {};
    const sudah = m.tarikh === hari ? (m.bil || 0) : 0;
    const kuota = Math.min(baki, t.tertunggakSehari - sudah);
    // habis = tiada lagi calon hari ini → jangan baca semula koleksi ahli setiap 2 minit (jimat bacaan Firestore)
    if(kuota > 0 && !(m.tarikh === hari && m.habis)){
      const dariT = kini - t.tertunggakHari * 86400e3, peta = new Map();
      for(const medan of ['dikemaskini', 'daftarMasa'])
        for(const d of (await db.collection('ahli').where(medan, '>=', dariT).get()).docs) peta.set(d.id, d);
      const senarai = [...peta.values()].filter(d => !layakTertunggak(d.data(), t, kini))
        .sort((x, y) => Math.max(y.data().dikemaskini || 0, y.data().daftarMasa || 0) - Math.max(x.data().dikemaskini || 0, x.data().daftarMasa || 0))
        .slice(0, kuota);
      for(const d of senarai){
        const n = hasil.length;
        if(!await satu(d.id, 'tertunggak')) return {ok: false, mesej: ralat, hasil};
        if(hasil[n]?.hasil === 'dihantar') tertunggak++;
      }
      const habis = senarai.length < kuota;
      if(t.aktif && (tertunggak || habis)) await meta.set({tarikh: hari, bil: sudah + tertunggak, habis, dikemaskini: kini});
    }
  }
  const kira = hasil.reduce((m, h) => (m[h.hasil] = (m[h.hasil] || 0) + 1, m), {});
  return {ok: true, aktif: t.aktif, calon: calon.length, kira, ...(t.tertunggakSehari ? {tertunggak} : {})};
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
export async function terimaStatus(db, payload, {log = console, statusLain} = {}){
  const st = senaraiStatus(payload);
  let n = 0;
  for(const x of st){
    if(!x?.id || !['failed', 'delivered', 'read'].includes(x.status)) continue;
    // Notis Free Wash (fw.js) — mesej direkod dalam kad_wa_mesej/{mesejId}
    if(statusLain && await statusLain(db, x)){ n++; continue; }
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
