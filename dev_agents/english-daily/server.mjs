import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { loadEnvironment } from './lib/environment.mjs';
import { cloudPool } from './lib/cloud-pool.mjs';
import { cloudConfiguration, createAuthenticator } from './lib/auth.mjs';
import { PostgresDatabase } from './lib/database.mjs';
import { Notebook } from './lib/notebook.mjs';
import { UsageBudget } from './lib/usage.mjs';
import { WritingArchive } from './lib/archive.mjs';
import { EnglishCoach } from './lib/coach.mjs';
import { Discovery } from './lib/discovery.mjs';
import { ReadingEditor } from './lib/reading-editor.mjs';
import { Thumbnails } from './lib/thumbnails.mjs';
import { Hooks } from './lib/hooks.mjs';
import { EDITORIAL_COVERS } from './dist/editorial-covers.mjs';
import { DailySentence } from './lib/daily.mjs';
import { familyConfiguration, createFamilyAuth } from './lib/family.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const env = loadEnvironment(root);
const port = Number(env.PORT || 4180);
// A family passcode selects family mode, even in production, so the cloud account settings are not required there.
const cloud = env.FAMILY_PASSCODE ? { enabled: false } : cloudConfiguration(env);
// Three ways to run: this computer only, a family passcode with one notebook file per person, or invited cloud accounts.
const family = cloud.enabled ? { enabled: false } : familyConfiguration(env, port);
const familyAuth = family.enabled ? createFamilyAuth(family) : null;
const authenticate = familyAuth ? familyAuth.authenticate : createAuthenticator(cloud);
const dataFile = resolve(root, env.DATA_PATH || '.data/writing.sqlite');
const dataDir = env.DATA_DIR ? resolve(env.DATA_DIR) : dirname(dataFile);
// The daily sentence is the one thing family members share, so it has its own file.
const daily = cloud.enabled ? null : new DailySentence({ filename: resolve(dataDir, 'daily.sqlite'), model: env.READING_MODEL || undefined });
const pool = cloud.enabled ? cloudPool(env) : null;
const services = new Map();
async function servicesFor(user) {
  const id = user?.id || 'local';
  if (!services.has(id)) {
    const task = (async () => {
      const archive = cloud.enabled ? new WritingArchive(null, new PostgresDatabase(pool, user.id)) : new WritingArchive(family.enabled ? resolve(dataDir, `${user.id}.sqlite`) : dataFile);
      const coach = new EnglishCoach(archive, env);
      const discovery = new Discovery(archive);
      const editor = new ReadingEditor(discovery, coach.readings, coach.client, env);
      const notebook = new Notebook(archive);
      const usage = new UsageBudget(archive, { review: Number(env.DAILY_REVIEW_LIMIT || 10), reading: Number(env.DAILY_READING_LIMIT || 5), thumbnail: Number(env.DAILY_THUMBNAIL_LIMIT || 40), hook: Number(env.DAILY_HOOK_LIMIT || 30), daily: Number(env.DAILY_SENTENCE_LIMIT || 5) });
      // Article images live on local disk; the cloud schema has no place for them yet.
      const thumbnails = cloud.enabled ? null : new Thumbnails({ dir: resolve(dataDir, 'thumbnails'), client: coach.client, discovery, model: env.IMAGE_MODEL || undefined });
      if (thumbnails) thumbnails.authorizeUsage = () => usage.use('thumbnail');
      const hooks = cloud.enabled ? null : new Hooks({ discovery, client: coach.client, model: env.READING_MODEL || undefined });
      if (hooks) hooks.authorizeUsage = () => usage.use('hook');
      await Promise.all([coach.readings.ready, discovery.ready, notebook.ready, usage.ready]);
      coach.authorizeUsage = () => usage.use('review');
      editor.authorizeUsage = () => usage.use('reading');
      if (daily) daily.client ||= coach.client;
      return { archive, coach, discovery, editor, notebook, thumbnails, hooks, usage };
    })();
    services.set(id, task);
    task.catch(() => services.delete(id));
  }
  return services.get(id);
}
const signedIn = cloud.enabled || family.enabled;
if (!signedIn) await servicesFor(null);
const origins = new Set(cloud.enabled ? [cloud.origin] : family.enabled ? [family.origin] : [`http://127.0.0.1:${port}`, `http://localhost:${port}`]);
const allowedHosts = new Set([...origins].map(origin => new URL(origin).host));
const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/session.js', ['session.js', 'text/javascript; charset=utf-8']],
  ['/learning-loop.mjs', ['learning-loop.mjs', 'text/javascript; charset=utf-8']],
  ['/cloud-notebook.js', ['cloud-notebook.js', 'text/javascript; charset=utf-8']],
  ['/vendor/supabase.js.LEGAL.txt', ['vendor/supabase.js.LEGAL.txt', 'text/plain; charset=utf-8']],
  ['/vendor/supabase.js', ['vendor/supabase.js', 'text/javascript; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/topics.js', ['topics.js', 'text/javascript; charset=utf-8']],
  ['/reading-catalog.mjs', ['reading-catalog.mjs', 'text/javascript; charset=utf-8']],
  ['/discovery.js', ['discovery.js', 'text/javascript; charset=utf-8']],
  ['/editorial-covers.mjs', ['editorial-covers.mjs', 'text/javascript; charset=utf-8']],
  ...Object.values(EDITORIAL_COVERS).map(({ file }) => [file, [file.slice(1), 'image/jpeg']]),
  ['/fonts/dm-sans-variable.ttf', ['fonts/dm-sans-variable.ttf', 'font/ttf']],
  ['/focus.css', ['focus.css', 'text/css; charset=utf-8']],
  ['/daily.css', ['daily.css', 'text/css; charset=utf-8']],
  ['/daily.js', ['daily.js', 'text/javascript; charset=utf-8']],
  ['/app.webmanifest', ['app.webmanifest', 'application/manifest+json; charset=utf-8']],
  ...['icon-180.png', 'icon-192.png', 'icon-512.png'].map(name => [`/icons/${name}`, [`icons/${name}`, 'image/png']]),
  ['/fonts/pretendard.woff2', ['fonts/pretendard.woff2', 'font/woff2']],
  ['/favicon.svg', ['favicon.svg', 'image/svg+xml']]
]);
const messages = {
  authentication_required: '로그인이 필요해요. 작성 중인 글은 이 기기에 남아 있어요.',
  invitation_required: '초대된 계정으로 로그인해 주세요.',
  family_passcode: '암호가 맞지 않아요.',
  family_locked: '여러 번 틀렸어요. 15분 뒤에 다시 해 주세요.',
  daily_answer: '영어로 한 줄 써 주세요.',
  invalid_notebook: '글을 저장하지 못했어요. 입력 내용을 확인해 주세요.',
  daily_limit: '오늘의 AI 사용 횟수를 모두 사용했어요. 글쓰기는 계속할 수 있어요.',
  invalid_preferences: '관심 설정을 확인해 주세요.',
  invalid_candidate: '기사를 찾을 수 없어요. 목록을 새로 불러와 주세요.',
  thumbnail_unavailable: '이 글의 그림을 만들지 못했어요.',
  hook_unavailable: '한 줄 소개를 만들지 못했어요.',
  invalid_feedback: '선택을 저장하지 못했어요. 다시 시도해 주세요.',
  invalid_revision: '평가된 원문을 먼저 선택해 주세요. 고쳐 쓴 글은 18,000자까지 저장할 수 있어요.',
  article_unavailable: '기사 본문을 가져올 수 없어요. 원문을 열거나 다른 글을 골라 주세요.',
  invalid_reading: '학습 글을 완성하지 못했어요. 다시 시도하거나 다른 글을 골라 주세요.',
  api_key_missing: 'AI 연결 설정이 필요해요. 작성한 글은 그대로 저장돼요.',
  writing_too_short: '영어로 짧은 문장을 써주세요. 5단어부터 표현 피드백을 받을 수 있어요.',
  writing_too_long: '한 번에 평가할 글은 총 18,000자 이하로 줄여 주세요. 원래 초안은 작문 노트에 보관할 수 있어요.',
  original_conflict: '이 날짜와 주제의 첫 원문이 이미 평가 기록에 있어요. 원문을 덮어쓰지 않았습니다.',
  review_pending_recovery: '이 글의 이전 평가 상태를 확인해야 해요. 중복 평가를 시작하지 않았습니다.',
  busy: '다른 글을 평가 중이에요. 잠시 뒤 다시 시도해 주세요.',
  invalid_submission: '평가할 글의 형식을 확인해 주세요.',
  invalid_date: '작성 날짜를 확인해 주세요.',
  invalid_topic: '주제를 확인해 주세요.',
  invalid_article: '이 글에 연결된 읽기 자료를 찾을 수 없어요. 페이지를 새로고침해 주세요. 작성한 글은 보존돼요.',
  invalid_title: '주제 제목을 확인해 주세요.',
  invalid_answers: '답변 네 개의 형식을 확인해 주세요.',
  body_too_large: '글이 너무 길어요. 이번 평가에는 18,000자 이하로 보내주세요.'
};

function json(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(value));
}
async function readJSON(request, limit = 90000) {
  let length = 0;
  const chunks = [];
  for await (const chunk of request) {
    length += chunk.length;
    if (length > limit) throw new Error('body_too_large');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new Error('invalid_submission'); }
}

const server = createServer(async (request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('Content-Security-Policy', `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self' ${cloud.enabled ? cloud.url : ''}; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`);
  if (request.url === '/healthz' && ['GET','HEAD'].includes(request.method)) {
    try {
      if (pool && !(await pool.query('SELECT name FROM english_daily.schema_migrations LIMIT 1')).rows.length) throw new Error('migration_missing');
      return json(response, 200, { ok: true });
    } catch { return json(response, 503, { ok: false }); }
  }
  if (!allowedHosts.has(request.headers.host)) return json(response, 403, { error: '허용된 앱 주소로 접속해 주세요.' });
  const requestURL = new URL(request.url, `http://127.0.0.1:${port}`);
  const pathname = requestURL.pathname;
  try {
    if (request.method === 'POST' && pathname.startsWith('/api/')) {
      const origin = request.headers.origin;
      if (origin && !origins.has(origin)) return json(response, 403, { error: '현재 페이지에서 다시 시도해 주세요.' });
      if (!(request.headers['content-type'] || '').startsWith('application/json')) return json(response, 415, { error: 'JSON 요청이 필요합니다.' });
    }
    if (request.method === 'GET' && pathname === '/api/auth/config') return json(response, 200, cloud.enabled ? { enabled: true, url: cloud.url, publishableKey: cloud.publishableKey } : family.enabled ? { enabled: true, kind: 'family' } : { enabled: false });
    if (familyAuth && request.method === 'POST' && pathname === '/api/auth/family') {
      const result = familyAuth.login(await readJSON(request, 2000));
      if (result.cookie) response.setHeader('Set-Cookie', result.cookie);
      return json(response, 200, result.cookie ? { user: result.user } : result);
    }
    if (familyAuth && request.method === 'POST' && pathname === '/api/auth/signout') {
      response.setHeader('Set-Cookie', familyAuth.signOut());
      return json(response, 200, { ok: true });
    }
    let context;
    if (pathname.startsWith('/api/')) {
      const user = await authenticate(request);
      if (request.method === 'GET' && pathname === '/api/auth/session') return json(response, 200, { user });
      context = { ...await servicesFor(user), member: user ? { id: user.id, name: user.name || user.email } : { id: 'local', name: '나' } };
    }
    const { archive, coach, discovery, editor, notebook, thumbnails, hooks, usage } = context || {};
    if (pathname.startsWith('/api/daily')) {
      if (!daily) return json(response, 404, { error: '하루 한 문장을 쓸 수 없는 환경이에요.' });
      const member = context.member;
      if (request.method === 'GET' && pathname === '/api/daily') return json(response, 200, await daily.view(member));
      if (request.method === 'GET' && pathname === '/api/daily/book') return json(response, 200, await daily.book(member));
      if (request.method === 'POST' && pathname === '/api/daily') return json(response, 200, await daily.answer(member, (await readJSON(request, 4000)).text, () => usage.use('daily')));
      if (request.method === 'POST' && pathname === '/api/daily/keep') return json(response, 200, await daily.keep(member, await readJSON(request, 4000)));
    }
    if (request.method === 'GET' && pathname === '/api/notebook') return json(response, 200, { records: await notebook.list() });
    if (request.method === 'POST' && pathname === '/api/notebook') {
      const result = await notebook.save(await readJSON(request, 300000));
      return json(response, result.conflict ? 409 : 200, result);
    }
    if (request.method === 'GET' && pathname === '/api/export') {
      const tables = ['writing','writing_revisions','reader_preferences','article_feedback','reading_articles','notebook_entries','ai_usage'];
      const data = {};
      for (const table of tables) data[table] = await archive.db.prepare(`SELECT * FROM ${table}`).all();
      response.setHeader('Content-Disposition', 'attachment; filename="one-page-data.json"');
      return json(response, 200, { format: 'one-page-export-v1', exportedAt: new Date().toISOString(), data });
    }
    if (request.method === 'GET' && pathname === '/api/status') return json(response, 200, { available: Boolean(coach.client), mode: 'agents-api', model: coach.model });
    if (request.method === 'GET' && pathname === '/api/history') return json(response, 200, { history: await coach.history() });
    if (request.method === 'GET' && pathname === '/api/discovery') return json(response, 200, await discovery.bootstrap());
    if (request.method === 'GET' && pathname === '/api/candidates') return json(response, 200, await discovery.listing(Object.fromEntries(requestURL.searchParams)));
    if (request.method === 'GET' && pathname === '/api/readings') return json(response, 200, { articles: await coach.readings.list() });
    if (request.method === 'POST' && pathname === '/api/preferences') return json(response, 200, { preferences: await discovery.savePreferences(await readJSON(request)) });
    if (request.method === 'POST' && pathname === '/api/feedback') return json(response, 200, { article: await discovery.feedback(await readJSON(request)) });
    if (request.method === 'POST' && pathname === '/api/feeds/refresh') {
      await readJSON(request);
      const recent = (await discovery.sourceState()).every(s => s.checked_at && Date.now() - Date.parse(s.checked_at) < 60000);
      if (!recent) await discovery.refresh();
      return json(response, 200, await discovery.bootstrap());
    }
    if (request.method === 'GET' && pathname === '/api/thumbnail') {
      const image = thumbnails && await thumbnails.read(requestURL.searchParams.get('id'));
      if (!image) return json(response, 404, { error: '그림이 아직 없어요.' });
      response.writeHead(200, { 'Content-Type': 'image/webp', 'Cache-Control': 'private, max-age=31536000, immutable' });
      return response.end(image);
    }
    if (request.method === 'POST' && pathname === '/api/hooks') {
      if (!hooks) return json(response, 404, { error: '한 줄 소개를 만들 수 없는 환경이에요.' });
      return json(response, 200, await hooks.write((await readJSON(request)).ids));
    }
    if (request.method === 'POST' && pathname === '/api/thumbnails/generate') {
      if (!thumbnails) return json(response, 404, { error: '그림을 만들 수 없는 환경이에요.' });
      return json(response, 200, await thumbnails.generate((await readJSON(request)).id));
    }
    if (request.method === 'POST' && pathname === '/api/readings/prepare') return json(response, 200, await editor.prepare((await readJSON(request)).candidateId));
    if (request.method === 'POST' && pathname === '/api/coach/revision') return json(response, 200, await discovery.saveRevision(await readJSON(request)));
    if (request.method === 'POST' && pathname === '/api/coach/review') {
      const origin = request.headers.origin;
      if (origin && !origins.has(origin)) return json(response, 403, { error: '현재 페이지에서 다시 시도해 주세요.' });
      if (!(request.headers['content-type'] || '').startsWith('application/json')) return json(response, 415, { error: 'JSON 요청이 필요합니다.' });
      if (coach.active.size >= 1) throw new Error('busy');
      const review = await coach.review(await readJSON(request));
      return json(response, 200, review);
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return json(response, 405, { error: '지원하지 않는 요청입니다.' });
    const asset = files.get(pathname);
    if (!asset) return json(response, 404, { error: '페이지를 찾을 수 없어요.' });
    const data = await readFile(resolve(root, 'dist', asset[0]));
    response.writeHead(200, { 'Content-Type': asset[1], 'Cache-Control': 'no-cache' });
    response.end(request.method === 'HEAD' ? undefined : data);
  } catch (error) {
    const known = messages[error.message];
    const status = error.httpStatus || (known ? (['busy','daily_limit'].includes(error.message) ? 429 : 400) : 502);
    const message = known || (error.status === 429 ? 'AI 사용 한도 또는 요청 제한에 도달했어요. 잠시 뒤 다시 시도해 주세요.' : error.status === 401 || error.status === 403 ? 'OpenAI API 접근 권한을 확인해야 해요. 작성한 글은 보존되어 있어요.' : '평가를 완료하지 못했어요. 작성한 글은 보존되어 있습니다. 잠시 뒤 다시 시도해 주세요.');
    // Never log provider error messages, request headers, user writing, or credential values.
    console.error(JSON.stringify({ event: 'coach_request_failed', status, category: known ? error.message : 'upstream_failure' }));
    if (!response.headersSent && !response.destroyed) json(response, status, { error: message });
  }
});

server.requestTimeout = 240000;
const open = cloud.enabled || (family.enabled && !family.local);
server.listen(port, open ? '0.0.0.0' : '127.0.0.1', () => console.log(`One Page English: ${cloud.enabled ? cloud.origin : family.enabled ? family.origin : `http://127.0.0.1:${port}`} · ${cloud.enabled ? 'invited accounts / Postgres' : family.enabled ? 'family passcode / SQLite' : 'local / SQLite'}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(async () => {
  for (const service of services.values()) { try { await (await service).archive.close(); } catch {} }
  await pool?.end();
  try { await daily?.close(); } catch {}
  process.exit(0);
}));
