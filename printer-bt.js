// Printer resit thermal Bluetooth 58mm (cth 9printer-58D) — ESC/POS
// 1) Web Bluetooth (Chrome Android / PC) terus ke printer BLE
// 2) Sandaran: apps RawBT (Android) melalui intent rawbt:
// Tetapan peranti (localStorage): ls_btMod ('bt' | 'rawbt'), ls_btId, ls_btNama, ls_btAuto ('1')

const LEBAR = 32;          // aksara sebaris (Font A, kertas 58mm)
const TITIK = 384;         // lebar cetakan dalam titik (58mm @ 203dpi)
// Servis BLE biasa printer thermal murah
const SERVIS = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '0000ffe0-0000-1000-8000-00805f9b34fb',
  '0000fee7-0000-1000-8000-00805f9b34fb',
  '0000ae30-0000-1000-8000-00805f9b34fb',
  '0000ae00-0000-1000-8000-00805f9b34fb'
];

const ls = {
  get: k => { try{ return localStorage.getItem(k) || ''; }catch(_){ return ''; } },
  set: (k, v) => { try{ v ? localStorage.setItem(k, v) : localStorage.removeItem(k); }catch(_){} }
};
export const tetapanBT = {
  get mod(){ return ls.get('ls_btMod') || 'bt'; }, set mod(v){ ls.set('ls_btMod', v); },
  get nama(){ return ls.get('ls_btNama'); },
  get auto(){ return ls.get('ls_btAuto') === '1'; }, set auto(v){ ls.set('ls_btAuto', v ? '1' : ''); }
};
export const adaWebBT = () => !!navigator.bluetooth;

// ---------------- ESC/POS ----------------
const ascii = t => String(t ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[\t\r\n]/g, ' ').replace(/[^\x20-\x7E]/g, '');
const bersih = t => ascii(t).replace(/\s+/g, ' ').trim();
const potong = (t, n) => { const out = []; let s = bersih(t); while(s.length > n){ let i = s.lastIndexOf(' ', n); if(i < n * 0.5) i = n; out.push(s.slice(0, i).trimEnd()); s = s.slice(i).trimStart(); } out.push(s); return out; };

export class ESC {
  constructor(){ this.b = [0x1B, 0x40]; }                 // ESC @ init
  bait(...x){ this.b.push(...x); return this; }
  teks(t){ for(const c of ascii(t)) this.b.push(c.charCodeAt(0)); return this; }
  baris(t = ''){ return this.teks(t).bait(0x0A); }
  tengah(on = true){ return this.bait(0x1B, 0x61, on ? 1 : 0); }
  tebal(on = true){ return this.bait(0x1B, 0x45, on ? 1 : 0); }
  besar(on = true){ return this.bait(0x1D, 0x21, on ? 0x11 : 0); }
  garis(){ return this.baris('-'.repeat(LEBAR)); }
  balut(t){ potong(t, LEBAR).forEach(l => this.baris(l)); return this; }
  dua(kiri, kanan, lebar = LEBAR){
    const k = bersih(kanan), ruang = lebar - k.length - 1, l = potong(kiri, Math.max(8, ruang));
    l.forEach((x, i) => this.baris(i === 0 ? x + ' '.repeat(Math.max(1, lebar - x.length - k.length)) + k : x));
    return this;
  }
  suap(n = 3){ return this.bait(0x1B, 0x64, n); }
  // Gambar (logo) — GS v 0, hitam-putih
  gambar(canvas){
    const w = canvas.width, h = canvas.height, bw = Math.ceil(w / 8), d = canvas.getContext('2d').getImageData(0, 0, w, h).data;
    this.tengah(true).bait(0x1D, 0x76, 0x30, 0, bw & 0xff, bw >> 8, h & 0xff, h >> 8);
    for(let y = 0; y < h; y++) for(let xb = 0; xb < bw; xb++){
      let v = 0;
      for(let bit = 0; bit < 8; bit++){ const x = xb * 8 + bit; if(x < w){ const i = (y * w + x) * 4, lum = d[i] * .3 + d[i+1] * .59 + d[i+2] * .11, a = d[i+3]; if(a > 128 && lum < 140) v |= 0x80 >> bit; } }
      this.b.push(v);
    }
    return this.bait(0x0A);
  }
  hasil(){ return new Uint8Array(this.b); }
}

// Logo → canvas lebar px (hitam-putih), null jika gagal
export function logoCanvas(src, lebar = 200){
  return new Promise(res => {
    if(!src) return res(null);
    const i = new Image(); i.crossOrigin = 'anonymous';
    i.onload = () => { try{ const w = Math.min(lebar, TITIK), h = Math.round(i.height * w / i.width); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(i, 0, 0, w, h); g.getImageData(0, 0, 1, 1); res(c); }catch(_){ res(null); } };
    i.onerror = () => res(null); i.src = src; setTimeout(() => res(null), 4000);
  });
}

// ---------------- Web Bluetooth ----------------
let peranti = null, ciri = null;
export const sudahSambung = () => !!(peranti?.gatt?.connected && ciri);

async function cariCiri(server){
  const servis = await server.getPrimaryServices();
  for(const s of servis){
    let cs = []; try{ cs = await s.getCharacteristics(); }catch(_){ continue; }
    const c = cs.find(c => c.properties.writeWithoutResponse) || cs.find(c => c.properties.write);
    if(c) return c;
  }
  throw new Error('Printer dijumpai tetapi tiada saluran tulis (cuba RawBT)');
}
async function sambung(d){
  peranti = d;
  const server = await d.gatt.connect();
  ciri = await cariCiri(server);
  ls.set('ls_btId', d.id); ls.set('ls_btNama', d.name || 'Printer Bluetooth');
  d.addEventListener?.('gattserverdisconnected', () => { ciri = null; });
  return d.name || 'Printer Bluetooth';
}
// Cuba sambung semula ke printer yang pernah dipilih (tanpa tetingkap pilih)
export async function sambungSemula(){
  if(sudahSambung()) return true;
  try{
    if(peranti){ await sambung(peranti); return true; }
    const id = ls.get('ls_btId'); if(!id || !navigator.bluetooth?.getDevices) return false;
    const d = (await navigator.bluetooth.getDevices()).find(x => x.id === id); if(!d) return false;
    await sambung(d); return true;
  }catch(e){ console.warn('BT sambung semula', e); return false; }
}
// Pilih printer (mesti daripada tekanan butang)
export async function pilihPrinter(){
  if(!navigator.bluetooth) throw new Error('Pelayar ini tiada Web Bluetooth — guna Chrome, atau RawBT');
  const d = await navigator.bluetooth.requestDevice({acceptAllDevices: true, optionalServices: SERVIS});
  return sambung(d);
}
export function lupaPrinter(){ try{ peranti?.gatt?.disconnect(); }catch(_){} peranti = ciri = null; ls.set('ls_btId', ''); ls.set('ls_btNama', ''); }

// 20 bait sepaket: had MTU BLE asas (23 − 3). Paket lebih besar boleh terpotong pada printer murah → huruf / logo rosak.
async function hantarBT(data){
  const saiz = 20, tanpaJawab = ciri.properties.writeWithoutResponse;
  for(let i = 0; i < data.length; i += saiz){
    const k = data.slice(i, i + saiz);
    if(tanpaJawab && ciri.writeValueWithoutResponse){ await ciri.writeValueWithoutResponse(k); await new Promise(r => setTimeout(r, 8)); }
    else await (ciri.writeValueWithResponse ? ciri.writeValueWithResponse(k) : ciri.writeValue(k));
  }
}

// ---------------- RawBT ----------------
export function hantarRawBT(data){
  let s = ''; for(let i = 0; i < data.length; i += 0x8000) s += String.fromCharCode.apply(null, data.subarray(i, i + 0x8000));
  location.href = 'intent:' + encodeURI('base64,' + btoa(s)) + '#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;';
}

// Cetak: ikut mod. pilih=true benarkan tetingkap pilih printer (perlu tekanan butang)
export async function cetakBait(data, {pilih = true} = {}){
  if(tetapanBT.mod === 'rawbt'){ hantarRawBT(data); return 'RawBT'; }
  if(!(await sambungSemula())){
    if(!pilih) throw new Error('Printer Bluetooth belum disambung');
    await pilihPrinter();
  }
  try{ await hantarBT(data); }
  catch(e){ ciri = null; if(await sambungSemula()) await hantarBT(data); else throw e; }
  return tetapanBT.nama;
}
