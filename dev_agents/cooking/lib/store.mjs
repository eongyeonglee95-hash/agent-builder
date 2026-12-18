// One household's shared data: a few named sections, each with a version for conflict checks.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';

export const SECTIONS = ['pantry', 'family', 'recipes', 'entries', 'saved', 'selections', 'shopping'];

export class Store {
  constructor(directory) {
    if (directory !== ':memory:') mkdirSync(directory, { recursive: true });
    this.db = new DatabaseSync(directory === ':memory:' ? directory : resolve(directory, 'hankki.sqlite'));
    this.db.exec(`PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS sections (name TEXT PRIMARY KEY, version INTEGER NOT NULL, data TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT NOT NULL);`);
  }
  secret() {
    const row = this.db.prepare('SELECT value FROM settings WHERE name = ?').get('session_secret');
    if (row) return row.value;
    const value = randomBytes(32).toString('hex');
    this.db.prepare('INSERT INTO settings (name, value) VALUES (?, ?)').run('session_secret', value);
    return value;
  }
  versions() {
    const result = Object.fromEntries(SECTIONS.map(name => [name, 0]));
    for (const row of this.db.prepare('SELECT name, version FROM sections').all()) if (row.name in result) result[row.name] = row.version;
    return result;
  }
  read(names) {
    const result = {};
    const selected = [...new Set(names.filter(name => SECTIONS.includes(name)))];
    if (!selected.length) return result;
    for (const name of selected) result[name] = {version:0, data:null};
    const placeholders = selected.map(() => '?').join(',');
    for (const row of this.db.prepare(`SELECT name, version, data FROM sections WHERE name IN (${placeholders})`).all(...selected)) {
      result[row.name] = {version:row.version, data:JSON.parse(row.data)};
    }
    return result;
  }
  // Saves only when the caller has seen the current version; otherwise returns what is stored now.
  write(name, base, data) {
    if (!SECTIONS.includes(name)) throw new Error('invalid_section');
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const row = this.db.prepare('SELECT version, data FROM sections WHERE name = ?').get(name);
      const current = row ? row.version : 0;
      if (current !== base) {
        this.db.exec('ROLLBACK');
        return { conflict: true, version: current, data: row ? JSON.parse(row.data) : null };
      }
      this.db.prepare('INSERT INTO sections (name, version, data, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(name) DO UPDATE SET version = excluded.version, data = excluded.data, updated_at = excluded.updated_at')
        .run(name, current + 1, JSON.stringify(data), new Date().toISOString());
      this.db.exec('COMMIT');
      return { conflict: false, version: current + 1 };
    } catch (error) {
      try { this.db.exec('ROLLBACK'); } catch { /* already closed */ }
      throw error;
    }
  }
  close() { this.db.close(); }
}
