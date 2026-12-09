// 우리집 한끼 local server: serves mobile/ and reads grocery photos into fridge items.
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, resolve, sep } from 'node:path';
import { parseEnv } from 'node:util';
import { PantryScanner, MAX_IMAGE_CHARS } from './lib/scan.mjs';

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
const port = Number(env.PORT || 4175);
const host = env.HOST || '127.0.0.1';
const dailyLimit = Number(env.SCAN_DAILY_LIMIT || 30);
const scanner = new PantryScanner(env);
const usage = { day: '', count: 0 };

const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.md': 'text/markdown; charset=utf-8' };
const messages = {
  api_key_missing: 'AI 연결 설정이 아직 없어요. 재료는 직접 추가할 수 있어요.',
  invalid_image: '사진을 읽지 못했어요. 다른 사진으로 다시 시도해 주세요.',
  daily_limit: '오늘 사진 읽기 횟수를 모두 썼어요. 재료는 직접 추가할 수 있어요.',
  scan_failed: '사진을 읽지 못했어요. 잠시 뒤 다시 시도하거나 직접 추가해 주세요.',
  too_large: '사진이 너무 커요. 다시 찍어 주세요.'
};
const statuses = { api_key_missing: 503, invalid_image: 400, daily_limit: 429, too_large: 413, scan_failed: 502 };

function send(response, status, body) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  response.end(JSON.stringify(body));
}
function fail(response, code) {
  const known = messages[code] ? code : 'scan_failed';
  send(response, statuses[known], { error: known, message: messages[known] });
}
async function body(request) {
  let text = '';
  for await (const chunk of request) {
    text += chunk;
    if (text.length > MAX_IMAGE_CHARS + 1000) throw new Error('too_large');
  }
  try { return JSON.parse(text); } catch { throw new Error('invalid_image'); }
}
function sameOrigin(request) {
  const origin = request.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === request.headers.host; } catch { return false; }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname === '/api/pantry/scan') {
    if (request.method !== 'POST' || !sameOrigin(request) || !String(request.headers['content-type'] || '').startsWith('application/json')) return send(response, 405, { error: 'not_allowed' });
    try {
      const { image } = await body(request);
      const day = new Date().toISOString().slice(0, 10);
      if (usage.day !== day) { usage.day = day; usage.count = 0; }
      if (scanner.ready && usage.count >= dailyLimit) throw new Error('daily_limit');
      if (scanner.ready) usage.count += 1;
      return send(response, 200, { items: await scanner.scan(image) });
    } catch (error) { return fail(response, error.message); }
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') return send(response, 405, { error: 'not_allowed' });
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

server.listen(port, host, () => console.log(`우리집 한끼 http://${host}:${port}${scanner.ready ? '' : ' (AI 키 없음: 사진 읽기 꺼짐)'}`));
