import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAccess, visibleGroups, legacyCapabilities } from './access.mjs';
import { projectQueue, createQueueReader, operationDay } from './queue.mjs';
import { createCheckers } from './checkers.mjs';

const NOW=Date.parse('2026-12-10T11:00:00Z');
function accessFixture(extra={}) {
  const authority={uid:'synthetic-user',staffId:'SYNTHETIC_1',role:'worker',active:true,version:1,
    apps:['crew'],permissions:['self.read','salary.read'],workerIds:[],programmes:[],...extra};
  const session={uid:authority.uid,expiresAt:NOW+60000,version:1};
  const authorize=createAccess({resolveSession:async token=>token === 'synthetic-session' ? session : null,
    readAuthority:async()=>authority,now:()=>NOW});
  return {authority,session,authorize};
}
const rejectCode=(promise,code)=>assert.rejects(promise,error=>error.code===code);
test('deny anonymous, forged session object, unassigned app and missing permission',async()=>{
  const {authorize}=accessFixture();
  await rejectCode(authorize('', 'crew','self.read'),'SESSION_REQUIRED');
  await rejectCode(authorize({uid:'synthetic-user',role:'owner'},'crew','self.read'),'SESSION_REQUIRED');
  await rejectCode(authorize('synthetic-session','parol','self.read'),'APP_NOT_ASSIGNED');
  await rejectCode(authorize('synthetic-session','crew','finance.read'),'PERMISSION_REQUIRED');
});
test('revocation, stopped employee and session version are re-read for every request',async()=>{
  const h=accessFixture();await h.authorize('synthetic-session','crew','self.read');
  h.authority.active=false;await rejectCode(h.authorize('synthetic-session','crew','self.read'),'ACCESS_REVOKED');
  h.authority.active=true;h.authority.version=2;
  await rejectCode(h.authorize('synthetic-session','crew','self.read'),'ACCESS_REVOKED');
});
test('expired sessions and removed subpermission fail immediately',async()=>{
  const h=accessFixture();h.session.expiresAt=NOW;
  await rejectCode(h.authorize('synthetic-session','crew','self.read'),'SESSION_EXPIRED');
  h.session.expiresAt=NOW+100;h.authority.permissions=[];
  await rejectCode(h.authorize('synthetic-session','crew','self.read'),'PERMISSION_REQUIRED');
});
test('management role alone grants nothing and officer schedule permission is restricted to Parol',async()=>{
  const h=accessFixture({role:'owner',apps:['crew','parol','akaun'],permissions:[]});
  await rejectCode(h.authorize('synthetic-session','akaun','access.grant'),'PERMISSION_REQUIRED');
  h.authority.permissions=['checkers.schedule.edit','parol.enter'];
  await rejectCode(h.authorize('synthetic-session','parol','checkers.schedule.edit'),'OFFICER_REQUIRED');
  h.authority.role='officer';await h.authorize('synthetic-session','parol','checkers.schedule.edit');
  await rejectCode(h.authorize('synthetic-session','crew','checkers.schedule.edit'),'OFFICER_REQUIRED');
});
test('six groups default hidden; MO/HR do not implicitly grant money or customer access',()=>{
  assert.deepEqual(visibleGroups({permissions:[]}),[]);
  assert.deepEqual(legacyCapabilities({mo:true,peranan:'Admin',manager:true}),['order.create']);
  assert.deepEqual(visibleGroups({permissions:['roster.edit']}),['HR/Manager']);
  assert.deepEqual(legacyCapabilities({aktif:false,mo:true,kuasa:{bankin:true}}),[]);
});
test('workers cannot read other salaries; owner-only actions require Akaun',async()=>{
  const h=accessFixture({permissions:['salary.read','finance.read'],apps:['crew','akaun']});
  await h.authorize('synthetic-session','crew','salary.read',{staffId:'SYNTHETIC_1'});
  await rejectCode(h.authorize('synthetic-session','crew','salary.read',{staffId:'SYNTHETIC_2'}),'OTHER_WORKER_DENIED');
  await rejectCode(h.authorize('synthetic-session','akaun','finance.read'),'OWNER_AKAUN_REQUIRED');
  h.authority.role='owner';await rejectCode(h.authorize('synthetic-session','crew','finance.read'),'OWNER_AKAUN_REQUIRED');
  await h.authorize('synthetic-session','akaun','finance.read');
});
test('Parol entry does not imply participant access; ordinary employees and unassigned participants denied',async()=>{
  const h=accessFixture({role:'officer',apps:['parol'],permissions:['participant.read'],workerIds:['SYNTHETIC_2'],programmes:['CSI']});
  await h.authorize('synthetic-session','parol','participant.read',{staffId:'SYNTHETIC_2',programme:'CSI'});
  await rejectCode(h.authorize('synthetic-session','parol','participant.read',{staffId:'SYNTHETIC_2',programme:'ordinary'}),'PROGRAMME_DENIED');
  await rejectCode(h.authorize('synthetic-session','parol','participant.read',{staffId:'SYNTHETIC_3',programme:'CSI'}),'PARTICIPANT_NOT_ASSIGNED');
  h.authority.role='worker';h.authority.permissions=['self.read'];
  await rejectCode(h.authorize('synthetic-session','parol','self.read'),'PAROL_ENTRY_REQUIRED');
});
const order=(id,status,extra={})=>({id,status,plat:'DEMO 1',cawangan:'mama-lion',tarikh:'2026-12-10',aktif:status!=='Selesai',...extra});
test('queue projection counts two branches and strips nested RM, PII and public photo URLs',()=>{
  const rows=['Menunggu','Cuci','Kering','QC','Siap','Selesai'].map((s,i)=>order('demo'+i,s,{
    jumlah:999,nama:'SYNTHETIC_PRIVATE',telefon:'SYNTHETIC_PRIVATE',ahli:{token:'SYNTHETIC_PRIVATE'},
    photoId:'https://example.test/private-token',mo:{nama:'SYNTHETIC_PRIVATE'}}));
  rows.push(order('lk','Menunggu',{cawangan:'lion-king'}),order('training','Menunggu',{latihan:true}),order('cancel','Batal'));
  const p=projectQueue(rows,'2026-12-10');
  assert.deepEqual(p.branches.map(b=>[b.registeredToday,b.queue,b.inProgress,b.readyUnpaid,b.readyPaid]),[[6,1,3,1,1],[1,1,0,0,0]]);
  const json=JSON.stringify(p);assert.doesNotMatch(json,/SYNTHETIC_PRIVATE|999|jumlah|nama|telefon|ahli|https:/);
});
test('active prior-day orders remain visible without adding to registrations today',()=>{
  const p=projectQueue([order('a','Menunggu',{tarikh:'2026-12-09'}),order('b','Selesai',{tarikh:'2026-12-09'})],'2026-12-10');
  assert.equal(p.branches[0].registeredToday,0);assert.equal(p.branches[0].queue,1);
});
test('invalid/duplicate source records rejected rather than reporting misleading counts',()=>{
  assert.throws(()=>projectQueue([order('a','Menunggu'),order('a','Siap')],'2026-12-10'),{code:'DUPLICATE_SOURCE_ORDER'});
  assert.throws(()=>projectQueue([order('a','UNKNOWN')],'2026-12-10'),{code:'INVALID_SOURCE_ORDER'});
  assert.throws(()=>projectQueue([],'2026-02-30'),{code:'INVALID_QUEUE_INPUT'});
});
test('operation day changes at 04:00 Malaysia and denied reader never calls source',async()=>{
  assert.equal(operationDay(Date.parse('2026-12-09T19:59:59Z')),'2026-12-09');
  assert.equal(operationDay(Date.parse('2026-12-09T20:00:00Z')),'2026-12-10');
  let reads=0;const reader=createQueueReader({authorize:async()=>{throw Error('denied');},listOrders:async()=>{reads++;return [];}});
  await assert.rejects(reader('x','parol'));assert.equal(reads,0);
});

// Only a test adapter. No operational database or API is connected.
function checkerFixture(authorizeAdapter) {
  let state={selected:null,schedule:null,audit:[],photos:[],receipts:{},workers:{},groups:['DEMO_GROUP']};
  for(const id of ['A','B','C']) state.workers[id]={active:true,programme:'CSI'};
  const actor={uid:'SYNTHETIC_UID',staffId:'A'};
  let tail=Promise.resolve();let denied=false;
  const repository={transaction:fn=>{
    const task=tail.then(async()=>{
      const draft=structuredClone(state);
      const tx={worker:async id=>draft.workers[id],checkers:async()=>draft.selected,setCheckers:async v=>draft.selected=v,
        schedule:async()=>draft.schedule,setSchedule:async v=>draft.schedule=v,appendAudit:async v=>draft.audit.push(v),
        participantGroup:async id=>draft.groups.includes(id),consumeCapture:async key=>{const v=draft.receipts[key];delete draft.receipts[key];return v ? {...v,bytes:Buffer.from(v.bytes)} : null;},
        photoIdsByHash:async hash=>draft.photos.filter(p=>p.meta.hash===hash).map(p=>p.meta.id),
        insertPhoto:async(meta,bytes)=>draft.photos.push({meta,bytes})};
      const result=await fn(tx);state=draft;return result;
    });tail=task.catch(()=>{});return task;
  }};
  const service=createCheckers({authorize:authorizeAdapter || (async()=>{if(denied)throw Error('revoked');return actor;}),repository,now:()=>NOW});
  const bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a+n0AAAAASUVORK5CYII=','base64');
  return {service,actor,bytes,state:()=>state,revoke:()=>denied=true,
    receipt:(key,overrides={})=>state.receipts[key]={uid:actor.uid,expiresAt:NOW+1000,scheduleVersion:state.schedule?.version||0,
      slot:0,branch:'lion-king',groupId:'DEMO_GROUP',bytes,...overrides}};
}
test('assignment allows at most two active participants, with transactional audit',async()=>{
  const h=checkerFixture();
  await rejectCode(h.service.assign('x',['A','B','C'],'synthetic reason'),'MAX_TWO_CHECKERS_AND_REASON_REQUIRED');
  await rejectCode(h.service.assign('x',['A','A'],'synthetic reason'),'MAX_TWO_CHECKERS_AND_REASON_REQUIRED');
  h.state().workers.C.programme='ordinary';
  await rejectCode(h.service.assign('x',['A','C'],'synthetic reason'),'CHECKER_MUST_BE_ACTIVE_PARTICIPANT');
  assert.equal(h.state().audit.length,0);
  await h.service.assign('x',['A','B'],'synthetic reason');assert.equal(h.state().audit.length,1);
});
test('global schedule defaults to 07:00/19:00 and concurrent stale change is rejected',async()=>{
  const h=checkerFixture();
  const r=await Promise.allSettled([h.service.changeSchedule('x',['08:00','20:00'],0,'synthetic reason'),h.service.changeSchedule('x',['09:00','21:00'],0,'synthetic reason')]);
  assert.equal(r.filter(x=>x.status==='fulfilled').length,1);
  assert.equal(r.find(x=>x.status==='rejected').reason.code,'SCHEDULE_CHANGED');
  assert.deepEqual(h.state().audit[0].before.times,['07:00','19:00']);
  assert.equal(h.state().audit[0].timestamp,NOW);
});
test('both checkers may capture any approved group/branch; originals and duplicates retained',async()=>{
  const h=checkerFixture();await h.service.assign('x',['A','B'],'synthetic reason');
  h.receipt('a');const p1=await h.service.recordCapture('x','crew','a');
  h.actor.staffId='B';h.receipt('b',{branch:'mama-lion'});const p2=await h.service.recordCapture('x','pekerja','b');
  assert.deepEqual(p2.duplicateOf,[p1.id]);assert.equal(h.state().photos.length,2);
  assert.deepEqual(Buffer.from(h.state().photos[0].bytes),h.bytes);assert.equal(p1.timestamp,NOW);
  await rejectCode(h.service.recordCapture('x','crew','a'),'CAPTURE_EXPIRED');
});
test('checker removal, permission revocation and expired capture receipts deny submission',async()=>{
  const h=checkerFixture();await h.service.assign('x',['A','B'],'synthetic reason');h.receipt('a');
  await h.service.assign('x',['B','C'],'synthetic reason');
  await rejectCode(h.service.recordCapture('x','crew','a'),'CHECKER_REVOKED');
  h.actor.staffId='B';h.receipt('b',{expiresAt:NOW});
  await rejectCode(h.service.recordCapture('x','crew','b'),'CAPTURE_EXPIRED');
  h.revoke();await assert.rejects(h.service.changeSchedule('x',['08:00','20:00'],0,'synthetic reason'));
});
test('capture failure rolls back receipt consumption, photo and audit together',async()=>{
  const h=checkerFixture();await h.service.assign('x',['A','B'],'synthetic reason');h.receipt('a',{groupId:'NOT_APPROVED'});
  await rejectCode(h.service.recordCapture('x','crew','a'),'GROUP_NOT_APPROVED');
  assert.ok(h.state().receipts.a);assert.equal(h.state().photos.length,0);assert.equal(h.state().audit.length,1);
});
test('capture identity, stale global schedule and non-image originals are rejected',async()=>{
  const h=checkerFixture();await h.service.assign('x',['A','B'],'synthetic reason');
  h.receipt('wrong',{uid:'OTHER_SYNTHETIC_UID'});
  await rejectCode(h.service.recordCapture('x','crew','wrong'),'CAPTURE_EXPIRED');
  h.receipt('invalid',{bytes:Buffer.from('not-an-image')});
  await rejectCode(h.service.recordCapture('x','crew','invalid'),'INVALID_ORIGINAL');
  h.receipt('old');await h.service.changeSchedule('x',['08:00','20:00'],0,'synthetic reason');
  await rejectCode(h.service.recordCapture('x','crew','old'),'CAPTURE_SCHEDULE_CHANGED');
  assert.equal(h.state().photos.length,0);
});

test('V2 appointment uses real Parol officer authorization; Akaun cannot appoint',async()=>{
  const a=accessFixture({role:'officer',apps:['parol','akaun','crew'],permissions:['checkers.assign']});
  const h=checkerFixture(a.authorize);
  await h.service.assign('synthetic-session',['A','B'],'DEMO appointment');
  assert.equal(h.state().audit[0].actor,a.authority.uid);
  await rejectCode(a.authorize('synthetic-session','akaun','checkers.assign'),'OFFICER_REQUIRED');
  await rejectCode(a.authorize('synthetic-session','crew','checkers.assign'),'OFFICER_REQUIRED');
  a.authority.role='owner';a.authority.permissions.push('parol.enter');
  await rejectCode(h.service.assign('synthetic-session',[],'DEMO cancellation'),'OFFICER_REQUIRED');
  a.authority.role='worker';
  await rejectCode(h.service.assign('synthetic-session',[],'DEMO cancellation'),'OFFICER_REQUIRED');
  assert.equal(h.state().audit.length,1);
  assert.deepEqual(h.state().selected.ids,['A','B']);
});

test('V2 appointment permission and session revocation apply to every mutation',async()=>{
  const a=accessFixture({role:'officer',apps:['parol'],permissions:[]});
  const h=checkerFixture(a.authorize);
  await rejectCode(h.service.assign('synthetic-session',['A'],'DEMO appointment'),'PERMISSION_REQUIRED');
  a.authority.permissions=['checkers.assign'];
  await h.service.assign('synthetic-session',['A'],'DEMO appointment');
  a.authority.permissions=[];
  await rejectCode(h.service.assign('synthetic-session',[],'DEMO cancellation'),'PERMISSION_REQUIRED');
  a.authority.permissions=['checkers.assign'];a.authority.active=false;
  await rejectCode(h.service.assign('synthetic-session',[],'DEMO cancellation'),'ACCESS_REVOKED');
  assert.deepEqual(h.state().selected.ids,['A']);assert.equal(h.state().audit.length,1);
});

test('V2 one or zero CHECKERS supports cancellation and immediately denies old capture',async()=>{
  const h=checkerFixture();
  await h.service.assign('x',['A','B'],'DEMO appointment');h.receipt('old');
  await h.service.assign('x',['B'],'DEMO remove A');
  await rejectCode(h.service.recordCapture('x','crew','old'),'CHECKER_REVOKED');
  assert.ok(h.state().receipts.old);
  const result=await h.service.assign('x',[],'DEMO remove all');
  assert.deepEqual(result,{ids:[],version:3});
  assert.deepEqual(h.state().audit[2].before,{ids:['B'],version:2});
  assert.deepEqual(h.state().audit[2].after,result);
  assert.equal(h.state().audit[2].reason,'DEMO remove all');
  assert.equal(h.state().audit[2].timestamp,NOW);
  h.actor.staffId='B';h.receipt('b');
  await rejectCode(h.service.recordCapture('x','crew','b'),'CHECKER_REVOKED');
  assert.equal(h.state().photos.length,0);
});

test('V2 invalid replacements leave appointments, versions and audit unchanged',async()=>{
  const h=checkerFixture();await h.service.assign('x',['A','B'],'DEMO appointment');
  for(const ids of [null,[' '],['A',null],['A','A'],['A','B','C']]) {
    await rejectCode(h.service.assign('x',ids,'DEMO replacement'),'MAX_TWO_CHECKERS_AND_REASON_REQUIRED');
  }
  await rejectCode(h.service.assign('x',[],' '),'MAX_TWO_CHECKERS_AND_REASON_REQUIRED');
  h.state().workers.C.active=false;
  await rejectCode(h.service.assign('x',['C'],'DEMO replacement'),'CHECKER_MUST_BE_ACTIVE_PARTICIPANT');
  assert.deepEqual(h.state().selected,{ids:['A','B'],version:1});assert.equal(h.state().audit.length,1);
});

test('V2 concurrent replacements retain global maximum and serial audit versions',async()=>{
  const h=checkerFixture();
  await Promise.all([h.service.assign('x',['A','B'],'DEMO appointment'),h.service.assign('x',['B','C'],'DEMO replacement')]);
  assert.deepEqual(h.state().selected,{ids:['B','C'],version:2});
  assert.deepEqual(h.state().audit[1].before,h.state().audit[0].after);
});
