import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { openStore, fail, modules } from './store.mjs';

const port = Number(process.env.LION_PORT || 8787);
const dbPath = process.env.LION_DB;
if (!dbPath || dbPath === ':memory:') throw new Error('Tetapkan LION_DB kepada stor ujian yang berasingan.');
const store = openStore(dbPath);
const root = new URL('../../', import.meta.url);
const staticTypes = {
  'index.html': 'text/html; charset=utf-8', 'portal.js': 'text/javascript; charset=utf-8',
  'portal.css': 'text/css; charset=utf-8', 'manifest.webmanifest': 'application/manifest+json',
  'sw.js': 'text/javascript; charset=utf-8', 'icon-192.png': 'image/png',
  'icon-512.png': 'image/png', 'maskable.png': 'image/png'
};
const attempts = new Map();

function json(response, status, payload) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(payload));
}

async function readBody(request) {
  if (request.headers['content-type'] !== 'application/json') fail(415, 'Gunakan JSON.');
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 24000) fail(413, 'Permintaan terlalu besar.');
    chunks.push(chunk);
  }
  let result;
  try { result = JSON.parse(Buffer.concat(chunks)); } catch { fail(400, 'JSON tidak sah.'); }
  if (!result || typeof result !== 'object' || Array.isArray(result)) fail(400, 'Permintaan tidak sah.');
  return result;
}

function cookie(response, name, token, secure) {
  response.setHeader('Set-Cookie', `${name}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${token ? 28800 : 0}${secure ? '; Secure' : ''}`);
}

const server = createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('Content-Security-Policy', "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  try {
    const url = new URL(request.url, 'http://localhost');
    const [, folder, resource = '', action] = url.pathname.split('/');
    if (!['lioncrew', 'lionparol'].includes(folder)) fail(404, 'Halaman tidak ditemui.');
    if (resource !== 'api') {
      if (request.method !== 'GET' || action !== undefined) fail(404, 'Halaman tidak ditemui.');
      if (!resource && !url.pathname.endsWith('/')) {
        response.writeHead(308, { Location: `/${folder}/` }).end();
        return;
      }
      const file = resource || 'index.html';
      if (!Object.hasOwn(staticTypes, file)) fail(404, 'Halaman tidak ditemui.');
      const directory = ['portal.js', 'portal.css'].includes(file) ? 'lionparol' : folder;
      const content = await readFile(new URL(`${directory}/${file}`, root));
      response.writeHead(200, { 'Content-Type': staticTypes[file] });
      response.end(content);
      return;
    }
    const portal = folder === 'lioncrew' ? 'crew' : 'parol';
    const name = `lion_${portal}`;
    const token = (request.headers.cookie || '').split(';').map(part => part.trim())
      .find(part => part.startsWith(name + '='))?.slice(name.length + 1);
    const secure = process.env.LION_HTTPS === '1';
    if (request.method === 'POST') {
      const origin = process.env.LION_ORIGIN || `http://localhost:${port}`;
      if (request.headers.origin !== origin) fail(403, 'Asal permintaan tidak dibenarkan.');
      const body = await readBody(request);
      if (action === 'login') {
        const address = request.socket.remoteAddress;
        const current = Date.now();
        for (const [key, entry] of attempts) if (entry.until <= current) attempts.delete(key);
        const entry = attempts.get(address) || { count: 0, until: current + 60000 };
        if (++entry.count > 12) fail(429, 'Terlalu banyak cubaan. Cuba lagi sebentar.');
        attempts.set(address, entry);
        cookie(response, name, store.login(portal, body.uid, body.password), secure);
      } else {
        const actor = store.authenticate(portal, token);
        if (action === 'logout') {
          store.logout(token);
          cookie(response, name, '', secure);
        } else if (action === 'create') store.create(actor, body);
        else if (action === 'act') store.act(actor, body);
        else if (action === 'punch') store.punch(actor, body);
        else fail(404, 'Tindakan tidak ditemui.');
      }
      json(response, 200, { ok: true });
      return;
    }
    if (request.method !== 'GET') fail(405, 'Kaedah tidak dibenarkan.');
    const actor = store.authenticate(portal, token);
    if (action === 'me') json(response, 200, { actor, modules });
    else if (action === 'records') json(response, 200, store.list(actor, url.searchParams.get('kind'), Object.fromEntries(url.searchParams)));
    else if (action === 'attachment') {
      const file = store.attachment(actor, url.searchParams.get('id'));
      response.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="dokumen.pdf"' });
      response.end(file);
    }
    else if (action === 'audit') json(response, 200, store.auditLog(actor));
    else fail(404, 'Tindakan tidak ditemui.');
  } catch (error) {
    if (!error.status && error.code !== 'ENOENT') console.error(error.code || error.name);
    const status = error.status || (error.code === 'ENOENT' ? 404 : 500);
    json(response, status, error.status ? error.message : 'Permintaan tidak dapat diproses.');
  }
});

server.listen(port, '127.0.0.1', () => console.log(`Lion staging: http://localhost:${port}`));
