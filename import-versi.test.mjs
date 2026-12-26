// Ujian: setiap pustaka kongsi diimport dengan SATU versi ?v= sahaja di seluruh repo.
// Versi berbeza = dua salinan modul dalam apps yang sama (cth. tetapan kad Pentadbiran tidak sampai ke kaunter-lib di Geng Lion).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const LIB = ['safari-lib', 'kaunter-lib', 'laporan-lib', 'rekod-lib', 'pelanggan-lib', 'hebahan-lib'];
const ABAI = new Set(['.git', 'node_modules', 'vendor', 'mcp-kaunter', 'kad-wa']);
function fail(d = '.'){
  return readdirSync(d).flatMap(n => { const p = join(d, n);
    if(ABAI.has(n)) return [];
    return statSync(p).isDirectory() ? fail(p) : /\.(m?js|html)$/.test(n) && !/\.test\.m?js$/.test(n) ? [p] : []; });
}
test('pustaka kongsi diimport dengan satu versi sahaja', () => {
  const versi = Object.fromEntries(LIB.map(l => [l, new Map()]));
  for(const f of fail()){
    const s = readFileSync(f, 'utf8');
    for(const m of s.matchAll(/\b(safari-lib|kaunter-lib|laporan-lib|rekod-lib|pelanggan-lib|hebahan-lib)\.js\?v=([0-9.-]+)/g)){
      const v = versi[m[1]]; if(!v.has(m[2])) v.set(m[2], []); v.get(m[2]).push(f);
    }
  }
  for(const [l, v] of Object.entries(versi)) assert.ok(v.size <= 1, `${l}.js diimport dengan ${v.size} versi: ${[...v].map(([k, f]) => `${k} (${f.join(', ')})`).join(' · ')}`);
});
