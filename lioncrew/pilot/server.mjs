import { createServer } from 'node:http';
import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createAccess, AccessError, deny } from '../server/access.mjs';
import { createCheckers, DEFAULT_SCHEDULE } from '../server/checkers.mjs';

const files = {
  '/crew': ['index.html','text/html'], '/parol': ['index.html','text/html'],
  '/pilot.js': ['pilot.js','text/javascript'], '/pilot.css': ['pilot.css','text/css']
};
const DEMO_DATE='2026-12-10';
const staff = [
  {staffId:'DEMO-CREW01',name:'Peserta Ujian 01',programme:'PBSL',branch:'Mama Lion',active:true,shift:'09:00–18:00'},
  {staffId:'DEMO-CREW02',name:'Peserta Ujian 02',programme:'CSI',branch:'Lion King',active:true,shift:'12:00–21:00'},
  {staffId:'DEMO-STAFF01',name:'Pekerja Ujian 01',programme:'ordinary',branch:'Lion King',active:true,shift:'08:00–17:00'}
];
const membership = new Map(staff.map(x => [x.staffId,x]));
const staffIds = staff.filter(x => ['PBSL','CSI'].includes(x.programme)).map(x => x.staffId);
const officers = [
  {uid:'DEMO-PAROL01',permissions:['participant.read','checkers.assign','audit.read']},
  {uid:'DEMO-PAROL02',permissions:['participant.read']}
];
const principals = new Map([
  ...staff.map(x => [x.staffId,{uid:x.staffId,staffId:x.staffId,role:'worker',version:1,active:true,apps:['crew'],permissions:['self.read',...(staffIds.includes(x.staffId)?['checkers.capture']:[])]}]),
  ...officers.map(x => [x.uid,{...x,role:'officer',version:1,active:true,apps:['parol'],workerIds:staffIds,programmes:['PBSL','CSI']}])
]);
const projectStaff = ({staffId,name,branch,shift}) => ({staffId,name,branch,shift,date:DEMO_DATE});
const createPin = () => String(randomInt(100000, 1000000));
const equalPin = (a,b) => typeof a==='string' && /^[0-9]{6}$/.test(a) && timingSafeEqual(Buffer.from(a),Buffer.from(b));

function json(res,status,data,headers={}) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8',...headers});
  res.end(JSON.stringify(data));
}
function sessionCookie(value, ttl) {
  return `pilot_session=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${ttl}`;
}
async function body(req) {
  if(req.headers['content-type'] !== 'application/json') deny(415,'JSON_REQUIRED');
  let raw='';
  for await(const part of req) {
    raw+=part;
    if(raw.length>8192) deny(413,'BODY_TOO_LARGE');
  }
  try {
    const value=JSON.parse(raw);
    if(!value || Array.isArray(value) || typeof value !== 'object') throw Error();
    return value;
  } catch { deny(400,'INVALID_JSON'); }
}

export function createPilot() {
  const pins = new Map([...principals.keys()].map(k=>[k,createPin()]));
  const sessions = new Map();
  let state={checkers:null,audit:[]};
  let tail=Promise.resolve();
  let failures=[];
  const repository={transaction(fn) {
    const task=tail.then(async()=>{
      const draft=structuredClone(state);
      const result=await fn({
        worker:async id=>membership.get(id),
        checkers:async()=>draft.checkers,
        setCheckers:async value=>{draft.checkers=value;},
        appendAudit:async entry=>{draft.audit.push(entry);}
      });
      state=draft;
      return result;
    });
    tail=task.catch(()=>{});
    return task;
  }};
  const authorize=createAccess({
    resolveSession:async token=>sessions.get(token),readAuthority:async uid=>principals.get(uid)
  });
  const checkers=createCheckers({authorize,repository});
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
    res.setHeader('X-Content-Type-Options','nosniff');
    const base=`http://127.0.0.1:${server.address()?.port}`;
    if(req.headers.host !== base.slice(7)) return json(res,403,{error:'LOOPBACK_ONLY'});
    let path;
    try {
      path=new URL(req.url,base).pathname;
      const method=req.method;
      const fetchSite=req.headers['sec-fetch-site'];
      if(method==='POST' && (req.headers.origin!==base || (fetchSite!==undefined && !['same-origin','none'].includes(fetchSite)))) deny(403,'ORIGIN_DENIED');
      const token=(req.headers.cookie??'').match(/(?:^|;\s*)pilot_session=([a-f0-9]{64})(?:;|$)/)?.[1]??'';
      if(method==='GET' && Object.hasOwn(files,path)) {
        const [name,type]=files[path];
        res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});
        return res.end(await readFile(new URL(name,import.meta.url)));
      }
      if(method==='GET' && path==='/') {
        res.writeHead(302, {Location:'/crew'}); return res.end();
      }
      if(method==='POST' && path==='/api/login') {
        const {app,id,pin}=await body(req);
        const now=Date.now();
        failures=failures.filter(t=>now-t<60000);
        if(failures.length>=12) deny(429,'LOGIN_LIMIT');
        const p=principals.get(id);
        if(!p?.apps.includes(app) || !equalPin(pin,pins.get(id))) {
          failures.push(now); deny(401,'LOGIN_DENIED');
        }
        for(const [key,value] of sessions) if(value.expiresAt<=now) sessions.delete(key);
        sessions.delete(token);
        const fresh=randomBytes(32).toString('hex');
        sessions.set(fresh,{uid:p.uid,version:p.version,expiresAt:now+1800000});
        return json(res,200,{app},{'Set-Cookie':sessionCookie(fresh,1800)});
      }
      if(method==='POST' && path==='/api/logout') {
        sessions.delete(token);
        return json(res,200,{}, {'Set-Cookie':sessionCookie('',0)});
      }
      if(method==='GET' && path==='/api/crew/me') {
        const p=await authorize(token,'crew','self.read');
        const row=membership.get(p.staffId);
        if(!row?.active) deny(403,'ACTIVE_STAFF_REQUIRED');
        const appointed=p.permissions.includes('checkers.capture') &&
          ['PBSL','CSI'].includes(row.programme) && state.checkers?.ids.includes(p.staffId);
        return json(res,200,{...projectStaff(row),checkers:appointed===true,times:appointed?DEFAULT_SCHEDULE.times:[]});
      }
      if(method==='GET' && path==='/api/parol') {
        const rows=[];
        for(const id of staffIds) {
          const row=membership.get(id);
          try { await authorize(token,'parol','participant.read',row); }
          catch(error){ if(error.code==='PARTICIPANT_NOT_ASSIGNED'||error.code==='PROGRAMME_DENIED') continue; throw error; }
          rows.push(projectStaff(row));
        }
        let appointment=null;
        let audit=null;
        try {
          await authorize(token,'parol','checkers.assign');
          appointment={ids:state.checkers?.ids??[],times:DEFAULT_SCHEDULE.times};
        } catch(error) { if(error.code!=='PERMISSION_REQUIRED') throw error; }
        try {
          await authorize(token,'parol','audit.read');
          audit=state.audit.slice(-20).reverse();
        } catch(error) { if(error.code!=='PERMISSION_REQUIRED') throw error; }
        return json(res,200,{participants:rows,appointment,audit});
      }
      if(method==='POST' && path==='/api/parol/checkers') {
        await authorize(token,'parol','checkers.assign');
        const {ids,reason}=await body(req);
        return json(res,200,await checkers.assign(token,ids,reason));
      }
      return json(res,404,{error:'NOT_FOUND'});
    } catch(error) {
      if(!(error instanceof AccessError)) console.error('Pilot request failed',error.name);
      if(!res.headersSent) json(res,error instanceof AccessError?error.status:500,{error:error instanceof AccessError?error.code:'PILOT_ERROR'});
      else res.end();
    }
  });
  return {
    server,
    start: (port=0)=>new Promise((resolve,reject)=>{
      server.once('error',reject);
      server.listen(port,'127.0.0.1',()=>{server.off('error',reject);resolve(`http://127.0.0.1:${server.address().port}`);});
    }),
    demoCredentials:()=>[...pins].map(([id,pin])=>({id,pin,app:principals.get(id).apps[0]}))
  };
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const pilot=createPilot();
  console.log('Ujian setempat sahaja · tiada Firebase · data rekaan');
  console.log(await pilot.start(process.env.PORT===undefined?4177:Number(process.env.PORT)));
  console.table(pilot.demoCredentials());
}
