import {createHash} from 'node:crypto';
const cells = line => line.trim().slice(1, -1).split('|').map(c => c.trim());

// ---------- TASKS.md ----------
const KEY = { '기획': 'plan', '만드는 중': 'build', '테스트': 'test', '확인해 주세요': 'review' };
export function parseTasks(md) {
  const d = { tasks: [], mine: [], order: [], decisions: [], wbs: {}, editable: true };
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
      if (h2 === 'WBS' && idOK(r['티켓'])) {
        d.wbs[r['티켓']] = {start:r['시작'], end:r['마감'], owner:r['담당'], priority:r['우선순위'], after:r['선행'].split(/[,\s]+/).filter(Boolean)};
      } else if (h2 === '진행 중') { t.stage = KEY[r['상태']] || 'build'; d.tasks.push(t); }
      else if (h2 === '이전 시안') { t.stage = 'archive'; (d.archive ??= []).push(t); }
      else if (h3.startsWith('C.')) { t.stage = 'mine'; d.mine.push(t); }
      else if (h2 === '할 일') { t.stage = h3!=='작업 대기' && t.who && !/추천/.test(t.who) ? 'build' : 'todo'; d.tasks.push(t); }
      continue;
    }
    if (h2 === '순서' && line) d.order = line.split('→').map(x => x.trim()).filter(Boolean);
    if (h2 === '결정' && line.startsWith('- ')) d.decisions.push(line.slice(2));
    if (h2 === '완료' && line.startsWith('- ')) {
      const m = line.slice(2).match(/^([A-D]-\d+)\s+(.*)$/);
      d.tasks.push({ id: m ? m[1] : '', title: m ? m[2] : line.slice(2), stage: 'done', steps: [], cat: m ? m[1][0] : 'X' });
    }
  }
  const saved = new Map([...md.matchAll(memoryPattern())].map(m => [m[1],JSON.parse(m[2])]));
  for (const t of [...d.tasks,...d.mine]) {
    if(!t.id) continue;
    const old=saved.get(t.id);
    if(old){
      t.note ||= old['메모'] || '';
      t.files ||= old['건드리는 파일'] || '';
      t.who ||= old['담당'] || '';
      if(!t.steps.length)t.steps=(old['단계']||'').split('→').map(s=>s.trim()).filter(Boolean);
    }
    t.plan=d.wbs[t.id]||{owner:(t.who||'').replace(/ 추천$/,''),priority:'보통',start:'',end:'',after:[]};
    t.groupName=groupFor(d,t.id);
    t.version=digest(t);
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
    cur.version = digest(cur);
    delete cur.context;
    d.tasks.push(cur); cur = null; };
  for (const raw of md.split('\n')) {
    const line = raw.trimEnd();
    if (/^## /.test(line)) { flush(); section = line.slice(3).replace(/^\d+\.\s*/, ''); continue; }
    const h = line.match(/^### (\S+) · (P\d|후속)\s*(\[[^\]]+\])?\s*· (.+)$/);
    if (h) { flush(); cur = { id: h[1], prio: h[2], flag: (h[3] || '').replace(/[[\]]/g, ''), title: h[4], note: section, steps: [], cat: 'A', group: section,
      hold: /보류/.test(h[3] || ''), decide: /결정/.test(h[3] || ''), human: /사용자/.test(h[3]||''), context: [] }; continue; }
    if (!cur) continue;
    if (/^- \[사용자\]/.test(line)) cur.human=true;
    if (line && !line.startsWith('- [')) cur.context.push(line);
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

const STAGE = { plan: '기획', build: '만드는 중', test: '테스트', review: '확인해 주세요', doing: '만드는 중' };
const rowLine = cs => `| ${cs.join(' | ')} |`;

const idOK=id=>typeof id==='string' && /^[A-D]-\d+$/.test(id);
const groupPattern=/^-? ?\[티켓 묶음\]\s+(.+?)\s+·\s+(.+)$/;
const memoryPattern=()=>/^<!-- board-save ([A-D]-\d+) (.+) -->$/gm;
const digest=t=>createHash('sha256').update(JSON.stringify(t)).digest('hex').slice(0,24);
export function guard(ok,message='올바르지 않은 요청이에요.',status=400) {
  if(!ok) throw Object.assign(new Error(message),{status});
}
export function ticket(board,id){
  if(board.editable===false){
    const rows=board.tasks.filter(t=>t.id===id && /^[A-Z][A-Z0-9]*(-[A-Z0-9]+)+$/.test(id));
    guard(rows.length===1,'백로그에서 이 카드 하나를 찾을 수 있어야 해요.',409);
    return rows[0];
  }
  const matches=[...board.tasks,...board.mine].filter(t=>t.id===id && idOK(id));
  guard(matches.length===1,'현재 카드 번호를 한 번만 찾을 수 있어야 해요.',409);
  return matches[0];
}
export function checkVersion(t,version) {
  guard(t.version===version,'다른 창에서 바뀐 티켓이에요. 닫고 최신 내용을 다시 열어 주세요.',409);
}
export function dependencies(board,t) {
  return (t.plan?.after||[]).filter(id=>!board.tasks.some(x=>x.id===id && x.stage==='done'));
}
function groupFor(d,id){
  for(const item of d.decisions){
    const m=item.match(groupPattern);
    if(m && m[2].split(/\s+/).includes(id))return m[1];
  }
  return '';
}
function section(lines,title) {
  let i=lines.indexOf(title);
  if(i<0){
    i=lines.length+1;
    lines.push('',title,'');
  }
  let end=i+1;
  while(end<lines.length&&!lines[end].startsWith('## '))end++;
  while(end>i+1 && !lines[end-1].trim())end--;
  return [i,end];
}
function table(lines,title,columns) {
  let [i,end]=section(lines,title);
  if(title==='## 할 일'){
    const todo=lines.indexOf('### 작업 대기',i);
    if(todo<0 || todo>=end){
      lines.splice(end,0,'','### 작업 대기','',rowLine(columns),rowLine(columns.map(()=> '---')),'');
      return {header:columns,end:end+5};
    }
    i=todo;
  }
  i++;
  while(i<end&&!lines[i].startsWith('|'))i++;
  if(i===end){
    lines.splice(end,0,'',rowLine(columns),rowLine(columns.map(()=> '---')),'');
    return {header:columns,end:end+3};
  }
  const header=cells(lines[i]);
  guard(header[0]===columns[0] && lines[i+1]?.startsWith('|'),'표 머리글을 확인해 주세요.',409);
  i+=2;
  while(lines[i]?.startsWith('|'))i++;
  return {header,end:i};
}
const fields=t=>({'#':t.id,'할 일':t.title,'담당':t.who||'','메모':t.note||'','건드리는 파일':t.files||'','단계':t.steps.join(' → ')});
const rowIndex=(lines,id)=>lines.findIndex((l,i)=>l.startsWith('|') && cells(l)[0]===id && headerAt(lines,i)[0]==='#');
function headerAt(lines,i){
  while(i>0 && lines[i-1].startsWith('|'))i--;
  return cells(lines[i]);
}
function writeRow(lines,t,to,existing=-1){
  const value=fields(t);
  value['상태']=STAGE[to]||'';
  let header=[];
  if(to==='done'){
    lines.splice(section(lines,'## 완료')[0]+1,0,'- '+t.id+' '+t.title);
    header=['#','할 일'];
  } else {
    let at=existing;
    if(existing>=0) header=headerAt(lines,existing);
    else {
      const tok=to==='todo'
        ? table(lines,'## 할 일',['#','할 일','담당','메모','건드리는 파일','단계'])
        : table(lines,'## 진행 중',['#','할 일','담당','상태','건드리는 파일','단계']);
      header=tok.header;
      at=tok.end;
    }
    const prev=existing>=0?cells(lines[at]):[];
    lines.splice(at,existing>=0?1:0,rowLine(header.map((h,i)=>value[h]??prev[i]??'')));
  }
  // Some older tables omit notes, scope or steps. Retain just the missing fields across moves.
  const extras=Object.fromEntries(Object.entries(value).filter(([k,v])=>v && k!=='상태' && !header.includes(k)));
  const idx=lines.findIndex(l=>l.startsWith('<!-- board-save '+t.id+' '));
  if(idx>=0)lines.splice(idx,1);
  if(Object.keys(extras).length) {
    const memory=JSON.stringify(extras).replaceAll('<','\\u003c').replaceAll('>','\\u003e');
    lines.push('<!-- board-save '+t.id+' '+memory+' -->','');
  }
}
export function move(md,id,to,order) {
  const d=parseTasks(md), t=ticket(d,id);
  guard(['todo','plan','build','test','review','done'].includes(to));
  guard(!id.startsWith('C') || to==='done','사용자 작업은 직접 완료해 주세요.',409);
  guard(to==='todo'||to==='plan'||!dependencies(d,t).length,'선행 티켓을 먼저 완료해 주세요.',409);
  const lines=md.split('\n');
  if(t.stage!==to){
    const at=t.stage==='done'?lines.findIndex(l=>l.startsWith('- '+id+' ')):rowIndex(lines,id);
    guard(at>=0,'티켓을 찾을 수 없어요.',409);
    lines.splice(at,1);
    if(to!=='todo' && to!=='done') t.who=t.plan.owner||t.who||'나';
    writeRow(lines,t,to);
  }
  if(Array.isArray(order)&&order.length) {
    guard(order.every(idOK));
    const [start]=section(lines,'## 순서');
    const merged=[...new Set([...order,...d.order.filter(idOK)])];
    lines.splice(start+1,d.order.length?1:0,merged.join(' → '));
  }
  return lines.join('\n');
}

function field(value,max=120,required=false) {
  guard(typeof value==='string' && value.trim().length<=max && !/[\x00-\x1f|]/.test(value),'입력 길이와 표 구분 문자(|), 줄바꿈을 확인해 주세요.');
  guard(!required||value.trim(),'필수 항목을 채워 주세요.');
  return value.trim();
}
function date(s) {
  if(s==='')return '';
  guard(typeof s==='string' && /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0,10)===s,'날짜를 확인해 주세요.');
  return s;
}
function changeGroup(lines,id,group) {
  const [from,to]=section(lines,'## 결정');
  let placed=false;
  for(let i=to-1;i>from;i--){
    const m=lines[i].match(groupPattern);
    if(!m)continue;
    const ids=m[2].split(/\s+/).filter(v=>v!==id);
    if(!placed && m[1]===group){ids.push(id);placed=true}
    if(ids.length)lines[i]='- [티켓 묶음] '+m[1]+' · '+ids.join(' ');
    else lines.splice(i,1);
  }
  if(group && !placed)lines.splice(section(lines,'## 결정')[1],0,'- [티켓 묶음] '+group+' · '+id);
}
function validateGraph(d,id,after) {
  const visited=new Set();
  function visit(key,path){
    guard(!path.has(key),'선행 티켓이 서로를 기다리게 돼요. 순서를 바꿔 주세요.',409);
    if(visited.has(key))return;
    const t=ticket(d,key);
    guard(t.stage!=='mine','직접 할 일은 선행 티켓으로 선택할 수 없어요.',409);
    const next=new Set([...path,key]);
    t.plan.after.forEach(x=>visit(x,next));
    visited.add(key);
  }
  after.forEach(key=>visit(key,new Set([id])));
}
export function edit(md,input){
  const d=parseTasks(md);
  const lines=md.split('\n');
  let t;
  if(input.action==='create'){
    const prefix=input.category;
    guard(['A','B','D'].includes(prefix));
    const used=[...md.matchAll(new RegExp('\\b'+prefix+'-(\\d+)\\b','g'))].map(m=>Number(m[1]));
    const id=prefix+'-'+(Math.max(0,...used)+1);
    t={id,stage:'todo',who:'',files:'',note:'',steps:[]};
  } else {
    t=ticket(d,input.id);
    checkVersion(t,input.version);
    guard(!['mine','done'].includes(t.stage),'열린 작업만 편집할 수 있어요.',409);
  }
  const {id}=t;
  const start=date(input.start),end=date(input.end);
  guard(!start || !end || start<=end,'마감일은 시작일 이후로 정해 주세요.');
  const owner=field(input.owner,48),group=field(input.group,72);
  guard(!group.includes(' · '),'묶음 이름에는 가운데점 대신 공백을 써 주세요.');
  guard(['높음','보통','낮음'].includes(input.priority));
  guard(Array.isArray(input.after)&&input.after.every(idOK));
  const after=[...new Set(input.after)];
  validateGraph(d,id,after);
  t.title=field(input.title,500,true);
  guard(Array.isArray(input.steps)&&input.steps.length<=100);
  t.steps=input.steps.map(step=>field(step,4096,true));
  guard(!t.steps.some(step=>step.includes('→')),'단계는 한 줄에 하나씩 적어 주세요.');
  t.note=field(input.note,4096);
  t.files=field(input.files,2048);
  if(t.stage!=='todo' || (t.who && !/추천/.test(t.who)))t.who=owner;
  else t.who=owner?owner+' 추천':'';
  const row=input.action==='create'?-1:rowIndex(lines,id);
  guard(input.action==='create'||row>=0,'편집할 행이 없어요.',409);
  writeRow(lines,t,t.stage,row);
  if((t.groupName||'')!==group)changeGroup(lines,id,group);
  const wbs=table(lines,'## WBS',['티켓','시작','마감','담당','우선순위','선행']);
  const at=lines.findIndex((l,i)=>i>lines.indexOf('## WBS')&&i<wbs.end&&l.startsWith('|')&&cells(l)[0]===id);
  lines.splice(at<0?wbs.end:at,at<0?0:1,rowLine([id,start,end,owner,input.priority,after.join(' ')]));
  const result=lines.join('\n');
  guard(ticket(parseTasks(result),id).stage===t.stage,'저장 후 티켓 상태가 달라져 중단했어요.',409);
  return {md:result,id};
}
