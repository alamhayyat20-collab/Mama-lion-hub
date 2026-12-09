import { createHash, randomUUID } from 'node:crypto';
import { deny } from './access.mjs';
import { BRANCHES } from './queue.mjs';

const programmeOK = worker => worker?.active === true && ['PBSL','CSI'].includes(worker.programme);
const reasonOK = reason => typeof reason === 'string' && reason.trim().length >= 5 && reason.length <= 500;
const originalOK = bytes => Buffer.isBuffer(bytes) && bytes.length >= 12 && bytes.length <= 12 * 1024 * 1024 &&
  ((bytes[0] === 0xff && bytes[1] === 0xd8 && bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9) ||
   bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));

// Defaults are one global record, never per branch/group. Repository provides atomic
// transactions, authoritative enrolment, single-use capture receipts and append-only audit.
export const DEFAULT_SCHEDULE = Object.freeze({version:0,times:Object.freeze(['07:00','19:00'])});
export function createCheckers({authorize, repository, now = Date.now, id = randomUUID}) {
  if(typeof authorize !== 'function' || typeof repository?.transaction !== 'function') throw new TypeError('Checker adapters required');
  const audit = (tx, actor, action, reason, before, after, timestamp) => tx.appendAudit({
    id:id(),actor:actor.uid,staffId:actor.staffId || null,action,reason,
    before:structuredClone(before),after:structuredClone(after),timestamp
  });
  return {
    async assign(token, ids, reason) {
      // Replace the complete global selection atomically; [] revokes all appointments.
      if(!Array.isArray(ids) || ids.length > 2 || new Set(ids).size !== ids.length || ids.some(x => typeof x !== 'string' || !x.trim()) || !reasonOK(reason)) deny(400,'MAX_TWO_CHECKERS_AND_REASON_REQUIRED');
      return repository.transaction(async tx => {
        const actor = await authorize(token,'parol','checkers.assign');
        for(const staffId of ids) if(!programmeOK(await tx.worker(staffId))) deny(403,'CHECKER_MUST_BE_ACTIVE_PARTICIPANT');
        const before = await tx.checkers();
        const after = {ids:[...ids],version:(before?.version || 0)+1};
        await tx.setCheckers(after);
        await audit(tx,actor,'checkers.assign',reason.trim(),before,after,now());
        return structuredClone(after);
      });
    },
    async changeSchedule(token, times, expectedVersion, reason) {
      if(!Array.isArray(times) || times.length !== 2 || new Set(times).size !== 2 || times.some(t => typeof t !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(t)) || !Number.isSafeInteger(expectedVersion) || !reasonOK(reason)) deny(400,'INVALID_GLOBAL_SCHEDULE');
      return repository.transaction(async tx => {
        const actor = await authorize(token,'parol','checkers.schedule.edit');
        const before = await tx.schedule() || DEFAULT_SCHEDULE;
        if(before.version !== expectedVersion) deny(409,'SCHEDULE_CHANGED');
        const after = {times:[...times].sort(),version:before.version+1};
        await tx.setSchedule(after);
        await audit(tx,actor,'checkers.schedule.edit',reason.trim(),before,after,now());
        return structuredClone(after);
      });
    },
    async recordCapture(token, app, receiptToken) {
      if(!['crew','pekerja'].includes(app) || typeof receiptToken !== 'string' || receiptToken.length > 256 || !receiptToken) deny(400,'CAPTURE_RECEIPT_REQUIRED');
      return repository.transaction(async tx => {
        const actor = await authorize(token,app,'checkers.capture');
        const selected = await tx.checkers();
        if(!selected?.ids?.includes(actor.staffId) || !programmeOK(await tx.worker(actor.staffId))) deny(403,'CHECKER_REVOKED');
        const timestamp = now();
        // consumeCapture is server-side, bound to the authenticated actor and single-use.
        // Never accept caller-supplied actor, timestamp, photo hash, original flag or file URL.
        const capture = await tx.consumeCapture(receiptToken,actor.uid);
        if(!capture || capture.uid !== actor.uid || !Number.isFinite(capture.expiresAt) || capture.expiresAt <= timestamp) deny(403,'CAPTURE_EXPIRED');
        const schedule = await tx.schedule() || DEFAULT_SCHEDULE;
        if(capture.scheduleVersion !== schedule.version || ![0,1].includes(capture.slot)) deny(409,'CAPTURE_SCHEDULE_CHANGED');
        if(!BRANCHES.includes(capture.branch) || typeof capture.groupId !== 'string' || !capture.groupId || !originalOK(capture.bytes)) deny(400,'INVALID_ORIGINAL');
        // The adapter must establish the approved participant group, not accept a browser label.
        if(!await tx.participantGroup(capture.groupId)) deny(403,'GROUP_NOT_APPROVED');
        const hash = createHash('sha256').update(capture.bytes).digest('hex');
        const duplicates = await tx.photoIdsByHash(hash);
        const photo = {id:id(),actor:actor.uid,staffId:actor.staffId,branch:capture.branch,groupId:capture.groupId,
          timestamp,day:new Date(timestamp + 8 * 3600000).toISOString().slice(0,10),
          slot:capture.slot,scheduledTime:schedule.times[capture.slot],scheduleVersion:schedule.version,
          hash,duplicateOf:[...duplicates]};
        await tx.insertPhoto(photo,capture.bytes);
        await audit(tx,actor,'checkers.capture','',null,photo,timestamp);
        // Duplicate photographs are retained, never silently replaced or deleted.
        return structuredClone(photo);
      });
    }
  };
}
