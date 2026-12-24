// wa.js — klien kecil WhatsApp Cloud API. Token / kunci API dari Secret Manager (env WA_TOKEN), tidak pernah dilog.
//   penyedia 'meta'      : terus ke Meta (graph.facebook.com/<versi>/<phoneId>/messages, Authorization: Bearer)
//   penyedia '360dialog' : melalui 360dialog — laluan "coexistence" (nombor kedai kekal dalam apps WhatsApp Business)
//                          (waba-v2.360dialog.io/messages, header D360-API-KEY). Badan mesej sama (format Cloud API).
export function klienWA({penyedia = 'meta', token, phoneId, versi = 'v23.0', fetchFn = fetch}){
  if(!token) throw new Error('WA_TOKEN belum ditetapkan');
  let url, headers;
  if(penyedia === '360dialog'){
    url = 'https://waba-v2.360dialog.io/messages';
    headers = {'D360-API-KEY': token, 'content-type': 'application/json'};
  } else if(penyedia === 'meta'){
    if(!phoneId) throw new Error('WA_PHONE_ID belum ditetapkan');
    url = `https://graph.facebook.com/${versi}/${encodeURIComponent(phoneId)}/messages`;
    headers = {authorization: `Bearer ${token}`, 'content-type': 'application/json'};
  } else throw new Error(`WA_PENYEDIA tidak dikenali: ${penyedia} (meta atau 360dialog)`);
  return {
    async hantar(body){
      let r;
      try{ r = await fetchFn(url, {method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(15000)}); }
      catch(e){ throw {rangkaian: true, mesej: e.message}; }
      let j = {}; try{ j = await r.json(); }catch(_){}
      const e = j.error || j.meta && !j.meta.success && {code: j.meta.http_code, message: j.meta.developer_message};
      if(!r.ok || e) throw {http: r.status, kod: e?.code, mesej: e?.message || `HTTP ${r.status}`};
      return {mesejId: j.messages?.[0]?.id || ''};
    }
  };
}
