import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { openStore } from './store.mjs';

test('portal HTTP, data isolation, durable workflows and duplicate protection', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'lion-test-'));
  const db = join(dir, 'test.sqlite');
  const users = { worker1: 'worker', worker2: 'worker', officer1: 'officer', officer2: 'officer', manager1: 'manager' };
  const password = 'automated-test-only-password';
  const setup = openStore(db);
  for (const [uid, role] of Object.entries(users)) setup.provision(uid, role, password);
  setup.create({ uid: 'manager1', role: 'manager' }, {
    id: 'salary-test', kind: 'salary', worker: 'worker1', title: 'Rekod ujian', detail: 'Rekod ujian tertutup'
  }, true);
  setup.attach({ uid: 'manager1', role: 'manager' }, 'salary-test', Buffer.from('%PDF-1.7\nfixture'));
  setup.create({ uid: 'manager1', role: 'manager' }, {
    id: 'schedule-test', kind: 'schedule', worker: 'worker1', workDate: '2026-12-07',
    title: 'Syif ujian', detail: '09:00–18:00'
  }, true);
  setup.close();
  const port = 18787;
  const origin = 'http://localhost:' + port;
  const server = spawn(process.execPath, [fileURLToPath(new URL('./server.mjs', import.meta.url))], {
    env: { ...process.env, LION_DB: db, LION_PORT: String(port), LION_ORIGIN: origin, LION_HTTPS: '0' },
    stdio: ['ignore', 'pipe', 'inherit']
  });
  t.after(async () => {
    if (server.exitCode === null && server.signalCode === null) {
      const exited = once(server, 'exit');
      server.kill();
      await exited;
    }
    await rm(dir, { recursive: true, force: true });
  });
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => { throw Error('Staging failed to start'); })
  ]);
  function call(app, path, cookie, body, sentOrigin = origin) {
    return fetch(origin + '/' + app + '/' + path, {
      headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { Origin: sentOrigin, 'Content-Type': 'application/json' } : {}) },
      ...(body ? { method: 'POST', body: JSON.stringify(body) } : {})
    });
  }
  async function signIn(app, uid) {
    const response = await call(app, 'api/login', undefined, { uid, password });
    assert.equal(response.status, 200, uid);
    return response.headers.get('set-cookie').split(';')[0];
  }
  for (const app of ['lioncrew', 'lionparol']) {
    const manifest = await (await call(app, 'manifest.webmanifest')).json();
    assert.equal(manifest.scope, './');
    for (const icon of manifest.icons) {
      const image = Buffer.from(await (await call(app, icon.src)).arrayBuffer());
      const dimension = Number(icon.sizes.split('x')[0]);
      assert.equal(image.readUInt32BE(16), dimension);
      assert.equal(image.readUInt32BE(20), dimension);
    }
    assert.equal((await call(app, 'sw.js')).status, 200);
    assert.equal((await call(app, '')).status, 200);
    assert.equal((await call(app, 'server/store.mjs')).status, 404);
  }

  const worker = await signIn('lioncrew', 'worker1');
  const otherWorker = await signIn('lioncrew', 'worker2');
  const manager = await signIn('lionparol', 'manager1');
  const officer = await signIn('lionparol', 'officer1');
  const otherOfficer = await signIn('lionparol', 'officer2');
  assert.equal((await call('lionparol', 'api/login', undefined, { uid: 'worker1', password })).status, 401);
  assert.equal((await call('lionparol', 'api/me', worker.replace('lion_crew', 'lion_parol'))).status, 401);
  assert.equal((await call('lioncrew', 'api/create', worker, {}, 'https://outside.example')).status, 403);
  assert.equal((await call('lionparol', 'api/records?kind=salary', officer)).status, 403);
  assert.equal((await call('lionparol', 'api/audit', officer)).status, 403);
  assert.equal((await (await call('lioncrew', 'api/records?kind=salary', worker)).json()).length, 1);
  assert.deepEqual(await (await call('lioncrew', 'api/records?kind=salary', otherWorker)).json(), []);
  assert.equal((await call('lioncrew', 'api/attachment?id=salary-test', worker)).headers.get('content-type'), 'application/pdf');
  assert.equal((await call('lioncrew', 'api/attachment?id=salary-test', otherWorker)).status, 404);
  assert.equal((await call('lionparol', 'api/attachment?id=salary-test', officer)).status, 404);
  const schedule = (from, to) => call('lioncrew', 'api/records?kind=schedule&from=' + from + '&to=' + to, worker).then(r => r.json());
  assert.equal((await schedule('2026-12-07', '2026-12-07'))[0].workDate, '2026-12-07');
  assert.deepEqual(await schedule('2026-12-08', '2026-12-14'), []);

  const punch = (action, id) => call('lioncrew', 'api/punch', worker, { action, id });
  const simultaneous = await Promise.all([punch('in', 'shift-1'), punch('in', 'shift-2')]);
  assert.deepEqual(simultaneous.map(r => r.status).sort(), [200, 409]);
  const [shift] = await (await call('lioncrew', 'api/records?kind=punch', worker)).json();
  assert.equal((await punch('out', shift.id)).status, 200);
  assert.equal((await punch('out', shift.id)).status, 409);
  assert.equal((await punch('in', shift.id)).status, 409);
  assert.deepEqual(await (await call('lioncrew', 'api/records?kind=punch', otherWorker)).json(), []);

  const advance = { id: 'advance-1', kind: 'advance', title: 'Permohonan ujian', detail: 'RM 100', worker: 'worker2' };
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.equal((await call('lioncrew', 'api/create', worker, advance)).status, 200);
  }
  const advances = await (await call('lioncrew', 'api/records?kind=advance', worker)).json();
  assert.deepEqual(advances.map(row => row.worker), ['worker1']);

  const document = { id: 'doc-1', kind: 'document', title: 'Surat ujian', detail: 'Kandungan ujian', officer: 'officer1' };
  assert.equal((await call('lionparol', 'api/create', manager, document)).status, 200);
  const documents = cookie => call('lionparol', 'api/records?kind=document', cookie).then(r => r.json());
  assert.deepEqual(await documents(officer), []);
  const transition = (from, cookie = manager) => call('lionparol', 'api/act', cookie, { id: document.id, action: 'progress', from });
  assert.equal((await transition('Draf', officer)).status, 404);
  for (const from of ['Draf', 'Disemak', 'Diluluskan']) assert.equal((await transition(from)).status, 200);
  assert.deepEqual(await documents(otherOfficer), []);
  assert.equal((await documents(officer))[0].status, 'Dihantar');
  assert.equal((await transition('Dihantar', officer)).status, 200);
  assert.equal((await documents(officer))[0].status, 'Diterima');

  const memo = { id: 'memo-1', kind: 'memo', title: 'Memo ujian', detail: 'Sila baca', worker: 'worker1' };
  assert.equal((await call('lionparol', 'api/create', manager, memo)).status, 200);
  const notifications = () => call('lioncrew', 'api/records?kind=updates', worker).then(r => r.json());
  assert.equal((await notifications())[0].id, memo.id);
  assert.equal((await call('lioncrew', 'api/act', worker, { id: memo.id, action: 'receive' })).status, 200);
  assert.deepEqual(await notifications(), []);

  assert.equal((await call('lioncrew', 'api/logout', worker, {})).status, 200);
  assert.equal((await call('lioncrew', 'api/me', worker)).status, 401);
  assert.equal((await call('lionparol', 'api/me', manager)).status, 200);
  const persisted = openStore(db);
  try {
    assert.equal(persisted.list({ uid: 'worker1', role: 'worker' }, 'advance').length, 1);
  } finally { persisted.close(); }
  assert.ok((await readFile(db)).length);
});
