import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Mood per reading category; the card's placeholder tile uses the matching colour.
const TONES = {
  psychology: 'soft lavender and dusk tones', science: 'deep green and morning-mist tones', technology: 'cool blue-grey tones',
  culture: 'dusty rose and warm gallery light', entertainment: 'warm coral and soft stage-light tones', travel: 'muted teal and overcast daylight', food: 'warm apricot and terracotta tones', life: 'sand, linen and late-afternoon light'
};
const SIZES = ['864x864', '768x960', '768x1152'];
// The browser repeats this rule to reserve the card's shape before the image exists.
export const thumbnailShape = id => [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % SIZES.length;

export function thumbnailPrompt(article) {
  const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
  return [
    `A calm, atmospheric photograph for a magazine story titled "${clean(article.title).slice(0, 200)}".`,
    clean(article.summary) ? `The story: ${clean(article.summary).slice(0, 300)}` : '',
    `Soft natural light, muted film colours in ${TONES[article.category] || 'gentle neutral tones'}, quiet composition, shallow depth of field.`,
    'Show a place, object or scene rather than a person. No text, no letters, no logos, no identifiable people.'
  ].filter(Boolean).join(' ');
}

// Generated once per article and kept on disk; a missing image is never an error for the reader.
export class Thumbnails {
  constructor({ dir, client, discovery, model = 'gpt-image-2.6-flare' }) {
    this.dir = dir; this.client = client; this.discovery = discovery; this.model = model;
    this.pending = new Map(); this.failed = new Set();
    this.authorizeUsage = async () => {};
  }
  path(id) {
    if (typeof id !== 'string' || !/^[a-z0-9-]{1,64}$/.test(id)) throw new Error('invalid_candidate');
    return resolve(this.dir, `${id}.webp`);
  }
  async read(id) {
    try { return await readFile(this.path(id)); }
    catch (error) { if (error.code === 'ENOENT') return null; throw error; }
  }
  async generate(id) {
    if (await this.read(id)) return { created: false };
    if (this.failed.has(id)) throw new Error('thumbnail_unavailable');
    if (!this.pending.has(id)) this.pending.set(id, this.create(id).finally(() => this.pending.delete(id)));
    return this.pending.get(id);
  }
  async create(id) {
    const article = await this.discovery.get(id);
    if (!article) throw new Error('invalid_candidate');
    if (!this.client) throw new Error('api_key_missing');
    await this.authorizeUsage();
    let result;
    try {
      result = await this.client.images.generate({ model: this.model, prompt: thumbnailPrompt(article), size: SIZES[thumbnailShape(id)], quality: 'low', output_format: 'webp', output_compression: 60, n: 1 });
    } catch (error) {
      // A refused or malformed request will not succeed on retry; rate limits and outages may.
      // Only the provider's short error code is logged, never the prompt or message.
      console.error(JSON.stringify({ event: 'thumbnail_failed', status: error.status || 0, code: typeof error.code === 'string' ? error.code.slice(0, 60) : 'unknown' }));
      if (error.status === 400) { this.failed.add(id); throw new Error('thumbnail_unavailable'); }
      throw error;
    }
    const data = Buffer.from(result.data?.[0]?.b64_json || '', 'base64');
    if (data.length < 1000) { this.failed.add(id); throw new Error('thumbnail_unavailable'); }
    await mkdir(this.dir, { recursive: true });
    const target = this.path(id);
    await writeFile(`${target}.tmp`, data);
    await rename(`${target}.tmp`, target);
    return { created: true };
  }
}
