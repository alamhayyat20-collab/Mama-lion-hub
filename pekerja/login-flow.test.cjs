// Run: node --test pekerja/login-flow.test.cjs
// Execute the shipped login functions with fake Auth/Firestore and a small DOM.
// No production credentials, records or network calls are used.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8') + fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
const section = (a, b) => html.slice(html.indexOf(a), html.indexOf(b, html.indexOf(a)));
const source = [
  section('const EMAIL_PEKERJA', 'const CAWANGAN'),
  section('const $ =', 'let dev ='),
  section('let dev =', '// Cawangan tempat bertugas'),
  section('async function aksesPengurusan', 'function skrinPin'),
  section('let pasangPrompt =', "if('serviceWorker' in navigator)")
].join('\n');

function harness({search='', app='pekerja', legacy=null, worker=null, owner=false, hr=false, offline=false, standalone=false}={}) {
  const elements = new Map();
  const storage = new Map();
  const calls = { signIn: [], migrated: [], snapshots: [] };
  function element(id) {
    if(!elements.has(id)) elements.set(id, {
      value:'', textContent:'', disabled:false, dataset:{},
      classList:{add(){},remove(){}}, style:{},
      set innerHTML(value){
        this.html = value;
        for(const m of value.matchAll(/id="([^"]+)"[^>]*?(?:value="([^"]*)")?[^>]*>/g)) {
          if(m[1] === id) continue;
          const e = element(m[1]);
          const v = m[0].match(/value="([^"]*)"/); if(v) e.value = v[1];
        }
      }, get innerHTML(){return this.html || '';}
    });
    return elements.get(id);
  }
  for(const id of ['app','nav','hLogo','hSub','hKanan','toast']) element(id);
  const auths = new Map();
  const getAuth = app => {
    if(!auths.has(app.name)) auths.set(app.name, {currentUser:app.name === '[DEFAULT]' ? legacy : worker, authStateReady:async()=>{}});
    return auths.get(app.name);
  };
  const context = vm.createContext({
    URL, URLSearchParams, TextEncoder, Date, Promise,
    location:{search,origin:'https://example.test',pathname:'/Mama-lion-hub/'+app+'/',href:'https://example.test/Mama-lion-hub/'+app+'/'+search},
    window:{top:1,parent:{postMessage(){}},addEventListener(){}}, navigator:{userAgent:'Android'},
    matchMedia:()=>({matches:standalone}),
    localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    document:{querySelector:s=>elements.get(s.slice(1))||null,querySelectorAll:()=>[]},
    firebaseConfig:{projectId:'test-only'}, initializeApp:(_,name='[DEFAULT]')=>({name}), getAuth,
    getFirestore:app=>({app}), pasangLogoApps:()=>({untuk:()=>'', henti(){}}), collection:(...args)=>args, doc:(...args)=>args,
    getDoc:async ref=>{
      if(offline) throw new Error('offline');
      const kind=ref.at(-2);
      return {exists:()=>kind === 'pemilik' ? owner : !!hr, data:()=>({aktif:hr !== 'inactive'})};
    },
    updateCurrentUser:async(auth,u)=>{ calls.migrated.push(u.uid); auth.currentUser=u; },
    onAuthStateChanged:(auth,callback)=>{calls.auth=auth;calls.authCallback=callback;},
    onSnapshot:(ref,callback)=>{calls.snapshots.push(callback);return ()=>{};},
    signInWithEmailAndPassword:async(...args)=>calls.signIn.push(args), signOut:async()=>{},
    PUSAT:'mama-lion', CAWANGAN:[{id:'mama-lion'}], hariIni:()=> '2026-12-08',
    panduanPasang:()=>{calls.installHelp=true;},
    setTimeout:()=>0, clearTimeout(){}, confirm:()=>true,
    skrinPin:st=>{calls.pin=st.id;}, masuk:st=>{calls.entered=st.id;}, keluar:()=>{},
    console
  });
  // A top-level browser window, rather than an iframe.
  vm.runInContext('window.top = window;',context);
  vm.runInContext(source,context);
  return {context,calls,elements,storage,run:s=>vm.runInContext(s,context),element};
}
const adminUser={uid:'owner-uid',email:'owner@example.test'};
const phoneUser={uid:'phone-uid',email:'pekerja@mamalion.app'};
const ordinary={id:'staff-1',idStaf:'ML001',c:'mama-lion',aktif:true,peranan:'Pekerja'};
const adminStaff={...ordinary,id:'admin-1',idStaf:'ADMIN1',peranan:'Admin'};
async function start(h,user){await h.run('mulaPengesahan()');await h.calls.authCallback(user);}
function staffSnapshot(h,staff){h.calls.snapshots[0]({docs:staff.map(s=>({id:s.id,data:()=>s}))});}

test('fresh phone can install before activation, without an Admin selector',async()=>{
  const h=harness();await start(h,null);
  assert.match(h.element('app').innerHTML,/Pasang Apps Pekerja/);
  assert.doesNotMatch(h.element('app').innerHTML,/Mod Admin/);
  assert.equal(typeof h.element('btnPasang').onclick,'function');
  await h.element('btnPasang').onclick();assert.equal(h.calls.installHelp,true);
  h.element('em').value=adminUser.email;h.element('pw').value='test-password';
  await h.element('btnDev').onclick();assert.equal(h.calls.signIn.length,0);
});
test('owner session in Akaun does not turn a normal phone into an Admin login',async()=>{
  const h=harness({legacy:adminUser});await start(h,null);
  assert.equal(h.calls.auth===h.run('getAuth(fbAsal)'),false);
  assert.equal(h.calls.migrated.length,0);
  assert.match(h.element('app').innerHTML,/Pasang Apps Pekerja/);
  assert.equal(h.run('getAuth(fbAsal).currentUser.uid'),adminUser.uid);
});
test('legacy worker device session migrates without signing out the default app',async()=>{
  const h=harness({legacy:phoneUser});await start(h,phoneUser);
  assert.deepEqual(h.calls.migrated,['phone-uid']);
  assert.equal(h.run('getAuth(fbAsal).currentUser.uid'),'phone-uid');
});
test('ordinary active ID reaches PIN on the normal worker route',async()=>{
  const h=harness({legacy:adminUser,worker:phoneUser});await start(h,phoneUser);
  staffSnapshot(h,[ordinary]);h.element('lId').value='ml001';h.element('btnId').onclick();
  assert.equal(h.calls.pin,ordinary.id);
});
test('inactive ID cannot reach PIN',async()=>{
  const h=harness({worker:phoneUser});await start(h,phoneUser);
  staffSnapshot(h,[{...ordinary,aktif:false}]);h.element('lId').value='ML001';h.element('btnId').onclick();
  assert.equal(h.calls.pin,undefined);assert.match(h.element('app').innerHTML,/tidak aktif/);
});
test('authorized Akaun owner still needs an active Admin ID',async()=>{
  const h=harness({search:'?dari=akaun',legacy:adminUser,owner:true});await start(h,adminUser);
  staffSnapshot(h,[ordinary,adminStaff]);
  h.element('lId').value='ML001';h.element('btnId').onclick();assert.equal(h.calls.pin,undefined);
  h.element('lId').value='ADMIN1';h.element('btnId').onclick();assert.equal(h.calls.pin,adminStaff.id);
  assert.doesNotMatch(h.element('app').innerHTML,/Mod Admin/);
});
test('active HR admin can use the Akaun route',async()=>{
  const h=harness({search:'?dari=akaun',legacy:adminUser,hr:true});await start(h,adminUser);
  assert.equal(h.calls.snapshots.length,1);
});
test('URL parameters cannot authorize an unassigned or inactive HR account',async()=>{
  for(const hr of [false,'inactive']){
    const h=harness({search:'?dari=akaun',legacy:adminUser,hr});await start(h,adminUser);
    assert.equal(h.calls.snapshots.length,0);assert.match(h.element('app').innerHTML,/memerlukan kuasa/);
  }
});
test('legacy admin link requires the same authorization',async()=>{
  const h=harness({search:'?admin=1',legacy:adminUser});await start(h,adminUser);
  assert.equal(h.calls.snapshots.length,0);
});
test('missing session and failed authorization lookup fail closed',async()=>{
  for(const opts of [{legacy:null},{legacy:adminUser,offline:true}]){
    const h=harness({search:'?dari=akaun',...opts});await start(h,opts.legacy);
    assert.equal(h.calls.snapshots.length,0);assert.match(h.element('app').innerHTML,/Apps Pentadbiran/);
  }
});
test('worker, management and different Firebase users have separate ID sessions',async()=>{
  const h=harness({worker:phoneUser});await start(h,phoneUser);
  const k=h.run('kunciSesi()');assert.equal(k,'pk_sesi_pekerja:phone-uid');
  const a=harness({search:'?dari=akaun',owner:true,legacy:adminUser});await start(a,adminUser);
  assert.equal(a.run('kunciSesi()'),'pk_sesi_akaun:owner-uid');
});
test('installed app hides installation instructions',async()=>{
  const h=harness({standalone:true});await start(h,null);
  assert.doesNotMatch(h.element('app').innerHTML,/id="btnPasang"/);
});

// 🦁 Lion Crew (lioncrew/) guna kod yang sama — hanya peserta OBB PBSL / CSI
const peserta={...ordinary,id:'crew-1',idStaf:'ML020',obb:'PBSL'};
const pesertaCSI={...ordinary,id:'crew-2',idStaf:'LK020',obb:'CSI'};
test('Lion Crew: OBB participants (PBSL / CSI) reach PIN',async()=>{
  for(const st of [peserta,pesertaCSI]){
    const h=harness({app:'lioncrew',worker:phoneUser});await start(h,phoneUser);
    staffSnapshot(h,[ordinary,st]);h.element('lId').value=st.idStaf;h.element('btnId').onclick();
    assert.equal(h.calls.pin,st.id);
  }
});
test('Lion Crew: ordinary workers and other programmes are refused',async()=>{
  for(const st of [ordinary,{...ordinary,obb:'Lain-lain'},{...peserta,aktif:false}]){
    const h=harness({app:'lioncrew',worker:phoneUser});await start(h,phoneUser);
    staffSnapshot(h,[st]);h.element('lId').value=st.idStaf;h.element('btnId').onclick();
    assert.equal(h.calls.pin,undefined);
  }
  const h=harness({app:'lioncrew',worker:phoneUser});await start(h,phoneUser);
  staffSnapshot(h,[ordinary]);h.element('lId').value='ML001';h.element('btnId').onclick();
  assert.match(h.element('app').innerHTML,/bukan peserta Lion Crew/);
});
test('Lion Crew: separate session key, same phone account; Apps Pekerja still admits participants',async()=>{
  const h=harness({app:'lioncrew',worker:phoneUser});await start(h,phoneUser);
  assert.equal(h.run('kunciSesi()'),'lc_pk_sesi_pekerja:phone-uid');
  assert.match(h.element('app').innerHTML,/Lion Crew/);
  const p=harness({worker:phoneUser});await start(p,phoneUser);
  staffSnapshot(p,[peserta]);p.element('lId').value='ML020';p.element('btnId').onclick();
  assert.equal(p.calls.pin,peserta.id);
});

// 🛡 Lion Parol (lionparol/) — hanya ID dengan kuasa 🛡 parol / 🎖 parolPenuh
test('Lion Parol: only IDs with parol or parolPenuh reach PIN',async()=>{
  const pantau={...ordinary,id:'p-1',idStaf:'ML030',kuasa:{parol:true}};
  const pegawai={...ordinary,id:'p-2',idStaf:'ML031',kuasa:{parolPenuh:true}};
  for(const st of [pantau,pegawai]){
    const h=harness({app:'lionparol',worker:phoneUser});await start(h,phoneUser);
    staffSnapshot(h,[st]);h.element('lId').value=st.idStaf;h.element('btnId').onclick();
    assert.equal(h.calls.pin,st.id);
  }
  for(const st of [ordinary,peserta,{...pantau,aktif:false}]){
    const h=harness({app:'lionparol',worker:phoneUser});await start(h,phoneUser);
    staffSnapshot(h,[st]);h.element('lId').value=st.idStaf;h.element('btnId').onclick();
    assert.equal(h.calls.pin,undefined);
  }
  const h=harness({app:'lionparol',worker:phoneUser});await start(h,phoneUser);
  assert.equal(h.run('kunciSesi()'),'lp_pk_sesi_pekerja:phone-uid');
});
