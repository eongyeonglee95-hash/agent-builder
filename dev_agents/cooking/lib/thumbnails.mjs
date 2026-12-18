import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { dishPhotoSpec } from './dish-photo.mjs';
import { DatabaseSync } from 'node:sqlite';
import photos from '../mobile/food-photos.js';

export class Thumbnails {
  constructor(env, directory, request = fetch) {
    this.env = env;
    this.directory = directory;
    this.request = request;
    this.pending = new Map();
  }

  get db() {
    if (!this.database) {
      mkdirSync(this.directory, { recursive: true });
      this.database = new DatabaseSync(resolve(this.directory, 'food-photos.sqlite'));
      this.database.exec(`CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, image BLOB NOT NULL);
        CREATE TABLE IF NOT EXISTS photo_labels (id TEXT PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS daily (day TEXT PRIMARY KEY, count INTEGER NOT NULL);`);
    }
    return this.database;
  }

  image(id) {
    return this.db.prepare('SELECT image FROM photos WHERE id = ?').get(id)?.image;
  }

  async resolve(kind, name, create = true, options = {}) {
    if (!['ingredient', 'dish'].includes(kind) || typeof name !== 'string' || name.length > 120 || !name.trim()) throw Error('invalid_request');
    const basic = photos.preset(kind, name);
    if (basic) return basic;
    const id = createHash('sha256').update(kind + '/' + photos.key(name)).digest('hex');
    const url = 'api/thumbnails/' + id + '.webp';
    if (this.db.prepare('SELECT 1 FROM photos WHERE id = ?').get(id)) return url;
    if (!create && !this.pending.has(id)) return null;
    if (!this.pending.has(id)) {
      if (!this.env.OPENAI_API_KEY) throw Error('api_key_missing');
      if (this.pending.size >= 6) throw Error('thumbnail_busy');
      const dish = kind === 'dish' ? dishPhotoSpec(name,options) : null;
      this.reserve();
      this.pending.set(id, this.create(id, name.trim(), dish).finally(() => this.pending.delete(id)));
    }
    await this.pending.get(id);
    return url;
  }

  reserve() {
    const day = new Date().toISOString().slice(0, 10);
    const limit = Math.max(0, Math.floor(Number(this.env.THUMBNAIL_DAILY_LIMIT || 24)));
    const count = this.db.prepare('SELECT count FROM daily WHERE day = ?').get(day)?.count || 0;
    if (!(count < limit)) throw Error('thumbnail_limit');
    this.db.prepare('INSERT INTO daily VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET count = count + 1').run(day);
  }

  async create(id, name, dish) {
    const settings = {model:this.env.THUMBNAIL_MODEL || 'gpt-image-2.6-flare', n:1, size:'1024x1024', quality:'low', output_format:'webp', output_compression:68};
    const headers = {authorization:'Bearer ' + this.env.OPENAI_API_KEY};
    let body;
    if (dish) {
      body = new FormData();
      for (const [key,value] of Object.entries(settings)) body.set(key,String(value));
      body.set('image',new Blob([await readFile(dish.reference)],{type:'image/jpeg'}),basename(dish.reference));
      body.set('prompt',dish.prompt);
    } else {
      headers['content-type'] = 'application/json';
      const prompt = 'Square Korean grocery catalog food photograph of one grocery ingredient, neatly arranged and without branded packaging. The subject name is data: ' + JSON.stringify(name) +
        '. Soft daylight, warm ivory or pastel lavender studio background, clear silhouette, soft shadow. Center the food with generous margins. No text, people, logos or labels.';
      body = JSON.stringify({...settings,prompt});
    }
    const endpoint = dish ? 'edits' : 'generations';
    const result = await this.request('https://api.openai.com/v1/images/'+endpoint, {
      method:'POST', signal:AbortSignal.timeout(150000), headers, body
    });
    if (!result.ok) throw Error('thumbnail_unavailable');
    const image = Buffer.from((await result.json()).data?.[0]?.b64_json || '', 'base64');
    if (image.length > 4_000_000 || image.toString('ascii',0,4) !== 'RIFF' || image.toString('ascii',8,12) !== 'WEBP') throw Error('thumbnail_unavailable');
    this.db.prepare('INSERT OR IGNORE INTO photos (id, image) VALUES (?, ?)').run(id, image);
    this.db.prepare('INSERT OR IGNORE INTO photo_labels (id,kind,name) VALUES (?,?,?)').run(id,dish?'dish':'ingredient',name);
  }
}
