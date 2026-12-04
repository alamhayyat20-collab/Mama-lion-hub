// =====================================================================
// promo-kad.js — 🎴 Kad promosi animasi (Apps Pelanggan, Akaun, Apps Pekerja)
// Dato' / Datin taip perkataan di Akaun → Promosi; kad dilukis sebagai HTML + CSS
// (bukan gambar) supaya ringan, tajam di semua skrin & beranimasi.
// Medan promosi: kad = {aktif, tema, label, tajuk, sub, tawaran, nota, lencana, animasi}
// Juga: gambar GIF / WebP bergerak disimpan tanpa ditukar ke JPEG (had saiz).
// =====================================================================
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export const TEMA_KAD = {
  zamrud: 'Hijau zamrud & emas (Mama Lion)',
  hitam: 'Hitam & emas (Lion King)',
  emas: 'Emas & hijau',
  merah: 'Merah perayaan & emas'
};
export const LENCANA_KAD = ['', 'BARU', 'HOT', 'AKHIR TAHUN', 'TERHAD', 'AHLI SAHAJA'];
export const KAD_ASAL = {aktif: false, tema: 'zamrud', label: 'TAWARAN AKHIR TAHUN', tajuk: '', sub: '', tawaran: '', nota: '', lencana: 'AKHIR TAHUN', animasi: true};

// logo: senarai url logo (1 atau 2)
export function kadPromoHtml(k, logo = []){
  k = {...KAD_ASAL, ...(k || {})};
  const tema = TEMA_KAD[k.tema] ? k.tema : 'zamrud';
  return `<div class="kp kp-${tema}${k.animasi !== false ? ' kp-anim' : ''}" role="img" aria-label="${esc([k.label, k.tajuk, k.sub, k.tawaran, k.nota].filter(Boolean).join('. '))}">
    <div class="kp-bingkai" aria-hidden="true"></div>
    ${k.lencana ? `<span class="kp-lencana">${esc(k.lencana)}</span>` : ''}
    <div class="kp-isi">
      ${logo.length ? `<div class="kp-logo">${logo.map(u => `<img src="${esc(u)}" alt="">`).join('')}</div>` : ''}
      ${k.label ? `<div class="kp-label">${esc(k.label)}</div>` : ''}
      <div class="kp-tajuk">${esc(k.tajuk || 'Tajuk promosi')}</div>
      ${k.sub ? `<div class="kp-sub">${esc(k.sub)}</div>` : ''}
      ${k.tawaran ? `<div class="kp-tawaran">${esc(k.tawaran)}</div>` : ''}
      ${k.nota ? `<div class="kp-nota">${esc(k.nota)}</div>` : ''}
    </div></div>`;
}

export const CSS_KAD_PROMO = `
.kp{position:relative;width:100%;aspect-ratio:4/5;container-type:inline-size;overflow:hidden;border-radius:inherit;font-family:Poppins,system-ui,sans-serif;display:flex;--bg:#0d2a20;--em:#d7b25a;--em2:#f6e3a1;--tx:#f2f2f0;--tx2:#c3c8cf;--jl:#d7b25a;--jt:#0d2a20;background:var(--bg);color:var(--tx)}
.kp-hitam{--bg:#16130d;--jt:#16130d}
.kp-emas{--bg:#d7b25a;--em:#0d2a20;--em2:#0d2a20;--tx:#0d2a20;--tx2:#3a4a42;--jl:#0d2a20;--jt:#f6e3a1}
.kp-merah{--bg:#7a1414;--jt:#7a1414}
.kp-bingkai{position:absolute;inset:3cqw;border:.5cqw solid var(--em);border-radius:4cqw;pointer-events:none;opacity:.85}
.kp-isi{position:relative;z-index:1;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.6cqw;padding:9cqw 8cqw;text-align:center}
.kp-logo{display:flex;gap:3cqw}
.kp-logo img{width:20cqw;height:20cqw;border-radius:4cqw;object-fit:contain;background:#fff;padding:.6cqw;box-sizing:border-box;border:.8cqw solid var(--em)}
.kp-label{font-size:3.6cqw;font-weight:600;letter-spacing:1cqw;color:var(--em)}
.kp-tajuk{font-family:Cinzel,Georgia,serif;font-weight:800;font-size:9.5cqw;line-height:1.05;color:var(--em2);overflow-wrap:anywhere}
.kp-sub{font-size:4.4cqw;line-height:1.35;color:var(--tx);white-space:pre-line}
.kp-tawaran{margin-top:1.5cqw;background:var(--jl);color:var(--jt);border-radius:3cqw;padding:3cqw 5cqw;font-family:Cinzel,Georgia,serif;font-weight:800;font-size:6.4cqw;line-height:1.15;white-space:pre-line}
.kp-nota{font-size:3.4cqw;color:var(--tx2);white-space:pre-line}
.kp-lencana{position:absolute;z-index:2;top:6cqw;right:6cqw;background:var(--em);color:var(--bg);font-weight:700;font-size:3.4cqw;padding:1.4cqw 3.4cqw;border-radius:999px;letter-spacing:.4cqw}
.kp-emas .kp-lencana{background:#0d2a20;color:#f6e3a1}
@media (prefers-reduced-motion: no-preference){
  .kp-anim::after,.promo .gbr.anim::after{content:"";position:absolute;inset:0;z-index:3;pointer-events:none;background:linear-gradient(110deg,transparent 38%,rgba(255,255,255,.38) 50%,transparent 62%);transform:translateX(-130%);animation:kpKilau 4.2s ease-in-out 1s infinite}
  .kp-anim .kp-lencana{animation:kpDenyut 1.6s ease-in-out infinite}
  .kp-anim .kp-logo{animation:kpApung 3.2s ease-in-out infinite}
  .kp-anim .kp-isi>*{animation:kpMasuk .7s ease-out both}
  .kp-anim .kp-isi>*:nth-child(2){animation-delay:.1s}.kp-anim .kp-isi>*:nth-child(3){animation-delay:.2s}
  .kp-anim .kp-isi>*:nth-child(4){animation-delay:.3s}.kp-anim .kp-isi>*:nth-child(5){animation-delay:.4s}.kp-anim .kp-isi>*:nth-child(6){animation-delay:.5s}
  .kp-anim .kp-tawaran{animation:kpMasuk .7s ease-out .4s both,kpCahaya 2.4s ease-in-out 1.2s infinite}
  .promo.sorot{animation:kpSorot 1.2s ease-in-out 2}
}
@keyframes kpKilau{0%{transform:translateX(-130%)}55%,100%{transform:translateX(130%)}}
@keyframes kpDenyut{0%,100%{transform:scale(1)}50%{transform:scale(1.09)}}
@keyframes kpApung{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.2cqw)}}
@keyframes kpMasuk{from{opacity:0;transform:translateY(3cqw)}to{opacity:1;transform:none}}
@keyframes kpCahaya{0%,100%{box-shadow:0 0 0 rgba(215,178,90,0)}50%{box-shadow:0 0 4cqw rgba(246,227,161,.55)}}
@keyframes kpSorot{0%,100%{box-shadow:0 10px 24px rgba(13,42,32,.16)}50%{box-shadow:0 0 0 5px #d7b25a,0 10px 30px rgba(215,178,90,.5)}}
`;
const FON = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@800&family=Poppins:wght@400;600;700&display=swap';
export function pasangCssKad(){
  if(document.getElementById('cssKadPromo')) return;
  document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" href="${FON}"><style id="cssKadPromo">${CSS_KAD_PROMO}</style>`);
}

// Gambar promosi: GIF / WebP bergerak disimpan asal (had saiz dokumen Firestore 1 MB);
// gambar lain dikecilkan ke JPEG 1200px seperti biasa.
export const HAD_GIF = 700 * 1024;
export async function bacaGambarPromo(fail){
  if(/^image\/(gif|webp)$/.test(fail.type)){
    if(fail.size > HAD_GIF) throw new Error(`Fail bergerak terlalu besar (${Math.round(fail.size / 1024)} KB). Had ${HAD_GIF / 1024} KB — kecilkan GIF dahulu (cth. ezgif.com).`);
    return await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(fail); });
  }
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(fail); });
  const s = Math.min(1, 1200 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.72);
}
