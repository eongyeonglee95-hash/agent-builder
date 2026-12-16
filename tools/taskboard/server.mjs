import {reviews, readReview, ready, check, screenshot} from './reviews.mjs';
// 모든 에이전트의 할 일 보드. 127.0.0.1에서만 열린다.
// 할 일 원천: 각 폴더의 TASKS.md (칸반 형식) 또는 둘이서은퇴의 docs/BACKLOG.md (읽기 전용).
// 실행: node tools/taskboard/server.mjs  →  http://127.0.0.1:4176/
import { createServer } from 'node:http';
import { readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../..');
const agentsDir = path.join(repo, 'dev_agents');
const port = Number(process.env.BOARD_PORT || 4176);
const REPO_URL = 'https://github.com/eongyeonglee95-hash/agent-builder';

// 폴더마다 사람이 읽는 이름·한 줄 설명·실행 방법. 없는 폴더는 README 첫 줄로 채운다.
const META = {
  cooking: { name: '우리집 한끼', desc: '가족 요리·냉장고 앱', run: 'cd dev_agents/cooking && node prototypes/hankki/preview.mjs --stitch', local: 'http://127.0.0.1:4197/#home', preview: 'http://127.0.0.1:4196/index.html#home' },
  'retire-together': { name: '둘이서은퇴', desc: '부부 연금·현금 리밸런싱 가계 노트', run: 'cd dev_agents/retire-together && sh scripts/dev-web.sh --restart', local: 'http://127.0.0.1:5180/' },
  'english-daily': { name: '하루 한 장', desc: '영어 작문 노트·코치', run: 'cd dev_agents/english-daily && npm run dev', owner: 'Codex' },
  saju: { name: '사주', desc: '2027 신년운세 (다섯 렌즈)', run: '아직 실행할 앱이 없어요 (조사 단계)' },
  tarot: { name: '타로', desc: '2027 신년 타로 (대화형)', run: '아직 실행할 앱이 없어요 (조사 단계)' },
};

const exists = async p => { try { await stat(p); return true; } catch { return false; } };
const cells = line => line.trim().slice(1, -1).split('|').map(c => c.trim());

// ---------- TASKS.md ----------
const KEY = { '기획': 'plan', '만드는 중': 'build', '테스트': 'test', '확인해 주세요': 'review' };
export function parseTasks(md) {
  const d = { tasks: [], mine: [], order: [], decisions: [], editable: true };
  let h2 = '', h3 = '', header = null;
  for (const raw of md.split('\n')) {
    const line = raw.trim();
    if (line.startsWith('## ')) { h2 = line.slice(3); h3 = ''; header = null; continue; }
    if (line.startsWith('### ')) { h3 = line.slice(4); header = null; continue; }
    if (line.startsWith('|')) {
      const cs = cells(line);
      if (cs.every(c => /^-+$/.test(c))) continue;
      if (!header) { header = cs; continue; }
      const r = Object.fromEntries(header.map((k, i) => [k, cs[i] || '']));
      const t = { id: r['#'], title: r['할 일'], who: r['담당'] || '', note: r['메모'] || '', files: r['건드리는 파일'] || '',
        steps: (r['단계'] || '').split('→').map(x => x.trim()).filter(Boolean), cat: (r['#'] || 'D')[0] };
      if (h2 === '진행 중') { t.stage = KEY[r['상태']] || 'build'; d.tasks.push(t); }
      else if (h2 === '이전 시안') { t.stage = 'archive'; (d.archive ??= []).push(t); }
      else if (h3.startsWith('C.')) { t.stage = 'mine'; d.mine.push(t); }
      else if (h2 === '할 일') { t.stage = t.who && !/추천/.test(t.who) ? 'build' : 'todo'; d.tasks.push(t); }
      continue;
    }
    if (h2 === '순서' && line) d.order = line.split('→').map(x => x.trim()).filter(Boolean);
    if (h2 === '결정' && line.startsWith('- ')) d.decisions.push(line.slice(2));
    if (h2 === '완료' && line.startsWith('- ')) {
      const m = line.slice(2).match(/^([A-D]-\d+)\s+(.*)$/);
      d.tasks.push({ id: m ? m[1] : '', title: m ? m[2] : line.slice(2), stage: 'done', steps: [], cat: m ? m[1][0] : 'X' });
    }
  }
  return d;
}

// ---------- 둘이서은퇴 BACKLOG.md (읽기 전용) ----------
// "### ID · P1 [보류] · 제목" 아래 "- [ ] 1. …", "- [x] …", "- [결정] …"
export function parseBacklog(md) {
  const d = { tasks: [], mine: [], order: [], decisions: [], editable: false, source: 'docs/BACKLOG.md' };
  let section = '', cur = null;
  const flush = () => { if (!cur) return; const open = cur.steps.filter(s => !s.startsWith('✓'));
    cur.stage = cur.hold ? 'todo' : cur.decide ? 'review' : !open.length && cur.steps.length ? 'done' : cur.steps.length > open.length ? 'build' : 'todo';
    d.tasks.push(cur); cur = null; };
  for (const raw of md.split('\n')) {
    const line = raw.trimEnd();
    if (/^## /.test(line)) { flush(); section = line.slice(3).replace(/^\d+\.\s*/, ''); continue; }
    const h = line.match(/^### (\S+) · (P\d|후속)\s*(\[[^\]]+\])?\s*· (.+)$/);
    if (h) { flush(); cur = { id: h[1], prio: h[2], flag: (h[3] || '').replace(/[[\]]/g, ''), title: h[4], note: section, steps: [], cat: 'A', group: section,
      hold: /보류/.test(h[3] || ''), decide: false }; continue; }
    if (!cur) continue;
    const s = line.match(/^- \[( |x|결정)\]\s*(?:\d+\.\s*)?(.+)$/);
    if (s) { if (s[1] === '결정') cur.decide = true; cur.steps.push((s[1] === 'x' ? '✓ ' : s[1] === '결정' ? '[결정] ' : '') + s[2].replace(/`/g, '')); }
  }
  flush();
  const rank = { P0: 0, P1: 1, P2: 2, '후속': 3 };
  d.order = d.tasks.slice().sort((a, b) => (a.hold - b.hold) || (rank[a.prio] ?? 9) - (rank[b.prio] ?? 9)).map(t => t.id);
  d.mine = d.tasks.filter(t => t.stage === 'review').map(t => ({ id: t.id, title: `${t.title} — 결정이 필요해요`, stage: 'mine', cat: 'C' }));
  return d;
}

// ---------- 카드 옮기기 (TASKS.md만) ----------
const SECTION = { A: '### A.', B: '### B.', C: '### C.', D: '### D.' };
const STAGE = { plan: '기획', build: '만드는 중', test: '테스트', review: '확인해 주세요', doing: '만드는 중' };
const rowLine = cs => `| ${cs.join(' | ')} |`;
function table(lines, heading) {
  const h = lines.findIndex(l => l.trim().startsWith(heading)); if (h < 0) return null;
  let i = h + 1; while (i < lines.length && !lines[i].trim().startsWith('|')) i++;
  const header = cells(lines[i]); let end = i + 2; while (end < lines.length && lines[end].trim().startsWith('|')) end++;
  return { header, end };
}
export function move(md, id, to, order) {
  const lines = md.split('\n'), prefix = id[0];
  let task;
  const rowAt = lines.findIndex(l => l.trim().startsWith('|') && cells(l)[0] === id);
  if (rowAt >= 0) {
    let k = rowAt; while (k > 0 && lines[k - 1].trim().startsWith('|')) k--;
    const header = cells(lines[k]), cs = cells(lines[rowAt]);
    task = Object.fromEntries(header.map((h, n) => [h, cs[n] || ''])); lines.splice(rowAt, 1);
  } else {
    const at = lines.findIndex(l => l.startsWith(`- ${id} `)); if (at < 0) throw new Error('not_found');
    task = { '#': id, '할 일': lines[at].slice(id.length + 3) }; lines.splice(at, 1);
  }
  const title = task['할 일'];
  if (to === 'done') lines.splice(lines.findIndex(l => l.trim() === '## 완료') + 1, 0, `- ${id} ${title}`);
  else if (STAGE[to] && prefix !== 'C') {
    const t = table(lines, '## 진행 중');
    const v = { '#': id, '할 일': title, '담당': task['담당'] || '나', '상태': STAGE[to], '건드리는 파일': task['건드리는 파일'] || '', '단계': task['단계'] || '' };
    lines.splice(t.end, 0, rowLine(t.header.map(h => v[h] ?? '')));
  } else {
    const t = table(lines, SECTION[prefix] || '### A.');
    const v = { '#': id, '할 일': title, '담당': '', '메모': task['메모'] || '' };
    lines.splice(t.end, 0, rowLine(t.header.map(h => v[h] ?? '')));
  }
  let out = lines.join('\n');
  if (Array.isArray(order) && order.length) {
    const old = (out.match(/## 순서\n([^\n]*)/)?.[1] || '').split('→').map(x => x.trim()).filter(Boolean);
    const merged = [...order.filter(x => /^[A-D]-\d+$/.test(x)), ...old.filter(x => !order.includes(x))];
    out = out.replace(/(## 순서\n)[^\n]*/, `$1${merged.join(' → ')}`);
  }
  return out;
}

// ---------- 에이전트 정보 ----------
async function git(args) { try { return (await run('git', args, { cwd: repo, maxBuffer: 4e6 })).stdout; } catch { return ''; } }
async function taskSource(dir) {
  const base = path.join(agentsDir, dir);
  if (await exists(path.join(base, 'TASKS.md'))) return { file: path.join(base, 'TASKS.md'), kind: 'tasks' };
  if (await exists(path.join(base, 'docs/BACKLOG.md'))) return { file: path.join(base, 'docs/BACKLOG.md'), kind: 'backlog' };
  return null;
}
async function readTasks(dir) {
  const src = await taskSource(dir); if (!src) return null;
  const md = await readFile(src.file, 'utf8');
  const d = src.kind === 'tasks' ? parseTasks(md) : parseBacklog(md);
  d.source = path.relative(path.join(agentsDir, dir), src.file);
  return d;
}
async function summary(dir) {
  const base = path.join(agentsDir, dir), meta = META[dir] || {};
  const readme = await readFile(path.join(base, 'README.md'), 'utf8').catch(() => '');
  const last = (await git(['log', '-1', '--format=%cs%x09%s', '--', `dev_agents/${dir}`])).trim().split('\t');
  const commits = Number((await git(['rev-list', '--count', 'HEAD', '--', `dev_agents/${dir}`])).trim() || 0);
  const fly = (await readFile(path.join(base, 'fly.toml'), 'utf8').catch(() => '')).match(/^app\s*=\s*"([^"]+)"/m)?.[1];
  const t = await readTasks(dir);
  const count = s => t ? t.tasks.filter(x => x.stage === s).length : 0;
  return {
    dir, name: meta.name || readme.match(/^#\s+(.+)$/m)?.[1] || dir, desc: meta.desc || '', owner: meta.owner || '',
    lastDate: last[0] || '', lastMsg: last[1] || '', commits, fly, live: fly ? `https://${fly}.fly.dev` : '', local: meta.local || '',
    hasTasks: !!t, editable: !!t?.editable, source: t?.source || '',
    counts: t ? { todo: count('todo'), doing: count('plan') + count('build') + count('test'), review: count('review'), done: count('done'), mine: t.mine.length } : null,
    nextMine: t?.mine[0]?.title || '',
  };
}
async function detail(dir) {
  const base = path.join(agentsDir, dir), meta = META[dir] || {};
  const s = await summary(dir), tasks = await readTasks(dir);
  const log = (await git(['log', '-12', '--format=%cs%x09%an%x09%s', '--', `dev_agents/${dir}`])).trim().split('\n').filter(Boolean)
    .map(l => { const [date, who, msg] = l.split('\t'); return { date, who, msg }; });
  const top = (await readdir(base).catch(() => [])).filter(f => f.endsWith('.md'));
  const docs = (await readdir(path.join(base, 'docs')).catch(() => [])).filter(f => f.endsWith('.md')).map(f => `docs/${f}`);
  return { ...s, run: meta.run || '', preview: meta.preview || '', repo: `${REPO_URL}/tree/main/dev_agents/${dir}`, docs: [...top, ...docs].slice(0, 30), log, tasks, reviews: await reviews(base) };
}
async function agents() {
  const dirs = (await readdir(agentsDir, { withFileTypes: true })).filter(e => e.isDirectory() && !e.name.startsWith('.')).map(e => e.name);
  const list = await Promise.all(dirs.map(summary));
  return list.sort((a, b) => b.lastDate.localeCompare(a.lastDate));
}
async function aggregateBoard() {
  const list = await agents(), projects = await Promise.all(list.map(a => detail(a.dir)));
  const tasks = projects.flatMap(project => {
    if (!project.tasks) return [];
    const active = project.tasks.tasks || [];
    const mine = (project.tasks.mine || []).map(t => ({ ...t, stage: 'review', who: '사용자 확인' }));
    return [...active, ...mine].map(task => {
      const who = task.who || project.owner || '';
      const assignee = /claude/i.test(who) ? 'Claude' : /codex|gpt/i.test(who) ? 'Codex' : /사용자/.test(who) ? '사용자' : '미지정';
      return { ...task, dir: project.dir, project: project.name, assignee, editable: project.editable,
        hasReview: Boolean(project.reviews?.[task.id]), screenshotCount: project.reviews?.[task.id]?.screenshots?.length || 0 };
    });
  });
  return { projects: projects.map(p => ({ dir:p.dir, name:p.name, local:p.local, preview:p.preview || '' })), tasks };
}

// ---------- HTTP ----------
const send = (res, code, body, type = 'application/json; charset=utf-8') => res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }).end(typeof body === 'string' ? body : JSON.stringify(body));
const body = req => new Promise((ok, fail) => { let s = ''; req.on('data', c => { s += c; if (s.length > 1e5) fail(new Error('big')); }); req.on('end', () => ok(s)); });
const safeDir = async d => /^[a-z0-9-]+$/.test(d || '') && await exists(path.join(agentsDir, d)) ? d : null;

let reviewQueue=Promise.resolve();
createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'), p = url.pathname;
  try {
    if (p === '/' || p === '/index.html') return send(res, 200, await readFile(path.join(here, 'index.html'), 'utf8'), 'text/html; charset=utf-8');
    if (p === '/api/agents') return send(res, 200, await agents());
    if (p === '/api/board') return send(res, 200, await aggregateBoard());
    const shot=p.match(/^\/review-assets\/([a-z0-9-]+)\/(.+)$/);
    if(shot){const d=await safeDir(shot[1]);const asset=d&&await screenshot(path.join(agentsDir,d),decodeURIComponent(shot[2]));if(!asset)return send(res,404,{});res.writeHead(200,{'content-type':asset.type,'cache-control':'no-store','x-content-type-options':'nosniff'});return res.end(asset.data);}
    const rv=p.match(/^\/api\/agents\/([a-z0-9-]+)\/reviews\/([A-D]-\d+)$/);
    if(rv&&req.method==='POST'){
      if(!/^(127\.0\.0\.1|localhost):/.test(req.headers.host||'')||(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`))return send(res,403,{});
      const d=await safeDir(rv[1]);if(!d)return send(res,404,{});const input=JSON.parse(await body(req));const base=path.join(agentsDir,d);
      const work=reviewQueue.then(async()=>{
        const src=await taskSource(d);
        const md=src?.kind==='tasks'?await readFile(src.file,'utf8'):'';
        const board=parseTasks(md);
        if(board.archive?.some(t=>t.id===rv[2]))return {status:409,error:'archived'};
        if(input.action==='complete'){
          const review=await readReview(base,rv[2]);if(!review||review.revision!==input.revision)return {status:409,error:'review_changed'};
          if(!await ready(base,rv[2]))return {status:409,error:'checks_required'};
          if(!src||src.kind!=='tasks'||(d==='cooking'&&rv[2]==='D-5'))return {status:400,error:'not_completable'};
          const task=board.tasks.find(t=>t.id===rv[2]);if(!task)return {status:404,error:'task_missing'};
          if(task.stage!=='done')await writeFile(src.file,move(md,rv[2],'done'));
          return {status:200,value:{done:true}};
        }
        return check(base,rv[2],input);
      });reviewQueue=work.catch(()=>{});const result=await work;return send(res,result.status,result.value||{error:result.error});
    }
    const m = p.match(/^\/api\/agents\/([^/]+)$/);
    if (m) { const d = await safeDir(m[1]); return d ? send(res, 200, await detail(d)) : send(res, 404, {}); }
    const mv = p.match(/^\/api\/agents\/([^/]+)\/move$/);
    if (mv && req.method === 'POST') {
      if (!/^(127\.0\.0\.1|localhost):/.test(req.headers.host || '')) return send(res, 403, {});
      const d = await safeDir(mv[1]); const src = d && await taskSource(d);
      if (!src || src.kind !== 'tasks') return send(res, 400, { error: 'read_only' });
      const { id, to, order } = JSON.parse(await body(req));
      if (!/^[A-D]-\d+$/.test(id) || !['todo', 'plan', 'build', 'test', 'review', 'done'].includes(to)) return send(res, 400, {});
      const md=await readFile(src.file,'utf8');
      if(parseTasks(md).archive?.some(t=>t.id===id))return send(res,409,{error:'archived'});
      if(to==='done'&&!await ready(path.join(agentsDir,d),id))return send(res,409,{error:'checks_required'});
      await writeFile(src.file, move(md, id, to, order));
      return send(res, 204, '');
    }
    send(res, 404, {});
  } catch (e) { send(res, e.message === 'not_found' ? 404 : 500, { error: 'failed' }); }
}).listen(port, '127.0.0.1', () => console.log(`에이전트 할 일 보드 http://127.0.0.1:${port}/`));
