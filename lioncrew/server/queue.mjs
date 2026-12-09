import { deny } from './access.mjs';
export const BRANCHES = Object.freeze(['mama-lion', 'lion-king']);
const known = new Set(['Menunggu', 'Cuci', 'Kering', 'QC', 'Siap', 'Selesai']);
const safeId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(value);
const dayOK = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value + 'T00:00:00Z')) && new Date(value + 'T00:00:00Z').toISOString().startsWith(value);
export function operationDay(ms = Date.now()) {
  // Malaysia UTC+8, operation day rolls over at 04:00 MYT.
  return new Date(ms + 4 * 3600000).toISOString().slice(0, 10);
}

// Internal source contract: authoritative orders, including today's completed orders
// and still-active prior-day orders. Do not feed lionwatch_ringkas into this projection.
export function projectQueue(rows, day) {
  if(!dayOK(day) || !Array.isArray(rows) || rows.length > 10000) deny(400, 'INVALID_QUEUE_INPUT');
  const output = Object.fromEntries(BRANCHES.map(branch => [branch, {branch, registeredToday:0, queue:0, inProgress:0, readyUnpaid:0, readyPaid:0, vehicles:[]} ]));
  const seen = new Set();
  for(const row of rows) {
    if(!row || !BRANCHES.includes(row.cawangan) || row.latihan === true || row.status === 'Batal') continue;
    if(!safeId(row.id) || !known.has(row.status) || !dayOK(row.tarikh) || row.tarikh > day) deny(502, 'INVALID_SOURCE_ORDER');
    const key = row.cawangan + '/' + row.id;
    if(seen.has(key)) deny(502, 'DUPLICATE_SOURCE_ORDER');
    seen.add(key);
    const today = row.tarikh === day;
    if(!today && row.aktif !== true) continue;
    const branch = output[row.cawangan];
    if(today) branch.registeredToday++;
    const state = row.status === 'Selesai' ? 'readyPaid' : row.status === 'Siap' ? 'readyUnpaid' : row.status === 'Menunggu' ? 'queue' : 'inProgress';
    branch[state]++;
    // Construct an allowlist. Never spread an operational order, photo URL, or customer object.
    const plate = typeof row.plat === 'string' ? row.plat.trim().toUpperCase() : '';
    if(!/^[A-Z0-9 -]{0,20}$/.test(plate)) deny(502, 'INVALID_PLATE');
    branch.vehicles.push({id:row.id, plate, state, photoId:safeId(row.photoId) ? row.photoId : null});
  }
  return {day, source:'counter-records', branches:BRANCHES.map(branch => output[branch])};
}

export function createQueueReader({authorize, listOrders, now = Date.now}) {
  if(typeof authorize !== 'function' || typeof listOrders !== 'function') throw new TypeError('Queue adapters required');
  return async (token, app) => {
    await authorize(token, app, 'queue.read');
    const day = operationDay(now());
    return projectQueue(await listOrders({day, branches:[...BRANCHES], includeActive:true}), day);
  };
}
