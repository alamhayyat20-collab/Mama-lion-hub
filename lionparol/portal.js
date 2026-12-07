const login = document.querySelector('#login');
const logout = document.querySelector('#logout');
const status = document.querySelector('#status');
const nav = document.querySelector('#modules');
const content = document.querySelector('#content');
const identity = document.querySelector('#identity');
const defaultIdentity = identity.textContent;
const roles = { worker: 'Portal pekerja', manager: 'Portal pengurusan Mama Lion', officer: 'Portal pegawai Parol' };
const malaysiaTime = new Intl.DateTimeFormat('ms-MY', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kuala_Lumpur' });
let view = 0;
let actor;
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kuala_Lumpur' }).format();

function element(tag, text, parent) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
function signedOut() {
  view++;
  actor = null;
  identity.textContent = defaultIdentity;
  login.hidden = false;
  logout.hidden = nav.hidden = content.hidden = true;
  content.replaceChildren();
  nav.replaceChildren();
}
async function api(endpoint, body) {
  const request = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
  const response = await fetch('./api/' + endpoint, request);
  const data = await response.json();
  if (response.status === 401) signedOut();
  if (!response.ok) throw new Error(typeof data === 'string' ? data : 'Permintaan gagal.');
  return data;
}
async function run(button, operation) {
  button.disabled = true;
  status.textContent = '';
  try { await operation(); }
  catch (error) { status.textContent = error.message; }
  finally { button.disabled = false; }
}

function field(form, name, labelText, { multiline = false, required = true } = {}) {
  const label = element('label', labelText, form);
  const input = element(multiline ? 'textarea' : 'input', '', label);
  input.name = name;
  input.required = required;
  input.maxLength = multiline ? 6000 : 180;
}

function formAction(parent, label, handler, success = true) {
  const form = element('form', '', parent);
  const submit = document.createElement('button');
  submit.textContent = label;
  const attach = () => {
    form.append(submit);
    form.addEventListener('submit', event => {
      event.preventDefault();
      run(submit, async () => {
        await handler(Object.fromEntries(new FormData(form)));
        if (success) status.textContent = 'Tindakan direkodkan.';
      });
    });
  };
  return { form, attach };
}

function button(parent, label, operation) {
  const result = element('button', label, parent);
  result.type = 'button';
  result.addEventListener('click', () => run(result, operation));
  return result;
}

function scheduleRange(day, period) {
  const start = new Date(day + 'T00:00:00Z');
  const end = new Date(start);
  if (period === 'week') {
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
    end.setTime(start.getTime() + 6 * 86400000);
  } else if (period === 'month') {
    start.setUTCDate(1);
    end.setUTCMonth(start.getUTCMonth() + 1, 0);
  }
  return [start, end].map(date => date.toISOString().slice(0, 10));
}

async function render(kind, module, day = today, period = 'week') {
  const current = ++view;
  const query = new URLSearchParams({ kind });
  if (kind === 'schedule') {
    const [from, to] = scheduleRange(day, period);
    query.set('from', from);
    query.set('to', to);
  }
  const records = await api(kind === 'audit' ? 'audit' : 'records?' + query);
  if (kind === 'schedule') records.sort((first, second) => first.workDate.localeCompare(second.workDate));
  if (current !== view || !actor) return;
  content.replaceChildren();
  element('h2', module.title, content);
  const refresh = () => current === view && render(kind, module, day, period);
  if (kind === 'schedule') {
    const { form, attach } = formAction(content, 'Papar jadual', values => render(kind, module, values.day, values.period), false);
    const label = element('label', 'Tarikh rujukan', form);
    const date = element('input', '', label);
    date.type = 'date';
    date.name = 'day';
    date.required = true;
    date.value = day;
    const periodLabel = element('label', 'Tempoh', form);
    const selector = element('select', '', periodLabel);
    selector.name = 'period';
    for (const [value, title] of Object.entries({ day: 'Harian', week: 'Mingguan', month: 'Bulanan' })) {
      const option = element('option', title, selector);
      option.value = value;
    }
    selector.value = period;
    attach();
  }
  const isManager = actor.role === 'manager';
  const isWorker = actor.role === 'worker';
  if (kind === 'updates') {
    if (!records.length) element('p', 'Tiada tindakan tertunggak.', content);
    for (const row of records) element('p', [row.title, row.id, malaysiaTime.format(new Date(row.created))].join(' · '), content);
    return;
  }
  if (kind === 'audit') {
    for (const row of records) element('p', [malaysiaTime.format(new Date(row.created)), row.actor, row.action, row.target].join(' · '), content);
    return;
  }
  if (kind === 'punch') {
    if (isWorker) {
      const active = records.find(row => !row.ended);
      button(content, active ? 'Punch Out' : 'Punch In', async () => {
        await api('punch', { action: active ? 'out' : 'in', id: active?.id || crypto.randomUUID() });
        await refresh();
      });
    }
    for (const row of records) {
      const from = malaysiaTime.format(new Date(row.started));
      const to = row.ended ? malaysiaTime.format(new Date(row.ended)) : 'Sedang bertugas';
      element('p', [row.worker, from, to].join(' · '), content);
    }
    if (!records.length) element('p', 'Tiada rekod Punch Card.', content);
    return;
  }
  if ((isWorker && module.workerWrite) || (isManager && module.managerWrite)) {
    const id = crypto.randomUUID();
    const { form, attach } = formAction(content, 'Simpan rekod', async values => {
      await api('create', { ...values, kind, id });
      await refresh();
    });
    field(form, 'title', 'Tajuk');
    field(form, 'detail', 'Butiran', { multiline: true });
    if (isManager) field(form, 'worker', 'ID pekerja', { required: false });
    if (isManager && module.officer) field(form, 'officer', 'ID pegawai penerima', { required: kind === 'document' || kind === 'connect' });
    attach();
  }
  if (!records.length) element('p', 'Tiada rekod untuk paparan ini.', content);
  for (const row of records) {
    const card = element('article', '', content);
    element('h3', row.title, card);
    element('small', [row.id, malaysiaTime.format(new Date(row.created)), row.status, row.workDate, row.worker, row.officer].filter(Boolean).join(' · '), card);
    element('p', row.detail, card);
    if (row.attachment) {
      const link = element('a', 'Muat turun PDF', card);
      link.href = './api/attachment?id=' + encodeURIComponent(row.id);
    }
    for (const reply of row.replies) {
      element('small', reply.actor + ' · ' + malaysiaTime.format(new Date(reply.created)), card);
      element('p', reply.detail, card);
    }
    const submit = async (action, values = {}) => {
      await api('act', { action, id: row.id, ...values });
      await refresh();
    };
    if (['incident', 'welfare', 'intake', 'connect'].includes(kind)) {
      const requestId = crypto.randomUUID();
      const { form, attach } = formAction(card, 'Hantar maklum balas', values => submit('reply', { ...values, requestId }));
      field(form, 'detail', 'Maklum balas', { multiline: true });
      attach();
    }
    if (kind === 'memo' && !isManager) {
      if (row.received) element('small', 'Penerimaan direkodkan', card);
      else button(card, 'Sahkan penerimaan', () => submit('receive'));
    }
    if (['document', 'intake'].includes(kind)) {
      const next = { Draf: 'Tandakan disemak', Disemak: 'Luluskan', Diluluskan: 'Hantar kepada pegawai', Dihantar: 'Sahkan penerimaan' }[row.status];
      if (next && (row.status === 'Dihantar' ? actor.role === 'officer' : isManager)) {
        button(card, next, () => submit('progress', { from: row.status }));
      }
    }
    if (kind === 'connect' && isManager && row.status === 'Baharu') button(card, 'Tandakan selesai', () => submit('close'));
  }
}

async function start() {
  const details = await api('me');
  actor = details.actor;
  identity.textContent = roles[actor.role] + ' · ' + actor.uid;
  login.hidden = true;
  logout.hidden = nav.hidden = content.hidden = false;
  nav.replaceChildren();
  const links = Object.entries(details.modules).filter(([, module]) =>
    actor.role === 'manager' || (actor.role === 'worker' ? module.crew : module.officer));
  if (actor.role === 'manager') links.push(['audit', { title: 'Log audit' }]);
  for (const [kind, module] of links) {
    const tab = button(nav, module.title, async () => {
      for (const child of nav.children) child.setAttribute('aria-pressed', String(child === tab));
      await render(kind, module);
    });
    tab.setAttribute('aria-pressed', 'false');
  }
  nav.firstElementChild?.click();
}
login.addEventListener('submit', event => {
  event.preventDefault();
  run(login.querySelector('button'), async () => {
    await api('login', Object.fromEntries(new FormData(login)));
    login.reset();
    await start();
  });
});
logout.addEventListener('click', () => run(logout, async () => {
  await api('logout', {});
  signedOut();
}));
start().catch(() => signedOut());
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
