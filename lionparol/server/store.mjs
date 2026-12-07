import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual, createHash } from 'node:crypto';

export const roles = { crew: ['worker'], parol: ['manager', 'officer'] };
export const modules = {
  profile: { title: 'Profil peserta', crew: true },
  schedule: { title: 'Jadual kerja', crew: true },
  punch: { title: 'Punch Card', crew: true },
  leave: { title: 'Waktu kerja, OT, cuti dan hari rehat', crew: true },
  incident: { title: 'Laporan insiden', crew: true, workerWrite: true },
  salary: { title: 'Gaji dan slip', crew: true },
  advance: { title: 'Pendahuluan gaji', crew: true, workerWrite: true },
  loan: { title: 'Penyata dan baki pinjaman', crew: true },
  licence: { title: 'Tempoh lesen', crew: true, officer: true },
  memo: { title: 'Memo', crew: true, officer: true, managerWrite: true },
  welfare: { title: 'Komunikasi dan kebajikan', crew: true, workerWrite: true },
  residence: { title: 'Asrama', managerWrite: true },
  document: { title: 'Pusat dokumen', officer: true, managerWrite: true },
  intake: { title: 'Permohonan kemasukan OBB', officer: true, managerWrite: true },
  connect: { title: 'Lion Connect', officer: true, managerWrite: true },
  facility: { title: 'Keselamatan fasiliti', managerWrite: true },
  updates: { title: 'Notifikasi', crew: true, officer: true }
};
const text = (value, limit) => typeof value === 'string' && value.trim() && value.trim().length <= limit;
const hash = token => createHash('sha256').update(token).digest('hex');
const transitions = { 'Draf': 'Disemak', 'Disemak': 'Diluluskan', 'Diluluskan': 'Dihantar', 'Dihantar': 'Diterima' };

export function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

export function openStore(path) {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS users (uid TEXT PRIMARY KEY, role TEXT NOT NULL, salt TEXT NOT NULL, password TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES users, portal TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS records (
      id TEXT PRIMARY KEY, kind TEXT NOT NULL, worker TEXT REFERENCES users, officer TEXT REFERENCES users,
      title TEXT NOT NULL, detail TEXT NOT NULL, status TEXT NOT NULL,
      created TEXT NOT NULL, actor TEXT NOT NULL REFERENCES users
    );
    CREATE TABLE IF NOT EXISTS replies (
      id TEXT PRIMARY KEY, record TEXT NOT NULL REFERENCES records, actor TEXT NOT NULL REFERENCES users,
      detail TEXT NOT NULL, created TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS punches (
      id TEXT PRIMARY KEY, worker TEXT NOT NULL REFERENCES users, started TEXT NOT NULL, ended TEXT
    );
    CREATE UNIQUE INDEX IF NOT EXISTS open_punch ON punches(worker) WHERE ended IS NULL;
    CREATE TABLE IF NOT EXISTS receipts (
      record TEXT NOT NULL REFERENCES records, uid TEXT NOT NULL REFERENCES users, created TEXT NOT NULL,
      PRIMARY KEY(record, uid)
    );
    CREATE TABLE IF NOT EXISTS attachments (
      record TEXT PRIMARY KEY REFERENCES records, content BLOB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS schedule_days (
      record TEXT PRIMARY KEY REFERENCES records, work_date TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS audit (
      id INTEGER PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, created TEXT NOT NULL
    );
  `);
  const sql = query => db.prepare(query);
  const now = () => new Date().toISOString();
  const audit = (actor, action, target) =>
    sql('INSERT INTO audit(actor, action, target, created) VALUES (?, ?, ?, ?)').run(actor, action, target, now());

  function transaction(operation) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = operation();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  function provision(uid, role, password) {
    if (!/^[a-zA-Z0-9_.@-]{3,80}$/.test(uid) || !Object.values(roles).flat().includes(role)
        || typeof password !== 'string' || password.length < 14 || password.length > 256) {
      fail(400, 'ID, peranan atau kata laluan tidak sah.');
    }
    const salt = randomBytes(24).toString('hex');
    transaction(() => {
      sql(`INSERT INTO users VALUES (?, ?, ?, ?)
        ON CONFLICT(uid) DO UPDATE SET salt=excluded.salt, password=excluded.password WHERE role=excluded.role`)
        .run(uid, role, salt, scryptSync(password, salt, 64).toString('hex'));
      if (sql('SELECT role FROM users WHERE uid=?').get(uid).role !== role) fail(409, 'Peranan ID sudah ditetapkan.');
      sql('DELETE FROM sessions WHERE uid=?').run(uid);
      audit(uid, 'provision', uid);
    });
  }

  function login(portal, uid, password) {
    if (!text(uid, 80) || !text(password, 256)) fail(401, 'Log masuk gagal.');
    const user = sql('SELECT * FROM users WHERE uid=?').get(uid);
    const supplied = scryptSync(password, user?.salt ?? 'invalid-account', 64);
    if (!user || !timingSafeEqual(supplied, Buffer.from(user.password, 'hex')) || !roles[portal].includes(user.role)) {
      fail(401, 'Log masuk gagal.');
    }
    const token = randomBytes(32).toString('hex');
    transaction(() => {
      sql('DELETE FROM sessions WHERE expires<=?').run(Date.now());
      sql('INSERT INTO sessions VALUES (?, ?, ?, ?)').run(hash(token), uid, portal, Date.now() + 8 * 3600000);
      audit(uid, 'login', portal);
    });
    return token;
  }

  function authenticate(portal, token) {
    const actor = token && sql(`SELECT u.uid, u.role FROM sessions s JOIN users u ON u.uid=s.uid
      WHERE token=? AND portal=? AND expires>?`).get(hash(token), portal, Date.now());
    if (!actor || !roles[portal].includes(actor.role)) fail(401, 'Sila log masuk.');
    return actor;
  }

  function allowed(actor, record) {
    const module = modules[record.kind];
    return actor.role === 'manager'
      || (actor.role === 'worker' && module.crew && record.worker === actor.uid)
      || (actor.role === 'officer' && module.officer && record.officer === actor.uid
        && (record.kind !== 'document' || ['Dihantar', 'Diterima'].includes(record.status)));
  }

  function list(actor, kind, period = {}) {
    if (!Object.hasOwn(modules, kind)) fail(404, 'Modul tidak ditemui.');
    const module = modules[kind];
    if ((actor.role === 'worker' && !module.crew) || (actor.role === 'officer' && !module.officer)) fail(403, 'Akses ditolak.');
    return transaction(() => {
      audit(actor.uid, 'read', kind);
      if (kind === 'updates') {
        const scope = actor.role === 'manager' ? '1=1' : actor.role === 'worker' ? 'worker=?' : 'officer=?';
        const parameters = actor.role === 'manager' ? [] : [actor.uid];
        return sql(`SELECT r.* FROM records r WHERE ${scope} AND (
          (kind='connect' AND status='Baharu') OR
          (kind='document' AND status='Dihantar') OR
          (kind='memo' AND NOT EXISTS (SELECT 1 FROM receipts WHERE record=r.id AND uid=?))
        ) ORDER BY created DESC`).all(...parameters, actor.uid).filter(record => allowed(actor, record))
          .slice(0, 200).map(({ id, kind, title, created }) => ({ id, kind, title, created }));
      }
      if (kind === 'punch') {
        return actor.role === 'manager'
          ? sql('SELECT * FROM punches ORDER BY started DESC LIMIT 200').all()
          : sql('SELECT * FROM punches WHERE worker=? ORDER BY started DESC LIMIT 200').all(actor.uid);
      }
      const scope = actor.role === 'manager' ? '1=1' : actor.role === 'worker' ? 'worker=?' : 'officer=?';
      const parameters = actor.role === 'manager' ? [kind] : [kind, actor.uid];
      const published = actor.role === 'officer' && kind === 'document' ? "AND status IN ('Dihantar', 'Diterima')" : '';
      const hasPeriod = kind === 'schedule' && period.from && period.to;
      if (hasPeriod) {
        if (![period.from, period.to].every(date => /^\d{4}-\d{2}-\d{2}$/.test(date)) || period.from > period.to) {
          fail(400, 'Julat tarikh tidak sah.');
        }
        parameters.push(period.from, period.to);
      }
      const dates = hasPeriod ? 'AND id IN (SELECT record FROM schedule_days WHERE work_date BETWEEN ? AND ?)' : '';
      return sql(`SELECT * FROM records WHERE kind=? AND ${scope}
        ${published} ${dates} ORDER BY created DESC LIMIT 200`).all(...parameters).filter(record => allowed(actor, record)).map(record => ({
        ...record,
        attachment: Boolean(sql('SELECT 1 FROM attachments WHERE record=?').get(record.id)),
        workDate: sql('SELECT work_date FROM schedule_days WHERE record=?').get(record.id)?.work_date,
        replies: sql('SELECT * FROM replies WHERE record=? ORDER BY created, rowid').all(record.id),
        received: Boolean(sql('SELECT 1 FROM receipts WHERE record=? AND uid=?').get(record.id, actor.uid))
      }));
    });
  }

  function create(actor, body, imported = false) {
    const { kind, title, detail } = body;
    const module = Object.hasOwn(modules, kind) && modules[kind];
    if (!module || kind === 'punch') fail(404, 'Modul tidak ditemui.');
    if (!imported && !(actor.role === 'manager' && module.managerWrite) && !(actor.role === 'worker' && module.workerWrite)) {
      fail(403, 'Akses ditolak.');
    }
    if (!text(title, 180) || !text(detail, 6000)) fail(400, 'Semak tajuk dan butiran.');
    const worker = actor.role === 'worker' ? actor.uid : body.worker || null;
    const officer = actor.role === 'manager' && module.officer ? body.officer || null : null;
    if (worker && (typeof worker !== 'string' || !sql("SELECT 1 FROM users WHERE uid=? AND role='worker'").get(worker))) fail(400, 'ID pekerja tidak ditemui.');
    if (officer && (typeof officer !== 'string' || !sql("SELECT 1 FROM users WHERE uid=? AND role='officer'").get(officer))) fail(400, 'ID pegawai tidak ditemui.');
    if (!text(body.id, 100) || !/^[\w.-]+$/.test(body.id)) fail(400, 'Rujukan tidak sah.');
    const date = kind === 'schedule' ? body.workDate : null;
    if (kind === 'schedule' && (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)
        || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) {
      fail(400, 'Tarikh jadual tidak sah.');
    }
    return transaction(() => {
      const existing = sql('SELECT * FROM records WHERE id=?').get(body.id);
      if (existing) {
        if (existing.actor === actor.uid && existing.kind === kind && existing.worker === worker
            && existing.officer === officer && existing.title === title.trim() && existing.detail === detail.trim()
            && (!date || sql('SELECT work_date FROM schedule_days WHERE record=?').get(existing.id)?.work_date === date)) return existing.id;
        fail(409, 'Nombor rujukan sudah digunakan.');
      }
      sql('INSERT INTO records VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
        body.id, kind, worker, officer, title.trim(), detail.trim(), (kind === 'document' || kind === 'intake') ? 'Draf' : 'Baharu', now(), actor.uid);
      if (date) sql('INSERT INTO schedule_days VALUES (?, ?)').run(body.id, date);
      audit(actor.uid, imported ? 'import' : 'create', body.id);
      return body.id;
    });
  }

  function act(actor, body) {
    return transaction(() => {
      const record = sql('SELECT * FROM records WHERE id=?').get(body.id);
      if (!record || !allowed(actor, record)) fail(404, 'Rekod tidak ditemui.');
      if (body.action === 'reply' && ['incident', 'welfare', 'intake', 'connect'].includes(record.kind)) {
        if (!text(body.detail, 6000)) fail(400, 'Masukkan maklum balas.');
        if (!text(body.requestId, 100) || !/^[\w.-]+$/.test(body.requestId)) fail(400, 'Rujukan maklum balas tidak sah.');
        const prior = sql('SELECT * FROM replies WHERE id=?').get(body.requestId);
        if (prior) {
          if (prior.record === record.id && prior.actor === actor.uid && prior.detail === body.detail.trim()) return;
          fail(409, 'Rujukan maklum balas sudah digunakan.');
        }
        sql('INSERT INTO replies VALUES (?, ?, ?, ?, ?)').run(body.requestId, record.id, actor.uid, body.detail.trim(), now());
      } else if (body.action === 'receive' && record.kind === 'memo' && actor.role !== 'manager') {
        const result = sql('INSERT OR IGNORE INTO receipts VALUES (?, ?, ?)').run(record.id, actor.uid, now());
        if (!result.changes) return;
      } else if (body.action === 'progress' && ['document', 'intake'].includes(record.kind)) {
        const next = transitions[record.status];
        if (record.status !== body.from || !next) fail(409, 'Status sudah berubah. Muat semula rekod.');
        if (next === 'Diterima' ? actor.role !== 'officer' : actor.role !== 'manager') fail(403, 'Akses ditolak.');
        if (next === 'Dihantar' && !record.officer) fail(409, 'Pegawai penerima diperlukan.');
        sql('UPDATE records SET status=? WHERE id=?').run(next, record.id);
      } else if (body.action === 'close' && record.kind === 'connect' && actor.role === 'manager' && record.status === 'Baharu') {
        sql('UPDATE records SET status=? WHERE id=?').run('Selesai', record.id);
      } else {
        fail(403, 'Tindakan tidak dibenarkan.');
      }
      audit(actor.uid, body.action, record.id);
    });
  }

  function punch(actor, body) {
    if (actor.role !== 'worker') fail(403, 'Akses ditolak.');
    return transaction(() => {
      const open = sql('SELECT id FROM punches WHERE worker=? AND ended IS NULL').get(actor.uid);
      if (body.action === 'in') {
        if (open) fail(409, 'Punch In sudah direkodkan.');
        if (!text(body.id, 100) || !/^[\w.-]+$/.test(body.id)) fail(400, 'Rujukan tidak sah.');
        const previous = sql('SELECT worker FROM punches WHERE id=?').get(body.id);
        if (previous?.worker === actor.uid) fail(409, 'Rujukan Punch In sudah direkodkan.');
        if (previous) fail(409, 'Rujukan sudah digunakan.');
        sql('INSERT INTO punches VALUES (?, ?, ?, NULL)').run(body.id, actor.uid, now());
        audit(actor.uid, 'punch-in', body.id);
      } else if (body.action === 'out') {
        if (!open || body.id !== open.id) fail(409, 'Tiada Punch In sepadan.');
        sql('UPDATE punches SET ended=? WHERE id=?').run(now(), open.id);
        audit(actor.uid, 'punch-out', open.id);
      } else fail(400, 'Tindakan Punch Card tidak sah.');
    });
  }

  function attachment(actor, id) {
    return transaction(() => {
      const record = sql('SELECT * FROM records WHERE id=?').get(id);
      const file = record && allowed(actor, record) && sql('SELECT content FROM attachments WHERE record=?').get(id);
      if (!file) fail(404, 'Lampiran tidak ditemui.');
      audit(actor.uid, 'download', id);
      return file.content;
    });
  }

  function attach(actor, id, content) {
    if (actor.role !== 'manager') fail(403, 'Akses ditolak.');
    if (content.length > 20 * 1024 * 1024 || content.subarray(0, 5).toString() !== '%PDF-') fail(400, 'Fail mesti PDF sehingga 20 MB.');
    transaction(() => {
      const record = sql('SELECT * FROM records WHERE id=?').get(id);
      if (!record || !['document', 'salary', 'connect'].includes(record.kind)
          || (record.kind === 'document' && record.status !== 'Draf')) fail(409, 'Rekod tidak menerima lampiran.');
      if (sql('SELECT 1 FROM attachments WHERE record=?').get(id)) fail(409, 'Lampiran sudah ada.');
      sql('INSERT INTO attachments VALUES (?, ?)').run(id, content);
      audit(actor.uid, 'attach', id);
    });
  }

  return {
    attach, attachment,
    confirmManager: uid => { if (!sql("SELECT 1 FROM users WHERE uid=? AND role='manager'").get(uid)) fail(403, "ID pengurusan tidak sah."); },
    close: () => db.close(), provision, login, authenticate, list, create, act, punch,
    logout: token => sql('DELETE FROM sessions WHERE token=?').run(hash(token)),
    auditLog: actor => {
      if (actor.role !== 'manager') fail(403, 'Akses ditolak.');
      audit(actor.uid, 'read', 'audit');
      return sql('SELECT * FROM audit ORDER BY id DESC LIMIT 200').all();
    }
  };
}
