// wa.js — klien kecil WhatsApp Cloud API (Graph API). Token dari Secret Manager (env WA_TOKEN), tidak pernah dilog.
export function klienWA({token, phoneId, versi = 'v23.0', fetchFn = fetch}){
  if(!token || !phoneId) throw new Error('WA_TOKEN / WA_PHONE_ID belum ditetapkan');
  const url = `https://graph.facebook.com/${versi}/${encodeURIComponent(phoneId)}/messages`;
  return {
    async hantar(body){
      let r;
      try{
        r = await fetchFn(url, {method: 'POST', headers: {authorization: `Bearer ${token}`, 'content-type': 'application/json'},
          body: JSON.stringify(body), signal: AbortSignal.timeout(15000)});
      }catch(e){ throw {rangkaian: true, mesej: e.message}; }
      let j = {}; try{ j = await r.json(); }catch(_){}
      if(!r.ok || j.error) throw {http: r.status, kod: j.error?.code, mesej: j.error?.message || `HTTP ${r.status}`};
      return {mesejId: j.messages?.[0]?.id || ''};
    }
  };
}
