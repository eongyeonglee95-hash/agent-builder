import {reviews, screenshot} from './reviews.mjs';
// 모든 에이전트의 할 일 보드. 127.0.0.1에서만 열린다.
// 할 일 원천: 각 폴더의 TASKS.md (칸반 형식) 또는 둘이서은퇴의 docs/BACKLOG.md (읽기 전용).
// 실행: node tools/taskboard/server.mjs  →  http://127.0.0.1:4176/
import { createServer } from 'node:http';
import { readFile, readdir, stat } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../..');
const agentsDir = path.join(repo, 'dev_agents');
const port = Number(process.env.BOARD_PORT || 4176);
import {hub,stopAll} from './hub.mjs';
import {parseTasks,parseBacklog,move,guard} from './tasks.mjs';
import {randomUUID} from 'node:crypto';
const session=randomUUID();
async function source(dir){
  const cwd=path.join(agentsDir,dir);
  const cmd=async(...args)=>{try{return (await run('git',args,{cwd})).stdout.trim()}catch{return ''}};
  const [remote,branch,head,folder]=await Promise.all([cmd('remote','get-url','origin'),cmd('branch','--show-current'),cmd('rev-parse','HEAD'),cmd('rev-parse','--show-prefix')]);
  const url=remote.match(/^(?:https:\/\/(?:[^/]*@)?github\.com\/|(?:ssh:\/\/)?git@github\.com[:/])([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/i);
  const github=url?'https://github.com/'+url[1]:'';
  const ref=(branch||head).split('/').map(encodeURIComponent).join('/');
  const sub=folder.split('/').map(encodeURIComponent).join('/').replace(/\/$/,'');
  return {github,branch,head,folder:folder||'.',repo:github&&ref?github+'/tree/'+ref+'/'+sub:'',blob:github&&ref?github+'/blob/'+ref+'/'+sub+'/':''};
}

// 폴더마다 사람이 읽는 이름·한 줄 설명·실행 방법. 없는 폴더는 README 첫 줄로 채운다.
const META = {
  cooking: { name: '우리집 한끼', desc: '가족 요리·냉장고 앱', run: 'cd dev_agents/cooking && node prototypes/hankki/preview.mjs --stitch', local: 'http://127.0.0.1:4197/#home', preview: 'http://127.0.0.1:4196/index.html#home' },
  'retire-together': { name: '둘이서은퇴', desc: '부부 연금·현금 리밸런싱 가계 노트', run: 'cd dev_agents/retire-together && sh scripts/dev-web.sh --restart', local: 'http://127.0.0.1:5180/' },
  'english-daily': { name: '하루 한 장', desc: '영어 작문 노트·코치', run: 'cd dev_agents/english-daily && npm run dev', owner: 'Codex' },
  saju: { name: '사주', desc: '2027 신년운세 (다섯 렌즈)', run: '아직 실행할 앱이 없어요 (조사 단계)' },
  tarot: { name: '타로', desc: '2027 신년 타로 (대화형)', run: '아직 실행할 앱이 없어요 (조사 단계)' },
};

const exists = async p => { try { await stat(p); return true; } catch { return false; } };
export {parseTasks,parseBacklog,move};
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
  return { ...s, run: meta.run || '', preview: meta.preview || '', ...await source(dir), hub:await hub(agentsDir,dir).data(), docs: [...top, ...docs].slice(0, 30), log, tasks, reviews: await reviews(base) };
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

process.on('SIGTERM',()=>{stopAll();server.close();setTimeout(()=>process.exit(0),1000).unref()});
process.on('SIGINT',()=>process.emit('SIGTERM'));
const server=createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'), p = url.pathname;
  try {
    guard(['127.0.0.1','localhost'].some(h=>req.headers.host===h+':'+server.address().port),'로컬 주소에서 열어 주세요.',403);
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    if(req.method==='POST'){
      guard((!req.headers.origin||req.headers.origin==='http://'+req.headers.host) && req.headers['content-type']?.startsWith('application/json'),'이 칸반에서 다시 실행해 주세요.',403);
      const match=p.match(/^\/api\/agents\/([a-z0-9-]+)\/(wbs|move|harness|reviews\/([A-D]-\d+))$/);
      guard(match&&await safeDir(match[1]),'프로젝트가 없어요.',404);
      const input=JSON.parse(await body(req));
      const op=match[3]?'review':match[2];
      if(op==='harness'||op==='wbs')guard(req.headers['x-board-session']===session,'새로고침 후 다시 실행해 주세요.',403);
      if(match[3])input.id=match[3];
      const result=await hub(agentsDir,match[1]).write(op,input);
      return send(res,op==='move'?204:200,result);
    }
    guard(req.method==='GET','지원하지 않는 요청이에요.',405);
    if(p==='/photo-review/'){
      res.setHeader('Content-Security-Policy',"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'");
      return send(res,200,await readFile(path.join(agentsDir,'cooking/docs/home-photos/compare-b64.html'),'utf8'),'text/html; charset=utf-8');
    }
    const patch=p.match(/^\/api\/agents\/([a-z0-9-]+)\/patch\/([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+)$/);
    if(patch&&await safeDir(patch[1])){
      guard(req.headers['x-board-session']===session,'세션을 확인해 주세요.',403);
      return send(res,200,{patch:await hub(agentsDir,patch[1]).patch(patch[2],url.searchParams.get('key'))});
    }
    if(p==='/desk.css'||p==='/desk.js')return send(res,200,await readFile(path.join(here,p.slice(1)),'utf8'),(p.endsWith('css')?'text/css':'text/javascript')+'; charset=utf-8');
    if (p === '/' || p === '/index.html') return send(res, 200, (await readFile(path.join(here, 'index.html'), 'utf8')).replace('BOARD_SESSION',session), 'text/html; charset=utf-8');
    if (p === '/harness') return res.writeHead(302, {location:'/harness/'}).end();
    if (p === '/harness/' || p === '/harness/demo.json') {
      // Load the read-only simulator only when opened, independently of the board.
      const {servePreview} = await import('../harness/preview-handler.mjs');
      return servePreview(req, res, p.slice('/harness'.length));
    }
    if (p === '/api/agents') return send(res, 200, await agents());
    if (p === '/api/board') return send(res, 200, await aggregateBoard());
    const shot=p.match(/^\/review-assets\/([a-z0-9-]+)\/(.+)$/);
    if(shot){const d=await safeDir(shot[1]);const asset=d&&await screenshot(path.join(agentsDir,d),decodeURIComponent(shot[2]));if(!asset)return send(res,404,{});res.writeHead(200,{'content-type':asset.type,'cache-control':'no-store','x-content-type-options':'nosniff'});return res.end(asset.data);}
    const m = p.match(/^\/api\/agents\/([^/]+)$/);
    if (m) { const d = await safeDir(m[1]); return d ? send(res, 200, await detail(d)) : send(res, 404, {}); }
    send(res, 404, {});
  } catch (e) { send(res,e.status||500,{error:e.status?e.message:'요청을 처리하지 못했어요.'}); }
}).listen(port, '127.0.0.1', () => console.log(`에이전트 할 일 보드 http://127.0.0.1:${server.address().port}/`));
