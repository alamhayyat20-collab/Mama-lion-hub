import { openStore } from './store.mjs';

const [uid, role] = process.argv.slice(2);
const { LION_DB, LION_PROVISION_PASSWORD } = process.env;
if (!LION_DB || !LION_PROVISION_PASSWORD) throw new Error('Tetapkan LION_DB dan LION_PROVISION_PASSWORD.');
const store = openStore(LION_DB);
try {
  store.provision(uid, role, LION_PROVISION_PASSWORD);
} finally {
  store.close();
}
