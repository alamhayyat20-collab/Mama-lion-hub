// Server-only policy. A trusted session resolver and current authority reader are mandatory.
export class AccessError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}
export const deny = (status, code) => { throw new AccessError(status, code); };
export const APPS = Object.freeze(['crew', 'akaun', 'pekerja', 'parol']);
export const GROUPS = Object.freeze({
  'SALE/MO': ['order.create'], 'Free Wash': ['freewash.redeem'],
  Promosi: ['promotion.edit'], 'Bank-in': ['bankin.submit'], Hebahan: ['campaign.send'],
  'HR/Manager': ['attendance.review', 'leave.review', 'roster.edit', 'advance.review', 'hours.edit', 'message.send', 'memo.edit']
});
const actions = new Set([
  ...Object.values(GROUPS).flat(), 'self.read', 'salary.read', 'queue.read', 'parol.enter',
  'participant.read', 'checkers.assign', 'checkers.capture', 'checkers.review', 'checkers.schedule.edit',
  'access.grant', 'finance.read', 'payroll.approve', 'audit.read'
]);
const ownersOnly = new Set(['access.grant', 'finance.read', 'payroll.approve']);
export const visibleGroups = principal => Object.keys(GROUPS).filter(group => GROUPS[group].some(p => principal.permissions.includes(p)));

// These are suggested subcapabilities, never an authorization by themselves.
// Call only with a server-read worker document; persist approved grants in Apps Akaun.
export function legacyCapabilities(worker) {
  const out = [];
  if(worker?.aktif === false) return out;
  if(worker?.mo === true) out.push('order.create');
  const keys = {freewash:'freewash.redeem',promosi:'promotion.edit',bankin:'bankin.submit',hebahan:'campaign.send',
    hadir:'attendance.review',lulus:'leave.review',roster:'roster.edit',advance:'advance.review',pindaJam:'hours.edit',chat:'message.send',info:'memo.edit'};
  for(const [key, capability] of Object.entries(keys)) if(worker?.kuasa?.[key] === true) out.push(capability);
  return out;
}

export function createAccess({resolveSession, readAuthority, now = Date.now}) {
  if(typeof resolveSession !== 'function' || typeof readAuthority !== 'function') throw new TypeError('Trusted identity adapters required');
  return async function authorize(token, app, action, record) {
    if(typeof token !== 'string' || !token || token.length > 4096) deny(401, 'SESSION_REQUIRED');
    if(!APPS.includes(app) || !actions.has(action)) deny(403, 'ACTION_NOT_ALLOWED');
    const session = await resolveSession(token);
    if(!session?.uid || !Number.isFinite(session.expiresAt) || session.expiresAt <= now()) deny(401, 'SESSION_EXPIRED');
    // Re-read each request: disabling an ID or revoking a grant invalidates the next operation.
    const authority = await readAuthority(session.uid);
    if(!authority || authority.uid !== session.uid || authority.active !== true ||
      !Number.isSafeInteger(authority.version) || authority.version !== session.version) deny(401, 'ACCESS_REVOKED');
    if(!['owner','worker','officer'].includes(authority.role) ||
      (authority.role === 'worker' && (typeof authority.staffId !== 'string' || !authority.staffId))) deny(403, 'INVALID_AUTHORITY');
    if(!APPS.includes(app) || !authority.apps?.includes(app)) deny(403, 'APP_NOT_ASSIGNED');
    const principal = {
      uid: authority.uid, staffId: authority.staffId, role: authority.role,
      version: authority.version, permissions: [...(authority.permissions || [])],
      workerIds: [...(authority.workerIds || [])], programmes: [...(authority.programmes || [])]
    };
    if(!principal.permissions.includes(action)) deny(403, 'PERMISSION_REQUIRED');
    if(app === 'parol' && principal.role !== 'officer' && !principal.permissions.includes('parol.enter')) deny(403, 'PAROL_ENTRY_REQUIRED');
    if(ownersOnly.has(action) && (principal.role !== 'owner' || app !== 'akaun')) deny(403, 'OWNER_AKAUN_REQUIRED');
    if(['checkers.assign', 'checkers.schedule.edit'].includes(action) && (principal.role !== 'officer' || app !== 'parol')) deny(403, 'OFFICER_REQUIRED');
    if(action === 'salary.read' || action === 'participant.read') {
      if(!record?.staffId) deny(403, 'RECORD_SCOPE_REQUIRED');
      if(principal.role === 'worker') {
        if(record.staffId !== principal.staffId) deny(403, 'OTHER_WORKER_DENIED');
      } else if(!(principal.role === 'owner' && app === 'akaun')) {
        if(!principal.workerIds.includes(record.staffId)) deny(403, 'PARTICIPANT_NOT_ASSIGNED');
      }
      // Every Parol record must be a verified, assigned participant, never an ordinary employee.
      if(app === 'parol' && (!['PBSL', 'CSI'].includes(record.programme) ||
        !principal.programmes.includes(record.programme) || !principal.workerIds.includes(record.staffId))) deny(403, 'PROGRAMME_DENIED');
    }
    return Object.freeze({...principal, permissions:Object.freeze(principal.permissions),
      workerIds:Object.freeze(principal.workerIds), programmes:Object.freeze(principal.programmes)});
  };
}
