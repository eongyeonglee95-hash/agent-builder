// Shared, deterministic dispatcher. It has no shell, network, deployment or user-approval capability.
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomUUID } from 'node:crypto';

const ensure = (ok, reason) => { if (!ok) throw new Error(reason); };
const workers = new Set(['data', 'ui']);
const exclusive = new Set(['building', 'queued', 'reviewing', 'verified', 'blocked', 'retry']);
const sha = value => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);
const canonical = path => path.normalize('NFC').toLowerCase();
const validPath = path => typeof path === 'string' && !/[\\:*?\0]/.test(path)
  && canonical(path).split('/').every(part => part && !['.', '..', '.git'].includes(part));
const under = (file, root) => file === root || file.startsWith(root + '/');
const reserved = ['TASKS.md', 'AGENTS.md', 'CLAUDE.md', 'harness.plan.json', 'reviews', 'docs/BACKLOG.md'];
export const overlaps = (a, b) => a.map(canonical).some(x => b.map(canonical).some(y => under(x, y) || under(y, x)));

export function validate(plan) {
  ensure(/^[a-z][a-z0-9-]*$/.test(plan.project) && plan.jobs?.length, 'project and jobs required');
  for (const key of ['limit','maxFailures','leaseSeconds'])
    ensure(Number.isSafeInteger(plan[key]) && plan[key] > 0, 'invalid '+key);
  const seen = new Set();
  for (const job of plan.jobs) {
    const idPattern=plan.project==='retire-together'?/^[A-Z][A-Z0-9]*(-[A-Z0-9]+)+$/:/^[A-Z][A-Z0-9]*-\d+(\.[a-z-]+)?$/;
    ensure(idPattern.test(job.id) && !seen.has(job.id), 'invalid or duplicate job');
    ensure(job.title && job.check && (workers.has(job.role) || job.role === 'human'), 'invalid task contract');
    ensure((job.after || []).every(id => seen.has(id)), 'list dependencies first');
    ensure(Array.isArray(job.writes) && job.writes.every(validPath)
      && !overlaps(job.writes, reserved) && (job.role === 'human' ? !job.writes.length : job.writes.length > 0), 'invalid scope');
    seen.add(job.id);
  }
}

export function openQueue(file, plan, base, clock = Date.now) {
  validate(plan);
  ensure(sha(base), 'full base SHA required');
  const spec = structuredClone(plan);
  const hash = createHash('sha256').update(JSON.stringify([spec, base])).digest('hex');
  const db = new DatabaseSync(file);
  db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS run(id INTEGER PRIMARY KEY CHECK(id=1), fingerprint TEXT, body TEXT)');
  const get = db.prepare('SELECT * FROM run WHERE id=1');
  const update = db.prepare('UPDATE run SET body=? WHERE id=1');
  const jobs = spec.jobs.map(job => ({...job, state:'waiting', tries:0, failures:0, notes:[]}));
  db.prepare('INSERT OR IGNORE INTO run VALUES(1,?,?)').run(hash,JSON.stringify({head:base, used:0, paused:false, jobs, roles:[], log:[]}));
  if (get.get().fingerprint !== hash) { db.close(); throw new Error('plan or base changed'); }
  function tx(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const s = JSON.parse(get.get().body);
      const now = clock();
      const event = (j, what) => s.log.push({time:now, job:j?.id, action:what, state:j?.state, attempt:j?.tries});
      const clear = j => {delete j.lease; delete j.expires; delete j.owner;};
      // No automatic takeover of a crashed writer's files.
      for (const j of s.jobs) if (j.lease && j.expires <= now) {
        clear(j); j.state = 'blocked'; event(j,'timeout');
      }
      const ready = job => (job.after || []).every(id => s.jobs.some(x => x.id === id && x.state === 'integrated'));
      const refresh = () => {
        for (const j of s.jobs) if (j.state === 'waiting' && ready(j))
          j.state = j.role === 'human' ? 'human' : 'ready';
      };
      refresh();
      const result = fn(s, {now, event, clear});
      refresh();
      update.run(JSON.stringify(s));
      db.exec('COMMIT');
      return result;
    } catch (err) {
      db.exec('ROLLBACK'); throw err;
    }
  }
  function current(s, token) {
    const j = s.jobs.find(j => j.lease && j.lease === token);
    ensure(j, 'stale lease');
    return j;
  }
  function retry(job, note, event) {
    job.failures++;
    job.notes.push({attempt:job.tries, reason:note, revision:job.revision});
    job.state = job.failures >= spec.maxFailures ? 'blocked' : 'retry';
    event(job,'failed');
  }
  return {
    close: () => db.close(),
    snapshot: () => tx(s => s),
    pause: enabled => tx((s,{event}) => {
      ensure(typeof enabled === 'boolean','boolean required');
      s.paused = enabled; event(null,enabled?'pause':'resume');
    }),
    claim: (role, owner) => tx((s,{now,event}) => {
      ensure((workers.has(role) || role === 'qa') && typeof owner === 'string' && owner.trim(), 'invalid worker');
      const identity = s.roles.find(r => r.owner === owner);
      if (s.paused || s.used >= spec.limit || s.jobs.some(j => j.owner === owner)
          || (identity && identity.role !== role)) return null;
      let job;
      if (role === 'qa') {
        if (s.jobs.some(j => j.state === 'reviewing')) return null;
        job = s.jobs.find(j => j.state === 'queued' && j.developer !== owner);
      } else {
        if (s.jobs.some(j => j.role === role && j.state === 'building')) return null;
        job = s.jobs.find(j => j.role === role && ['ready','retry'].includes(j.state)
          && !s.jobs.some(o => o !== j && exclusive.has(o.state) && overlaps(o.writes,j.writes)));
      }
      if (!job) return null;
      if (!identity) s.roles.push({owner, role});
      if (role === 'qa') job.state = 'reviewing';
      else {
        job.state = 'building'; job.developer = owner; job.base = s.head; job.tries++;
        delete job.revision; delete job.report;
      }
      job.owner = owner; job.lease = randomUUID(); job.expires = now + spec.leaseSeconds * 1000;
      s.used++; event(job,'claim');
      return structuredClone(job);
    }),
    heartbeat: token => tx((s,{now}) => { current(s,token).expires = now + spec.leaseSeconds*1000; }),
    submit: (token, {revision, files, test, passed}) => tx((s,{event,clear}) => {
      const j = current(s,token);
      ensure(j.state === 'building' && sha(revision) && revision !== j.base && test?.trim()
        && typeof passed === 'boolean', 'invalid submission');
      clear(j); j.revision = revision; j.test = test;
      if (!Array.isArray(files) || !files.length || !files.every(f => validPath(f) && j.writes.some(w => under(f,w)))) {
        j.state = 'blocked'; event(j, 'outside_scope'); return;
      }
      if (!passed) return retry(j,test,event);
      j.state = 'queued'; event(j,'tested');
    }),
    review: (token, {revision, passed, evidence}) => tx((s,{event,clear}) => {
      const j = current(s,token);
      ensure(j.state === 'reviewing' && j.revision === revision && typeof passed === 'boolean'
        && evidence?.trim(), 'review must match revision and include evidence');
      j.report = {revision, reviewer:j.owner, evidence, passed};
      clear(j);
      if (!passed) return retry(j,evidence,event);
      j.state = 'verified'; event(j,'passed');
    }),
    // Coordinator records a separately verified integration. Never performs a merge.
    integrate: (id, {revision, parent, result, check}) => tx((s,{event}) => {
      const j = s.jobs.find(x => x.id === id);
      ensure(!s.paused && j?.state === 'verified' && revision === j.revision
        && parent === s.head && sha(result) && result !== parent && check?.trim(), 'fresh integration proof required');
      j.integration = {parent, result, check}; s.head = result;
      j.state = 'integrated'; event(j,'integrated');
    })
  };
}
