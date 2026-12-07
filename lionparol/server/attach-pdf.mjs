import { readFile, stat } from 'node:fs/promises';
import { openStore } from './store.mjs';

const [file, managerUid, recordId] = process.argv.slice(2);
if (!file || !managerUid || !recordId || !process.env.LION_DB) {
  throw new Error('Tetapkan LION_DB dan berikan fail PDF, ID pengurusan dan rujukan rekod.');
}
if ((await stat(file)).size > 20 * 1024 * 1024) throw new Error('Fail PDF melebihi 20 MB.');
const store = openStore(process.env.LION_DB);
try {
  store.confirmManager(managerUid);
  store.attach({ uid: managerUid, role: 'manager' }, recordId, await readFile(file));
} finally {
  store.close();
}
