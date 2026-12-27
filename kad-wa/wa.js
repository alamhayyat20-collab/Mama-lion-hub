// wa.js — klien kecil WhatsApp Cloud API. Token / kunci API dari Secret Manager (env WA_TOKEN), tidak pernah dilog.
//   penyedia 'meta'      : terus ke Meta (graph.facebook.com/<versi>/<phoneId>/messages, Authorization: Bearer)
//   penyedia '360dialog' : coexistence melalui 360dialog (waba-v2.360dialog.io/messages, header D360-API-KEY)
//   penyedia 'ycloud'    : coexistence melalui YCloud (api.ycloud.com/v2/whatsapp/messages/sendDirectly, header X-API-Key)
//                          — badan berbeza: perlu 'from' (nombor kedai, +60…), 'to' dengan '+', tiada messaging_product
export const PENYEDIA = ['meta', '360dialog', 'ycloud'];
// Nombor Malaysia → E.164: 011-xxxx / 6011… / +6011… → +6011…
const e164 = n => { let d = String(n || '').replace(/\D/g, ''); if(d.startsWith('0')) d = '6' + d; return '+' + d; };

export function klienWA({penyedia = 'meta', token, phoneId, dari, versi = 'v23.0', fetchFn = fetch}){
  if(!token) throw new Error('WA_TOKEN belum ditetapkan');
  let url, headers, ubah = b => b, jawab = j => ({mesejId: j.messages?.[0]?.id || ''});
  if(penyedia === '360dialog'){
    url = 'https://waba-v2.360dialog.io/messages';
    headers = {'D360-API-KEY': token, 'content-type': 'application/json'};
  } else if(penyedia === 'ycloud'){
    if(!/^\+601\d{8,9}$/.test(e164(dari))) throw new Error('WA_DARI (nombor WhatsApp kedai, cth +60123456789) belum ditetapkan');
    url = 'https://api.ycloud.com/v2/whatsapp/messages/sendDirectly';
    headers = {'X-API-Key': token, 'content-type': 'application/json'};
    ubah = ({messaging_product, recipient_type, to, ...b}) => ({from: e164(dari), to: e164(to), ...b});
    jawab = j => {
      if(j.status === 'failed') throw {kod: Number(j.whatsappApiError?.code ?? j.errorCode) || j.errorCode, mesej: j.errorMessage || 'failed'};
      return {mesejId: j.id || j.wamid || ''};
    };
  } else if(penyedia === 'meta'){
    if(!phoneId) throw new Error('WA_PHONE_ID belum ditetapkan');
    url = `https://graph.facebook.com/${versi}/${encodeURIComponent(phoneId)}/messages`;
    headers = {authorization: `Bearer ${token}`, 'content-type': 'application/json'};
  } else throw new Error(`WA_PENYEDIA tidak dikenali: ${penyedia} (${PENYEDIA.join(' / ')})`);
  return {
    async hantar(body){
      let r;
      try{ r = await fetchFn(url, {method: 'POST', headers, body: JSON.stringify(ubah(body)), signal: AbortSignal.timeout(15000)}); }
      catch(e){ throw {rangkaian: true, mesej: e.message}; }
      let j = {}; try{ j = await r.json(); }catch(_){}
      const e = j.error || j.meta && !j.meta.success && {code: j.meta.http_code, message: j.meta.developer_message};
      if(!r.ok || e) throw {http: r.status, kod: Number(e?.whatsappApiError?.code ?? e?.code) || e?.code, mesej: e?.message || `HTTP ${r.status}`};
      return jawab(j);
    }
  };
}
