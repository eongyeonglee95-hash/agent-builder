import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { agentEnvironment } from '../with-env.mjs';
import { WritingArchive } from './lib/archive.mjs';
import { EnglishCoach } from './lib/coach.mjs';
import { Discovery } from './lib/discovery.mjs';
import { ReadingEditor } from './lib/reading-editor.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const env = agentEnvironment(root);
const port = Number(env.PORT || 4180);
const archive = new WritingArchive(resolve(root, '.data/writing.sqlite'));
const coach = new EnglishCoach(archive, env);
const discovery = new Discovery(archive);
const editor = new ReadingEditor(discovery, coach.readings, coach.client, env);
const allowedHosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/topics.js', ['topics.js', 'text/javascript; charset=utf-8']],
  ['/reading-catalog.mjs', ['reading-catalog.mjs', 'text/javascript; charset=utf-8']],
  ['/discovery.js', ['discovery.js', 'text/javascript; charset=utf-8']],
  ['/focus.css', ['focus.css', 'text/css; charset=utf-8']],
  ['/fonts/bodoni-moda.ttf', ['fonts/bodoni-moda.ttf', 'font/ttf']],
  ['/fonts/source-serif-4.ttf', ['fonts/source-serif-4.ttf', 'font/ttf']],
  ['/favicon.svg', ['favicon.svg', 'image/svg+xml']]
]);
const messages = {
  invalid_preferences: '관심 설정을 확인해 주세요.',
  invalid_candidate: '기사를 찾을 수 없어요. 목록을 새로 불러와 주세요.',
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
async function readJSON(request) {
  let length = 0;
  const chunks = [];
  for await (const chunk of request) {
    length += chunk.length;
    if (length > 90000) throw new Error('body_too_large');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new Error('invalid_submission'); }
}

const server = createServer(async (request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  if (!allowedHosts.has(request.headers.host)) return json(response, 403, { error: '이 서버는 로컬 주소에서만 사용할 수 있어요.' });
  const requestURL = new URL(request.url, `http://127.0.0.1:${port}`);
  const pathname = requestURL.pathname;
  try {
    if (request.method === 'POST' && pathname.startsWith('/api/')) {
      const origin = request.headers.origin;
      if (origin && ![`http://127.0.0.1:${port}`, `http://localhost:${port}`].includes(origin)) return json(response, 403, { error: '현재 페이지에서 다시 시도해 주세요.' });
      if (!(request.headers['content-type'] || '').startsWith('application/json')) return json(response, 415, { error: 'JSON 요청이 필요합니다.' });
    }
    if (request.method === 'GET' && pathname === '/api/status') return json(response, 200, { available: Boolean(coach.client), mode: 'agents-api', model: coach.model });
    if (request.method === 'GET' && pathname === '/api/history') return json(response, 200, { history: coach.history() });
    if (request.method === 'GET' && pathname === '/api/discovery') return json(response, 200, discovery.bootstrap());
    if (request.method === 'GET' && pathname === '/api/candidates') return json(response, 200, discovery.listing(Object.fromEntries(requestURL.searchParams)));
    if (request.method === 'GET' && pathname === '/api/readings') return json(response, 200, { articles: coach.readings.list() });
    if (request.method === 'POST' && pathname === '/api/preferences') return json(response, 200, { preferences: discovery.savePreferences(await readJSON(request)) });
    if (request.method === 'POST' && pathname === '/api/feedback') return json(response, 200, { article: discovery.feedback(await readJSON(request)) });
    if (request.method === 'POST' && pathname === '/api/feeds/refresh') {
      await readJSON(request);
      const recent = discovery.sourceState().every(s => s.checked_at && Date.now() - Date.parse(s.checked_at) < 60000);
      if (!recent) await discovery.refresh();
      return json(response, 200, discovery.bootstrap());
    }
    if (request.method === 'POST' && pathname === '/api/readings/prepare') return json(response, 200, await editor.prepare((await readJSON(request)).candidateId));
    if (request.method === 'POST' && pathname === '/api/coach/revision') return json(response, 200, discovery.saveRevision(await readJSON(request)));
    if (request.method === 'POST' && pathname === '/api/coach/review') {
      const origin = request.headers.origin;
      if (origin && ![`http://127.0.0.1:${port}`, `http://localhost:${port}`].includes(origin)) return json(response, 403, { error: '현재 페이지에서 다시 시도해 주세요.' });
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
    const status = known ? (error.message === 'busy' ? 429 : 400) : 502;
    const message = known || (error.status === 429 ? 'AI 사용 한도 또는 요청 제한에 도달했어요. 잠시 뒤 다시 시도해 주세요.' : error.status === 401 || error.status === 403 ? 'OpenAI API 접근 권한을 확인해야 해요. 작성한 글은 보존되어 있어요.' : '평가를 완료하지 못했어요. 작성한 글은 보존되어 있습니다. 잠시 뒤 다시 시도해 주세요.');
    // Never log provider error messages, request headers, user writing, or credential values.
    console.error(JSON.stringify({ event: 'coach_request_failed', status, category: known ? error.message : 'upstream_failure' }));
    if (!response.headersSent && !response.destroyed) json(response, status, { error: message });
  }
});

server.requestTimeout = 240000;
server.listen(port, '127.0.0.1', () => console.log(`One Page English: http://127.0.0.1:${port} · AI ${coach.client ? 'configured' : 'not configured'}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => { archive.close(); process.exit(0); }));
