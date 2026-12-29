// Baca PDF dalam peranti (pdf.js, ../vendor/pdfjs). Tiada fail dihantar ke perkhidmatan luar.
const V = p => new URL('../vendor/pdfjs/' + p, import.meta.url).href;
let pdfjs = null;
async function pustaka(){ if(!pdfjs){ const m = await import(V('pdf.min.js')); m.GlobalWorkerOptions.workerSrc = V('pdf.worker.min.js'); pdfjs = m; } return pdfjs; }
// Kumpul teks ikut kedudukan → satu string bagi setiap baris
async function barisMuka(hal){
  const T = (await hal.getTextContent()).items.filter(i => i.str && i.str.trim()).map(i => ({s: i.str.trim(), x: i.transform[4], y: i.transform[5], w: i.width, h: Math.abs(i.transform[3]) || 8})).sort((a, b) => b.y - a.y || a.x - b.x);
  const B = []; T.forEach(i => { const l = B[B.length - 1]; if(l && Math.abs(l.y - i.y) <= Math.max(2, i.h * .4)) l.t.push(i); else B.push({y: i.y, t: [i]}); });
  return B.map(l => { let o = '', x = null; l.t.sort((a, b) => a.x - b.x).forEach(i => { if(x !== null && i.x - x > i.h * .12) o += ' '; o += i.s; x = i.x + i.w; }); return o; });
}
export async function muatPdf(buf){
  let P; try{ P = await pustaka(); }catch(_){ throw new Error('Gagal memuat pembaca PDF (semak internet).'); }
  const tugas = P.getDocument({data: new Uint8Array(buf.slice(0)), isEvalSupported: false});
  tugas.onPassword = (cuba, sebab) => { const p = prompt(sebab === 2 ? 'Kata laluan PDF salah. Cuba lagi:' : 'PDF ini berkunci. Masukkan kata laluan PDF (tidak disimpan):', ''); if(p === null) tugas.destroy(); else cuba(p); };
  let d; try{ d = await tugas.promise; }catch(e){ throw new Error(/password|destroy/i.test(e.name + e.message) ? 'PDF berkunci dan kata laluan tidak dimasukkan.' : 'PDF tidak dapat dibuka. Fail mungkin rosak.'); }
  const baris = []; for(let i = 1; i <= Math.min(d.numPages, 20); i++) baris.push(...await barisMuka(await d.getPage(i)));
  const lukis = async (n, skala) => { const h = await d.getPage(n), v = h.getViewport({scale: skala}), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; await h.render({canvasContext: c.getContext('2d'), viewport: v}).promise; return c; };
  return {baris, muka: d.numPages, lukis};
}
