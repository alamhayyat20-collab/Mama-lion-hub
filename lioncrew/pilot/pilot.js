const app=location.pathname==='/parol'?'parol':'crew';
const $=id=>document.getElementById(id);
const brand=app==='parol'?'Lion Parol':'Lion Crew 2.0';
document.title=brand+' · Ujian setempat';
$('brand').textContent=brand;
$('id-label').textContent=app==='parol'?'ID pegawai':'ID pekerja';
document.querySelector('nav a[href="/'+app+'"]').setAttribute('aria-current','page');
const say=msg=>{$('status').textContent=msg;};
function add(parent,tag,text,cls) {
  const e=document.createElement(tag);
  if(text!==undefined) e.textContent=text;
  if(cls) e.className=cls;
  parent.append(e);
  return e;
}
const errors={
  LOGIN_DENIED:'ID atau PIN tidak sah untuk portal ini.',
  LOGIN_LIMIT:'Terlalu banyak percubaan. Cuba semula dalam seminit.',
  MAX_TWO_CHECKERS_AND_REASON_REQUIRED:'Pilih maksimum dua peserta dan masukkan sebab sekurang-kurangnya lima aksara.',
  CHECKER_MUST_BE_ACTIVE_PARTICIPANT:'Pelantikan hanya untuk peserta aktif.',
  SESSION_EXPIRED:'Sesi tamat. Sila log masuk semula.',
  APP_NOT_ASSIGNED:'Gunakan ID yang ditetapkan untuk portal ini.'
};
const message=e=>errors[e.code]??'Tindakan tidak berjaya. Cuba semula.';
async function request(path,data) {
  const res=await fetch(path,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const value=await res.json();
  if(!res.ok) throw Object.assign(Error(value.error),{code:value.error,status:res.status});
  return value;
}
function showLogin(){
  $('content').replaceChildren();
  $('dashboard').hidden=true;
  $('login').hidden=false;
}
function renderCrew(data){
  const container=$('content');
  const card=add(container,'article',undefined,'card');
  add(card,'h1','Syif saya');add(card,'p',data.name+' · '+data.staffId);
  const date=new Intl.DateTimeFormat('ms-MY',{dateStyle:'long',timeZone:'Asia/Kuala_Lumpur'}).format(new Date(data.date+'T00:00:00Z'));
  add(card,'p',data.branch+' · '+date,'muted');
  add(card,'p',data.shift,'shift');
  if(data.checkers){
    const button=add(card,'button','CHECKERS');button.type='button';
    const panel=add(card,'section');panel.hidden=true;panel.id='checking-panel';
    button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',panel.id);
    button.onclick=()=>{panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));};
    add(panel,'h2','Pelantikan CHECKERS aktif');
    add(panel,'p','Masa sesi: '+data.times.join(' dan '));
    add(panel,'p','Rakaman kamera belum disambungkan dalam binaan ujian ini.','muted');
  }
}
function renderParol(data){
  const container=$('content');
  const card=add(container,'article',undefined,'card');
  add(card,'h1','Peserta berdaftar (ujian)');
  const participants=add(card,'ul');
  for(const row of data.participants) add(participants,'li',row.name+' · '+row.staffId+' · '+row.branch);
  if(data.appointment){
    const section=add(container,'section',undefined,'card');
    add(section,'h2','Pelantikan CHECKERS');
    add(section,'p','Masa sesi global: '+data.appointment.times.join(' dan '),'muted');
    const form=add(section,'form');form.id='assign-form';
    const selected=add(form,'fieldset');add(selected,'legend','Pilih maksimum dua peserta');
    for(const row of data.participants){
      const label=add(selected,'label',undefined,'option');
      const input=add(label,'input');input.type='checkbox';input.name='checkers';
      input.value=row.staffId;input.checked=data.appointment.ids.includes(row.staffId);
      label.append(row.name);
    }
    add(form,'p','Nyahpilih semua untuk membatalkan pelantikan.','muted');
    const why=add(form,'label','Sebab perubahan');why.htmlFor='reason';
    const reason=add(form,'textarea');reason.id='reason';reason.required=true;reason.minLength=5;reason.maxLength=500;
    const submit=add(form,'button','Simpan pelantikan');submit.type='submit';
    form.onsubmit=async event=>{
      event.preventDefault();submit.disabled=true;
      try{
        await request('/api/parol/checkers',{ids:new FormData(form).getAll('checkers'),reason:reason.value});
        await load();say('Pelantikan disimpan dan direkodkan dalam audit.');
      }catch(e){say(message(e));}
      finally {submit.disabled=false;}
    };
  }
  if(data.audit){
    const section=add(container,'section',undefined,'card');add(section,'h2','Audit pelantikan');
    if(!data.audit.length) add(section,'p','Belum ada perubahan.');
    const list=add(section,'ol');
    for(const row of data.audit){
      const item=add(list,'li');
      add(item,'strong',row.actor+' · '+new Intl.DateTimeFormat('ms-MY',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kuala_Lumpur'}).format(row.timestamp));
      add(item,'div','Sebelum: '+(row.before?.ids.join(', ')||'Tiada'));
      add(item,'div','Selepas: '+(row.after.ids.join(', ')||'Tiada'));
      add(item,'div','Sebab: '+row.reason);
    }
  }
}
async function load(){
  try{
    const data=await request(app==='crew'?'/api/crew/me':'/api/parol');
    $('login').hidden=true;
    $('content').replaceChildren();
    (app==='crew'?renderCrew:renderParol)(data);
    $('dashboard').hidden=false;
  } catch(e){
    showLogin();
    if(e.code!=='SESSION_REQUIRED') say(message(e));
  }
}
$('login-form').onsubmit=async event=>{
  event.preventDefault();const button=event.submitter;button.disabled=true;say('');
  try{
    await request('/api/login',{app,id:$('account-id').value.trim().toUpperCase(),pin:$('pin').value});
    $('pin').value='';await load();
  }catch(e){say(message(e));}
  finally {button.disabled=false;}
};
$('refresh').onclick=()=>{say('');return load();};
$('logout').onclick=async()=>{
  try{await request('/api/logout',{});showLogin();say('Log keluar berjaya.');}
  catch(e){say(message(e));}
};
load();
