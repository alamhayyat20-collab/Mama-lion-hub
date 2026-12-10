import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createPilot} from './server.mjs';
const pilot=createPilot();
let url;
const credentials=Object.fromEntries(pilot.demoCredentials().map(x=>[x.id,x]));
before(async()=>{url=await pilot.start();});
after(()=>new Promise(resolve=>pilot.server.close(resolve)));
const get=(path,cookie)=>fetch(url+path,{headers:cookie?{cookie}:{}});
const post=(path,data,cookie,origin=url)=>fetch(url+path,{method:'POST',headers:{
  'Content-Type':'application/json',origin,...(cookie?{cookie}:{})
},body:JSON.stringify(data)});
async function login(id){
  const r=await post('/api/login',credentials[id]);
  assert.equal(r.status,200);
  assert.match(r.headers.get('set-cookie'),/HttpOnly; SameSite=Strict/);
  return r.headers.get('set-cookie').split(';')[0];
}
test('HTTP route verifies session, worker portal, credentials, and same-origin POST',async()=>{
  assert.equal((await get('/api/crew/me')).status,401);
  assert.equal((await post('/api/login',{...credentials['DEMO-CREW01'],pin:'abcdef'})).status,401);
  assert.equal((await post('/api/login',{...credentials['DEMO-CREW01'],app:'parol'})).status,401);
  assert.equal((await post('/api/login',credentials['DEMO-CREW01'],null,'https://other.test')).status,403);
  const worker=await login('DEMO-CREW01');
  const me=await (await get('/api/crew/me',worker)).json();
  assert.deepEqual([me.staffId,me.branch,me.shift,me.checkers],['DEMO-CREW01','Mama Lion','09:00–18:00',false]);
  assert.equal((await get('/api/parol',worker)).status,403);
  assert.equal((await post('/api/logout',{},worker)).status,200);
  assert.equal((await get('/api/crew/me',worker)).status,401);
});
test('authorized CHECKERS selection and revocation update own UI data and audit only',async()=>{
  const officer=await login('DEMO-PAROL01'), limited=await login('DEMO-PAROL02');
  const worker=await login('DEMO-CREW01'), ordinary=await login('DEMO-STAFF01');
  assert.equal((await get('/api/crew/me',officer)).status,403);
  assert.equal((await (await get('/api/crew/me',ordinary)).json()).staffId,'DEMO-STAFF01');
  const list=await (await get('/api/parol',limited)).json();
  assert.deepEqual(list.participants.map(x=>x.staffId),['DEMO-CREW01','DEMO-CREW02']);
  assert.equal(list.appointment,null);assert.equal(list.audit,null);
  const body={ids:['DEMO-CREW01'],reason:'Ujian pelantikan'};
  assert.equal((await post('/api/parol/checkers',body,limited)).status,403);
  assert.equal((await post('/api/parol/checkers',{...body,ids:['DEMO-STAFF01']},officer)).status,403);
  assert.equal((await post('/api/parol/checkers',{...body,ids:['DEMO-CREW01','DEMO-CREW02','DEMO-STAFF01']},officer)).status,400);
  assert.equal((await post('/api/parol/checkers',body,officer)).status,200);
  const own=await (await get('/api/crew/me',worker)).json();
  assert.equal(own.checkers,true);assert.deepEqual(own.times,['07:00','19:00']);
  assert.equal((await (await get('/api/crew/me',ordinary)).json()).checkers,false);
  assert.equal((await post('/api/parol/checkers',{ids:[],reason:'Ujian pembatalan'},officer)).status,200);
  const audit=(await (await get('/api/parol',officer)).json()).audit;
  assert.equal(audit.length,2);
  assert.deepEqual([audit[0].actor,audit[0].before.ids,audit[0].after.ids],['DEMO-PAROL01',['DEMO-CREW01'],[]]);
  assert.equal((await (await get('/api/crew/me',worker)).json()).checkers,false);
});
