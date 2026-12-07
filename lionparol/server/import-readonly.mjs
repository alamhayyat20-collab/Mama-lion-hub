import { readFile } from 'node:fs/promises';
import { openStore } from './store.mjs';

const [file, managerUid] = process.argv.slice(2);
if (!file || !managerUid || !process.env.LION_DB) throw new Error('Tetapkan LION_DB dan berikan fail JSON serta ID pengurusan.');
const rows = JSON.parse(await readFile(file, 'utf8'));
const supported = new Set(['profile', 'schedule', 'leave', 'salary', 'loan', 'licence']);
if (!Array.isArray(rows) || rows.some(row => !row || !supported.has(row.kind) || !row.worker)) {
  throw new Error('Fail mesti mengandungi rekod paparan dengan ID pekerja dan jenis yang disokong.');
}
const store = openStore(process.env.LION_DB);
try {
  store.confirmManager(managerUid);
  for (const row of rows) store.create({ uid: managerUid, role: 'manager' }, row, true);
} finally {
  store.close();
}
