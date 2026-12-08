import { AsyncLocalStorage } from 'node:async_hooks';

// Serialize SQLite operations and keep explicit transactions on one connection.
export class LocalDatabase {
  constructor(database) { this.raw = database; this.remote = false; this.pending = Promise.resolve(); this.context = new AsyncLocalStorage(); }
  task(callback) {
    if (this.context.getStore()) return Promise.resolve().then(callback);
    const result = this.pending.then(() => this.context.run(true, callback));
    this.pending = result.catch(() => {});
    return result;
  }
  prepare(sql) {
    return Object.fromEntries(['get', 'all', 'run'].map(method => [method, (...values) => this.task(() => this.raw.prepare(sql)[method](...values))]));
  }
  exec(sql) { return this.task(() => this.raw.exec(sql)); }
  transaction(callback) {
    return this.task(async () => {
      this.raw.exec('BEGIN');
      try { const result = await callback(); this.raw.exec('COMMIT'); return result; }
      catch (error) { this.raw.exec('ROLLBACK'); throw error; }
    });
  }
  async close() { await this.pending; this.raw.close(); }
}

function postgresSQL(sql) {
  let index = 0;
  let result = sql.replace(/\?/g, () => `$${++index}`);
  if (/INSERT OR IGNORE INTO/i.test(result)) {
    result = result.replace(/INSERT OR IGNORE INTO/i, 'INSERT INTO');
    result = /\bRETURNING\b/i.test(result) ? result.replace(/\bRETURNING\b/i, 'ON CONFLICT DO NOTHING RETURNING') : result + ' ON CONFLICT DO NOTHING';
  }
  // Each cloud table has a composite key beginning with user_id.
  return result.replace(/ON CONFLICT\(([^)]+)\)/gi, 'ON CONFLICT(user_id,$1)');
}

export class PostgresDatabase {
  constructor(pool, userId) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) throw new Error('invalid_user');
    this.pool = pool; this.userId = userId; this.remote = true; this.context = new AsyncLocalStorage();
  }
  async transaction(callback) {
    if (this.context.getStore()) return callback();
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL ROLE authenticated');
      await client.query("SELECT set_config('request.jwt.claim.sub', $1, true)", [this.userId]);
      await client.query('SET LOCAL search_path = english_daily, public');
      const result = await this.context.run(client, callback);
      await client.query('COMMIT');
      return result;
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  }
  prepare(sql) {
    const query = (...values) => this.transaction(() => this.context.getStore().query(postgresSQL(sql), values));
    return {
      all: async (...values) => (await query(...values)).rows,
      get: async (...values) => (await query(...values)).rows[0],
      run: async (...values) => { const result = await query(...values); return { changes: result.rowCount }; }
    };
  }
  async exec() { throw new Error('Use the reviewed migration for cloud schema changes'); }
  async close() { /* The application owns the shared pool. */ }
}
