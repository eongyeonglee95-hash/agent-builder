import path from 'node:path';
import {homedir} from 'node:os';
import {createHash,randomUUID} from 'node:crypto';
import {mkdir,readFile,writeFile,unlink,realpath} from 'node:fs/promises';
import {readFileSync,renameSync} from 'node:fs';
import {parseTasks,parseBacklog,move,edit,guard,ticket,checkVersion,dependencies} from './tasks.mjs';
import {check,ready,readReview} from './reviews.mjs';
import {contract,preflight,execute,readPatch,applyPatch,overlaps} from '../harness/live.mjs';

const queued=new Map();
const running=new Map();
const active=['building','checking','reviewing','retry','starting','stopping'];
const locked=r=>r&&[...active,'queued','verified'].includes(r.state);
const instance=randomUUID();
const read=async(file,fallback)=>{try{return await readFile(file,'utf8')}catch(e){if(e.code==='ENOENT')return fallback;throw e}};
async function save(file,before,after) {
  const tmp=file+'.'+randomUUID()+'.tmp';
  try{
    await writeFile(tmp,after,{flag:'wx',mode:before===undefined?0o600:0o644});
    let current;
    try{current=readFileSync(file,'utf8')}catch(e){if(e.code!=='ENOENT')throw e}
    guard(current===before,'다른 세션이 원본을 바꿨어요. 다시 열어 주세요.',409);
    renameSync(tmp,file);
  }finally{await unlink(tmp).catch(()=>{})}
}
function transaction(root,fn) {
  const next=(queued.get(root)||Promise.resolve()).then(fn);
  queued.set(root,next.catch(()=>{}));
  return next;
}
const blank=()=>({paused:false,jobs:{},log:[]});
function log(s,r,state,extra={}){
  Object.assign(r,extra,{state,time:new Date().toISOString()});
  s.log.unshift({id:r.id,title:r.title,state,time:r.time,attempt:r.attempt||0,reason:extra.reason||extra.feedback||''});
  s.log=s.log.slice(0,150);
}
function alive(pid){
  if(!Number.isInteger(pid)||pid<=0)return false;
  try{process.kill(pid,0);return true}catch{return false}
}
function parseLocal(raw){
  const s=raw?JSON.parse(raw):blank();
  for(const r of Object.values(s.jobs))if(active.includes(r.state)&&r.instance!==instance&&!alive(r.pid))
    log(s,r,'failed',{reason:'서버가 재시작됐어요. 이전 작업을 확인한 뒤 새로 요청해 주세요.'});
  return s;
}
let qaTail=Promise.resolve();
async function waitQA(){
  const prev=qaTail;
  let release;
  qaTail=new Promise(resolve=>{release=resolve});
  await prev;
  return release;
}
function start(root,local,project,job) {
  const controller=new AbortController();
  running.set(job.key,controller);
  const file=path.join(local,'state.json');
  const update=(state,extra)=>transaction(root,async()=>{
    const before=await read(file);
    const s=parseLocal(before);
    const r=s.jobs[job.id];
    guard(r?.key===job.key,'실행 번호가 바뀌었어요.',409);
    if(state!=='cancelled')controller.signal.throwIfAborted();
    log(s,r,state,extra);
    await save(file,before,JSON.stringify(s));
  });
  const timer=setTimeout(()=>controller.abort('timeout'),30*60*1000);
  const signal=controller.signal;
  execute({project,root,dir:path.join(local,job.key),request:structuredClone(job),update,signal,waitQA})
    .catch(e=>signal.reason==='cancel'?update('cancelled',{}):
      update('failed',{reason:signal.aborted?'실행 한도 30분에 도달했어요.':e.status?e.message:
        e.code==='ENOENT'?'Codex CLI 또는 실행 파일을 찾지 못했어요.':'격리 폴더와 CLI 응답을 확인해 주세요.'}))
    .catch(e=>console.error('작업 상태 저장 실패',project,job.id,e.code))
    .finally(()=>{running.delete(job.key);clearTimeout(timer)});
}
export function stopAll(){
  for(const c of running.values())c.abort('exit');
}
export function hub(agentsDir,project){
  const root=path.join(agentsDir,project);
  const name=createHash('sha256').update(agentsDir).digest('hex').slice(0,16);
  const local=path.join(homedir(),'.local','state','taskboard',name,project);
  const state=path.join(local,'state.json');
  const retirement=project==='retire-together';
  const direct=retirement||project==='cooking';
  const file=path.join(root,retirement?'docs/BACKLOG.md':'TASKS.md');
  return {
    async data(){
      const s=parseLocal(await read(state));
      const plan=JSON.parse(await read(path.join(root,'harness.plan.json'),'null'));
      const presets={};
      if(plan?.project===project)for(const j of plan.jobs||[])presets[j.id]={files:j.writes,goal:j.check,role:j.role};
      return {...s,presets,direct};
    },
    async patch(id,key){
      const r=parseLocal(await read(state)).jobs[id];
      guard(r?.state==='verified' && r.key===key,'변경이 바뀌었어요.',409);
      return readPatch(path.join(local,r.key),r);
    },
    write:(op,input)=>transaction(root,async()=>{
      guard(await realpath(root)===root,'프로젝트 폴더를 확인해 주세요.',403);
      if(retirement)guard(op==='harness','둘이서은퇴의 원본은 백로그에서 관리해요.',403);
      const before=await read(file);
      guard(before!==undefined || (op==='wbs'&&input.action==='create'&&
        await read(path.join(root,'docs','BACKLOG.md'))===undefined),'이 프로젝트는 원본에서 관리해요.',403);
      if(before!==undefined)guard(await realpath(file)===file,'연결된 원본은 편집할 수 없어요.',403);
      let md=before??'# '+project+'\n\n## 진행 중\n\n| # | 할 일 | 담당 | 상태 | 건드리는 파일 | 단계 |\n|---|---|---|---|---|---|\n\n## 할 일\n\n## 순서\n\n## 결정\n\n## 완료\n';
      const board=retirement?parseBacklog(md):parseTasks(md);
      const raw=await read(state);
      const s=parseLocal(raw);
      const {id,action}=input;
      const r=s.jobs[id];
      let launch=null,result={};
      const unlocked=()=>guard(!locked(r),'하네스 요청을 먼저 취소하거나 검수 결과를 반영해 주세요.',409);
      const complete=async t=>{
        unlocked();
        guard(!(project==='cooking'&&id==='D-5'),'계속 관리하는 티켓이에요.',409);
        const report=await readReview(root,id);
        guard(t.stage==='review'||t.stage==='mine'||t.stage==='done','내 확인 단계에서 완료해 주세요.',409);
        guard(!report||t.stage==='review'||t.stage==='done','확인 단계에서 완료해 주세요.',409);
        guard(!report||r?.state!=='applied'||report.revision!==r.previousReview,'변경 후 새 검수 자료가 필요해요.',409);
        guard(await ready(root,id),'확인 항목을 먼저 체크해 주세요.',409);
        md=move(md,id,'done');
        if(r&&r.state!=='cancelled'&&r.state!=='done')log(s,r,'done');
      };
      if(op==='wbs'){
        guard(['create','edit'].includes(action));
        if(action==='edit')unlocked();
        const changed=edit(md,input);
        md=changed.md;
        result={id:changed.id};
      }else if(op==='review'){
        guard(!board.archive?.some(t=>t.id===id),'이전 시안은 바꿀 수 없어요.',409);
        const t=ticket(board,id);
        if(action==='complete'){
          const report=await readReview(root,id);
          guard(report&&report.revision===input.revision,'검수 버전이 바뀌었어요.',409);
          await complete(t);
          result={done:true};
        }else{
          guard(t.stage!=='done' && !locked(r),'이미 마쳤거나 변경 중인 작업이에요.',409);
          const response=await check(root,id,input);
          guard(response.status===200,'검수 버전과 확인 항목을 다시 살펴보세요.',response.status);
          return response.value;
        }
      }else if(op==='move'){
        unlocked();
        const t=ticket(board,id);
        if(input.version!==undefined)checkVersion(t,input.version);
        if(input.to==='done')await complete(t);
        else md=move(md,id,input.to,input.order);
      }else if(op==='harness'){
        if(action==='pause'||action==='resume'){
          s.paused=action==='pause';
          log(s,{id:'',title:project},action);
        }else{
          const t=ticket(board,id);
          guard(!['done','mine'].includes(t.stage)&&!(project==='cooking'&&id==='D-5'),'이 티켓은 직접 관리해 주세요.',409);
          const immediate=action==='run';
          if(action==='request'||immediate){
            guard(!immediate||direct,'바로 실행할 수 없는 프로젝트예요.',403);
            guard(!retirement||immediate,'둘이서은퇴는 한 번에 하나씩 요청해 주세요.',403);
            unlocked();
            checkVersion(t,input.version);
            guard(!t.hold&&!t.decide&&!t.human,'직접 확인하거나 보류한 작업이에요.',409);
            guard(typeof input.goal==='string'&&input.goal.trim()&&input.goal.length<=2000,'완료 조건을 적어 주세요.');
            const preset=JSON.parse(await read(path.join(root,'harness.plan.json'),'null'))?.jobs?.find(x=>x.id===id);
            guard(preset?.role!=='human' && t.plan?.owner!=='사용자','사용자가 직접 맡은 일이에요.',409);
            if(immediate)guard((r?.key||'')===(input.key||''),'이미 처리한 요청이에요. 새로고침해 주세요.',409);
            const j={id,key:randomUUID(),version:t.version,title:t.title,goal:input.goal.trim(),files:input.files,
              note:t.note,steps:t.steps,role:input.role,previousReview:(await readReview(root,id))?.revision||''};
            contract(project,j);
            s.jobs[id]=j;
            log(s,j,'queued');
          }
          if(action!=='request'){
            const r=s.jobs[id];
            guard(r&&(immediate||r.key===input.key),'요청이 바뀌었어요. 다시 열어 주세요.',409);
            if(action==='cancel'){
              guard(locked(r)||r.state==='failed','이미 처리된 작업이에요.',409);
              const control=running.get(r.key);
              guard(!active.includes(r.state)||control,'실행을 시작한 칸반에서 중지해 주세요.',409);
              if(control && active.includes(r.state)){log(s,r,'stopping');control.abort('cancel')}
              else log(s,r,'cancelled');
            }else{
              guard(!s.paused,'이 프로젝트의 실행이 일시 정지됐어요.',409);
              checkVersion(t,r.version);
              guard(!dependencies(board,t).length,'선행 작업이 끝날 때까지 기다려 주세요.',409);
              guard((await readReview(root,id))?.revision===(r.previousReview||undefined),'검수 자료가 바뀌었어요. 다시 요청해 주세요.',409);
              if(action==='start'||immediate){
                guard(r.state==='queued' && [1,2,3].includes(input.attempts),'요청과 시도 횟수를 확인해 주세요.',409);
                contract(project,r);
                for(const other of Object.values(s.jobs)){
                  if(other===r||!(active.includes(other.state)||other.state==='verified'))continue;
                  guard(!retirement,'둘이서은퇴는 한 번에 한 건만 실행해요. '+other.id+' 작업을 먼저 확인해 주세요.',409);
                  guard(!overlaps(r.files,other.files),'같은 파일을 '+other.id+'에서 사용 중이에요.',409);
                  guard(other.state==='verified'||other.role!==r.role,'같은 담당이 '+other.id+'을 진행하고 있어요.',409);
                }
                const base=await preflight(root,r);
                guard(base===input.head,'기준 커밋이 바뀌었어요. 창을 닫고 다시 확인해 주세요.',409);
                guard(await read(file)===before,'원본이 바뀌었어요. 카드를 다시 열어 주세요.',409);
                log(s,r,'starting',{instance,pid:process.pid,base,attempts:input.attempts});
                launch=r;
              } else if(action==='apply'){
                guard(r.state==='verified' && input.patchHash===r.patchHash,'검수한 변경을 다시 열어 주세요.',409);
                if(!retirement)md=move(md,id,'review');
                guard(await read(file)===before,'원본이 바뀌었어요.',409);
                await applyPatch(root,path.join(local,r.key),r);
                log(s,r,'applied');
              }else guard(false);
            }
          }
        }
      }else guard(false);
      if(md!==before)await save(file,before,md);
      if(JSON.stringify(s)!==(raw??JSON.stringify(blank()))){
        await mkdir(local,{recursive:true,mode:0o700});
        await save(state,raw,JSON.stringify(s));
      }
      if(launch)start(root,local,project,launch);
      return result;
    })
  };
}
