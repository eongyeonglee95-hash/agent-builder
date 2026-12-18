// 우리집 한끼 server: serves mobile/, reads grocery photos, and keeps one family's shared data.
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, resolve, sep } from 'node:path';
import { parseEnv } from 'node:util';
import { PantryScanner, MAX_IMAGE_CHARS } from './lib/scan.mjs';
import { Store, SECTIONS } from './lib/store.mjs';
import { MealMemory, memoryErrors } from './lib/meal-memory.mjs';
import { Thumbnails } from './lib/thumbnails.mjs';
import { Gate } from './lib/gate.mjs';
import { PhotoReview } from './lib/photo-review.mjs';
import { PhotoCandidates } from './lib/photo-candidates.mjs';
import { randomBytes } from 'node:crypto';

const root = fileURLToPath(new URL('.', import.meta.url));
const site = resolve(root, 'mobile');

function loadEnvironment() {
  const result = {};
  for (const file of ['../.env.local', '.env', '.env.local']) {
    const path = resolve(root, file);
    if (existsSync(path)) Object.assign(result, parseEnv(readFileSync(path, 'utf8')));
  }
  return { ...result, ...process.env };
}

const env = loadEnvironment();
const production = env.NODE_ENV === 'production';
const port = Number(env.PORT || 4175);
const host = env.HOST || (production ? '0.0.0.0' : '127.0.0.1');
const dailyLimit = Number(env.SCAN_DAILY_LIMIT || 30);
const passcode = (env.FAMILY_PASSCODE || '').trim();
if (production && !passcode) throw new Error('FAMILY_PASSCODE is required when NODE_ENV=production');
// Sharing is off for plain local runs so each browser keeps its own data, as before.
const sharing = Boolean(passcode) || env.SYNC === 'on';
const store = sharing ? new Store(resolve(root, env.DATA_DIR || '.data')) : null;
const gate = new Gate(passcode, store ? store.secret() : 'local');
const scanner = new PantryScanner(env);
const mealMemory = new MealMemory(env);
const thumbnails = new Thumbnails(env, resolve(root, env.DATA_DIR || '.data'));
const reviews = new PhotoReview(site, thumbnails);
const candidates = new PhotoCandidates(reviews);
const adminCode = (env.PHOTO_ADMIN_PASSCODE || '').trim();
if (adminCode && (adminCode === passcode || adminCode.length < 16 || adminCode.length > 200)) throw Error('Use a distinct photo admin passcode (16–200 characters)');
const admin = new Gate(adminCode, 'photo-review/' + (store?.secret() || randomBytes(32).toString('hex')), {
  cookie:'hankki_photo_admin', lifetime:8*3600*1000
});
const usage = { day: '', count: 0 };
const MAX_STATE_CHARS = 8_000_000;

const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.md': 'text/markdown; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const messages = {
  api_key_missing: 'AI 연결 설정이 아직 없어요. 재료는 직접 추가할 수 있어요.',
  invalid_image: '사진을 읽지 못했어요. 다른 사진으로 다시 시도해 주세요.',
  daily_limit: '오늘 사진 읽기 횟수를 모두 썼어요. 재료는 직접 추가할 수 있어요.',
  scan_failed: '사진을 읽지 못했어요. 잠시 뒤 다시 시도하거나 직접 추가해 주세요.',
  too_large: '내용이 너무 커요. 사진을 줄이고 다시 시도해 주세요.',
  login_required: '가족 암호로 들어와 주세요.',
  wrong_passcode: '암호가 맞지 않아요.',
  locked: '여러 번 틀렸어요. 15분 뒤에 다시 시도해 주세요.',
  invalid_request: '요청을 처리하지 못했어요.'
};
const statuses = { api_key_missing: 503, invalid_image: 400, daily_limit: 429, too_large: 413, scan_failed: 502, login_required: 401, wrong_passcode: 401, locked: 429, invalid_request: 400 };

function send(response, status, body, headers = {}) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers });
  response.end(JSON.stringify(body));
}
function fail(response, code, fallback = 'invalid_request') {
  const known = messages[code] ? code : fallback;
  send(response, statuses[known], { error: known, message: messages[known] });
}
async function body(request, limit) {
  let text = '';
  for await (const chunk of request) {
    text += chunk;
    if (text.length > limit) throw new Error('too_large');
  }
  try { return JSON.parse(text); } catch { throw new Error('invalid_request'); }
}
function sameOrigin(request) {
  const origin = request.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === request.headers.host; } catch { return false; }
}
const secure = request => production || request.headers['x-forwarded-proto'] === 'https';
const address = request => String(request.headers['x-forwarded-for'] || '').split(',')[0].trim() || request.socket.remoteAddress || 'unknown';

async function api(request, response, url) {
  const method = request.method;
  const write = method !== 'GET' && method !== 'HEAD';
  if (write && (!sameOrigin(request) || !String(request.headers['content-type'] || '').startsWith('application/json'))) return send(response, 405, { error: 'not_allowed' });
  const signedIn = gate.valid(request.headers.cookie);
  if (url.pathname.startsWith('/api/photo-admin/')) {
    if (!admin.enabled) return send(response, 404, {error:'unconfigured'});
    if (write && (request.headers['sec-fetch-site'] === 'cross-site' ||
        (production && request.headers.origin !== 'https://' + request.headers.host))) return send(response,403,{error:'not_allowed'});
    if (url.pathname === '/api/photo-admin/login' && method === 'POST') {
      const input=await body(request,2000);
      const result=admin.check(input?.passcode,request.headers['fly-client-ip'] || request.socket.remoteAddress);
      if(result!=='ok')return fail(response,result==='locked'?'locked':'wrong_passcode');
      return send(response,200,{ok:true},{'set-cookie':admin.cookie(secure(request))});
    }
    if (!admin.valid(request.headers.cookie)) return send(response,401,{error:'admin_required'});
    if (url.pathname === '/api/photo-admin/logout' && method === 'POST')
      return send(response,200,{ok:true},{'set-cookie':admin.clear(secure(request))});
    if (url.pathname === '/api/photo-admin/photos' && method === 'GET')
      return send(response,200,{items:candidates.list()});
    if (url.pathname === '/api/photo-admin/jobs' && method === 'GET')
      return send(response,200,{jobs:candidates.latest()});
    const command=/^\/api\/photo-admin\/(review|generate|decision)$/.exec(url.pathname)?.[1];
    if (command && method === 'POST') {
      const input=await body(request,command==='review'?24000:4000);
      try {
        if(command==='generate')return send(response,202,{version:candidates.start(input)});
        if(command==='decision')candidates.decide(input);
        else reviews.change(input);
      }
      catch(error){
        const status={review_conflict:409,thumbnail_limit:429,thumbnail_busy:429,api_key_missing:503}[error.message];
        if(status)return send(response,status,{error:error.message});
        throw error;
      }
      return send(response,200,{items:candidates.list()});
    }
    const draft=/^\/api\/photo-admin\/candidate\/([a-f0-9]{32})\.webp$/.exec(url.pathname);
    if (draft && method==='GET') {
      const image=candidates.image(draft[1],true);
      if(image)return response.writeHead(200,{'content-type':'image/webp','cache-control':'private, no-store'}).end(image);
    }
    const generated=/^\/api\/photo-admin\/image\/([a-f0-9]{64})\.webp$/.exec(url.pathname);
    if (generated && method==='GET') {
      const image=thumbnails.image(generated[1]);
      if(image)return response.writeHead(200,{'content-type':'image/webp','cache-control':'private, no-store'}).end(image);
    }
    return send(response,404,{error:'not_found'});
  }

  if (url.pathname === '/api/config' && method === 'GET') return send(response, 200, { sharing, login: gate.enabled, signedIn });
  if (url.pathname === '/api/login' && method === 'POST') {
    const result = gate.enabled ? gate.check((await body(request, 2000)).passcode, address(request)) : 'ok';
    if (result !== 'ok') return fail(response, result === 'locked' ? 'locked' : 'wrong_passcode');
    return send(response, 200, { signedIn: true }, gate.enabled ? { 'set-cookie': gate.cookie(secure(request)) } : {});
  }
  if (url.pathname === '/api/logout' && method === 'POST') return send(response, 200, { signedIn: false }, { 'set-cookie': gate.clear(secure(request)) });
  if (!signedIn) return fail(response, 'login_required');
  if (url.pathname === '/api/meal-memory' && method === 'POST') {
    const input = await body(request, 4000);
    try { return send(response, 200, await mealMemory.ask(store, input?.question)); }
    catch (error) {
      const status = memoryErrors[error.message];
      if (status) return send(response, status, {error:error.message});
      throw error;
    }
  }
  if (url.pathname === '/api/photo-exclusions' && method === 'GET') {
    const policy=url.searchParams.get('versions')==='1'?()=>candidates.policy():()=>[...reviews.excluded()];
    if (request.headers.accept === 'text/event-stream') return reviews.stream(response,policy);
    return send(response,200,policy());
  }
  const version=/^\/api\/photo-published\/([a-f0-9]{32})\.webp$/.exec(url.pathname)?.[1];
  if (version && method==='GET') {
    const image=candidates.image(version);
    if(!image)return send(response,404,{error:'not_found'});
    return response.writeHead(200,{'content-type':'image/webp','cache-control':'private, no-store'}).end(image);
  }

  if (url.pathname === '/api/thumbnails' && method === 'POST') {
    const { kind, name, lookupOnly, course, appearance } = await body(request, 3000);
    try {
      const src = await thumbnails.resolve(kind, name, lookupOnly !== true, {course, appearance});
      return send(response, 200, {url:reviews.excluded().has(src)?null:src});
    }
    catch (error) {
      const status = {invalid_request:400, api_key_missing:503, thumbnail_limit:429, thumbnail_busy:429}[error.message] || 502;
      return send(response, status, { error: 'thumbnail_unavailable' });
    }
  }
  const imageId = /^\/api\/thumbnails\/([a-f0-9]{64})\.webp$/.exec(url.pathname)?.[1];
  if (imageId && (method === 'GET' || method === 'HEAD')) {
    if (reviews.excluded().has(url.pathname.slice(1))) return send(response,404,{error:'not_found'});
    const image = thumbnails.image(imageId);
    if (!image) return send(response, 404, { error: 'not_found' });
    response.writeHead(200, { 'content-type': 'image/webp', 'cache-control': 'private, no-store' });
    return response.end(method === 'HEAD' ? undefined : image);
  }
  if (url.pathname === '/api/pantry/scan' && method === 'POST') {
    let image;
    try { ({ image } = await body(request, MAX_IMAGE_CHARS + 1000)); } catch (error) { return fail(response, error.message === 'too_large' ? 'too_large' : 'invalid_image'); }
    const day = new Date().toISOString().slice(0, 10);
    if (usage.day !== day) { usage.day = day; usage.count = 0; }
    if (scanner.ready && usage.count >= dailyLimit) return fail(response, 'daily_limit');
    if (scanner.ready) usage.count += 1;
    try { return send(response, 200, { items: await scanner.scan(image) }); } catch (error) { return fail(response, error.message, 'scan_failed'); }
  }
  if (store && url.pathname === '/api/versions' && method === 'GET') return send(response, 200, store.versions());
  if (store && url.pathname === '/api/state' && method === 'GET') return send(response, 200, store.read((url.searchParams.get('sections') || '').split(',')));
  const section = /^\/api\/state\/([a-z]+)$/.exec(url.pathname)?.[1];
  if (store && section && method === 'PUT') {
    if (!SECTIONS.includes(section)) return fail(response, 'invalid_request');
    const { base, data } = await body(request, MAX_STATE_CHARS);
    if (!Number.isInteger(base) || base < 0 || data === null || typeof data !== 'object') return fail(response, 'invalid_request');
    const result = store.write(section, base, data);
    return send(response, result.conflict ? 409 : 200, result);
  }
  return send(response, 404, { error: 'not_found' });
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname === '/healthz') return send(response, 200, { ok: true });
  if (url.pathname.startsWith('/api/')) {
    try { return await api(request, response, url); }
    catch (error) {
      if (messages[error.message]) return fail(response, error.message);
      console.error('request failed', url.pathname, error.message);
      return send(response, 500, { error: 'server_error', message: '잠시 뒤 다시 시도해 주세요.' });
    }
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') return send(response, 405, { error: 'not_allowed' });
  const page = /^\/admin\/photos(?:\.(js|css))?$/.exec(url.pathname);
  if (page) {
    const ext=page[1]||'html';
    const file=readFileSync(resolve(root,'lib/photo-admin.'+ext));
    response.writeHead(200,{'content-type':types['.'+ext],'cache-control':'private, no-store',
      'referrer-policy':'no-referrer','x-robots-tag':'noindex, nofollow','x-content-type-options':'nosniff',
      'content-security-policy':"default-src 'self'; img-src 'self' data: https://www.foodsafetykorea.go.kr; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"});
    return response.end(request.method==='HEAD'?undefined:file);
  }
  let path;
  try { path = resolve(site, `.${decodeURIComponent(url.pathname)}`); } catch { path = ''; }
  if (path === site) path = resolve(site, 'index.html');
  if (!path.startsWith(site + sep) || !types[extname(path)]) { response.writeHead(404).end(); return; }
  try {
    const file = await readFile(path);
    response.writeHead(200, { 'content-type': types[extname(path)], 'cache-control': 'no-cache' });
    response.end(request.method === 'HEAD' ? undefined : file);
  } catch { response.writeHead(404).end(); }
});

server.listen(port, host, () => console.log(`우리집 한끼 http://${host}:${server.address().port} · 가족 공유 ${sharing ? '켜짐' : '꺼짐'}${gate.enabled ? ' · 가족 암호 사용' : ''}${scanner.ready ? '' : ' · AI 키 없음(사진 읽기 꺼짐)'}`));
