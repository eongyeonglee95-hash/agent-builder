// Loaded before the existing board script. All project-specific UI state is keyed by directory.
const runLabels={queued:'요청 대기',starting:'준비 중',building:'개발 중',checking:'검수 대기',reviewing:'검수 중',
  retry:'다시 검사',verified:'적용 대기',applied:'내 확인',failed:'중단됨',stopping:'중지 중',cancelled:'취소됨',done:'완료',pause:'실행 일시 정지',resume:'실행 재개'};
const liveStates=['starting','building','checking','reviewing','retry','stopping'];
const isLive=r=>r&&liveStates.includes(r.state);
const pinned=r=>isLive(r)||['queued','verified'].includes(r?.state);
const deskStates=new Map();
const dayKorea=()=>new Date(Date.now()+9*36e5).toISOString().slice(0,10);
const addDay=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);
const dayNum=d=>new Date(d).getUTCDay();
const shortDay=s=>s?Number(s.slice(5,7))+'/'+Number(s.slice(8)):'';
const currentJob=(a,t)=>a.hub.jobs[t.id];
const waitFor=(a,t)=>(t.plan?.after||[]).filter(id=>!a.tasks.tasks.some(x=>x.id===id&&x.stage==='done'));
const taskName=t=>t.title.replace(/^\d{1,2}\/\d{1,2}(?:~(?:\d{1,2}\/)?\d{1,2})?\s*·\s*/,'');
const stamp=s=>new Date(s).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
function stateFor(a) {
  if(!deskStates.has(a.dir))deskStates.set(a.dir,{first:addDay(today,-1),filter:'all',q:'',fold:new Set(),showDone:true});
  return deskStates.get(a.dir);
}
function dateRange(t){
  const {start,end}=t.plan||{};
  if(!start&&!end)return t.title.match(/^(\d{1,2}\/\d{1,2}(?:~(?:\d{1,2}\/)?\d{1,2})?)\s*·/)?.[1]||'';
  if(start===end)return shortDay(start);
  if(!end)return shortDay(start)+' 시작';
  if(!start)return shortDay(end)+' 마감';
  return shortDay(start)+'–'+(start.slice(0,7)===end.slice(0,7)?Number(end.slice(8)):shortDay(end));
}
function ticketStatus(t,a){
  const r=currentJob(a,t),review=a.reviews?.[t.id];
  const checked=review?.checks?.length&&review.checks.every(c=>review.checked?.[c.id] && (review.format!=='answer-list'||review.feedback?.[c.id]?.reason));
  const waiting=waitFor(a,t).length;
  if(t.stage==='done')return {state:'done',label:'완료'};
  if(pinned(r)||r?.state==='failed')return {
    state:isLive(r)?'build':r.state==='failed'?'fix':'review',
    label:r.state==='queued'&&waiting?'선행 대기':runLabels[r.state]};
  const state=review?.blocked?'fix':t.hold?'hold':needsReview(t)?(checked?'checked':'review'):waiting?'waiting':t.stage;
  const label={fix:'수정 필요',hold:'보류',checked:'완료 대기',review:'내 확인',todo:'예정',test:'테스트',plan:'기획',build:'진행 중',waiting:'선행 대기'}[state]||'예정';
  return {state,label};
}
function projectMark(a){
  const i=['cooking','app-stories','english-daily','retire-together','saju','swallow-stories','tarot'].indexOf(a.dir);
  return `<span class="project-mark tone-${i}" aria-hidden="true">${esc(a.name[0])}</span>`;
}
function originHTML(a) {
  const path=a.folder+(a.source||'');
  return `<details class="source"><summary>${a.github?'GitHub':'로컬'}<span> · ${esc(a.branch||a.head.slice(0,7)||'폴더')}</span></summary>
    <div class="source-menu">
      <div class="mobile-links">${[[a.live,'운영 앱'],[a.local,'개발기'],[a.preview,'목업']].filter(([url])=>url).map(([url,name])=>`<a href="${esc(url)}" target="_blank" rel="noopener">${name} ↗</a>`).join('')}<a href="#/board">전체 칸반</a></div>
      <small>${a.github?'GitHub · origin':'저장소 미연결'}</small>
      ${a.repo?`<a target="_blank" rel="noopener" href="${esc(a.repo)}">${esc(a.github.split('github.com/')[1])} ↗</a>`:''}
      <span>${esc(a.branch||'커밋')} · ${esc(a.head.slice(0,8))}</span>
      <small>이 맥의 티켓 원본</small><code>${esc(path)}</code>
      ${!a.source?'첫 저장 때 TASKS.md가 생겨요.':''}
      <a href="#/agent/${esc(a.dir)}?tab=info">개발 정보 보기 →</a>
    </div></details>`;
}
function deskTabs(a){
  const n=Object.values(a.hub.jobs).filter(j=>pinned(j)||j.state==='failed').length;
  return `<nav class="work-views" aria-label="보기 방식">${[['kanban','보드'],['tickets','티켓'],['wbs','WBS'],['harness','하네스'],['summary','요약']].map(([k,name])=>
    `<a href="${homeLink(a.dir,k)}" aria-current="${route().view===k?'page':'false'}">${icon(k)}${name}${k==='harness'&&n?`<span>${n}</span>`:''}</a>`).join('')}<a class="full-project" href="${projectBoard(a.dir)}" aria-label="단계별 보기">${icon('external')}<span>전체 작업</span></a></nav>`;
}
const btn=(action,label,id='',primary=false,disabled=false)=>`<button type="button" data-do="${action}" data-ticket="${esc(id)}" class="act${primary?' primary':''}" ${disabled?'disabled':''}>${label}</button>`;
function eligible(a,t) {
  return (a.tasks?.editable||a.hub.direct) && !t.hold&&!t.decide&&!t.human && !['done','mine','archive'].includes(t.stage) && !(a.dir==='cooking'&&t.id==='D-5') &&
    t.plan?.owner!=='사용자' && a.hub.presets[t.id]?.role!=='human';
}
function recommended(a,all) {
  const order=a.tasks.order||[];
  const score=t=>({높음:0,보통:1,낮음:2}[t.plan?.priority]??({P0:0,P1:1,P2:2}[t.prio]??1));
  const rank=t=>order.includes(t.id)?order.indexOf(t.id):999;
  return all.filter(t=>(t.stage==='todo'||(a.hub.direct&&t.stage==='build'&&a.hub.presets[t.id])) &&
    !waitFor(a,t).length && !pinned(currentJob(a,t)) && !['applied','failed'].includes(currentJob(a,t)?.state) && eligible(a,t))
    .sort((x,y)=>score(x)-score(y)||(x.plan?.end||'9999').localeCompare(y.plan?.end||'9999')||rank(x)-rank(y))[0];
}
function nextPanel(a,all){
  const jobs=Object.values(a.hub.jobs).filter(r=>pinned(r)||r.state==='failed'||r.state==='applied');
  if(jobs.length){
    const r=jobs.sort((x,y)=>y.time.localeCompare(x.time))[0];
    return `<a class="next-up" href="${homeLink(a.dir,'harness')}"><span>하네스 · ${jobs.length}건</span>
      <strong>${esc(r.id+'  '+taskName(r))}</strong><b>${runLabels[r.state]} →</b></a>`;
  }
  const t=recommended(a,all);
  if(!t)return '';
  return `<div class="next-up"><span>${t.plan?.end===today?'오늘 마감':'다음 작업'}</span>
    <button data-open="${esc(t.id)}"><small>${esc(t.id)}</small> ${plain(taskName(t))}</button>
    ${a.hub.direct?`<button class="act" data-open="${esc(t.id)}">요청 보기</button>`:btn('request','개발 요청',t.id)}</div>`;
}
function bar(t,days){
  const start=t.plan?.start||t.plan?.end,end=t.plan?.end||t.plan?.start;
  const indices=days.map((d,i)=>d>=start&&d<=end?i:-1).filter(i=>i>=0);
  const dates=days.map((d,i)=>`<i style="grid-column:${i+1}" class="${d===today?'current-day':[6,0].includes(dayNum(d))?'weekend':''}"></i>`).join('');
  const track=indices.length?`<span class="duration ${t.stage==='done'?'ended':end<today?'late':t.stage==='todo'?'planned':'ongoing'}"
    style="grid-column:${indices[0]+1}/${indices.at(-1)+2}"></span>`:
    `<span class="no-date">${start?start>days.at(-1)?'다음 기간 →':'← 지난 기간':'일정 미정'}</span>`;
  return `<div class="calendar" aria-hidden="true">${dates}${track}</div>`;
}
function wbsRow(a,t,days){
  const {owner,after=[],priority,end}=t.plan||{};
  const {ok,n}=progress(t),done=t.stage==='done',status=ticketStatus(t,a);
  const rate=done?100:n?Math.round(ok*100/n):0;
  const due=end&&end<today&&!done;
  const schedule=(t.plan?.start||t.plan?.end);
  const canEdit=!!t.plan&&!done&&t.stage!=='mine'&&!pinned(currentJob(a,t));
  const edit=canEdit?`data-do="edit" data-ticket="${esc(t.id)}"`:`data-open="${esc(t.id)}"`;
  return `<div class="line-wbs" data-match="${esc([t.id,t.title,t.groupName,owner,t.who,...after].join(' ').toLowerCase())}">
    <button type="button" class="task-wbs" data-open="${esc(t.id)}">
      <small>${esc(t.id)} ${priority==='높음'?'<b class="priority">높음</b>':''}<span class="ticket-status" data-state="${status.state}">${status.label}</span></small>
      <span>${plain(taskName(t))}</span></button>
    <button type="button" class="assign" ${edit} aria-label="${esc(t.id)} ${canEdit?'일정 편집':'상세 보기'}">
      <span>${esc(owner||t.who||(t.stage==='mine'?'사용자':'미정'))}</span>
      <small class="${due?'overdue':''}">${due?'지연 · ':''}${esc(dateRange(t)||'일정 미정')}</small>
      ${after.length?`<small>선행 ${esc(after.join(', '))}</small>`:''}</button>
    <span class="progress-wbs"><span>${done?'완료':n?ok+' / '+n:'—'}</span><meter min="0" max="100" value="${rate}" aria-label="단계 진행률"></meter></span>
    <button type="button" class="bar" ${edit} aria-label="${esc(t.id)} ${esc(schedule?dateRange(t):'날짜 지정')}">${bar(t,days)}</button>
  </div>`;
}
function wbsView(a,all){
  const s=stateFor(a);
  const finished=a.tasks.tasks.filter(t=>t.stage==='done'&&(t.groupName||a.tasks.wbs?.[t.id]));
  const items=[...all,...(s.showDone?finished:[])];
  const days=Array.from({length:14},(_,i)=>addDay(s.first,i));
  const groups=ticketGroups(a.tasks,items);
  const filter=t=>({all:true,planned:!!(t.plan?.start||t.plan?.end),waiting:!!waitFor(a,t).length,
    late:!!t.plan?.end&&t.plan.end<today&&t.stage!=='done',mine:needsReview(t)})[s.filter];
  return `<div class="plan-tools">
    <input id="find-ticket" type="search" placeholder="티켓 검색" aria-label="티켓 검색" value="${esc(s.q)}">
    <select id="wbs-filter" aria-label="WBS 필터">${[['all','전체 일정'],['planned','날짜 지정'],['waiting','선행 대기'],['late','마감 지남'],['mine','내 확인']].map(([k,label])=>`<option value="${k}" ${s.filter===k?'selected':''}>${label}</option>`).join('')}</select>
    ${finished.length?`<label class="only-mine"><input type="checkbox" id="include-done" ${s.showDone?'checked':''}>완료 포함</label>`:''}
    <div class="pager"><strong>${days[0].slice(0,4)}. ${shortDay(days[0])} – ${shortDay(days.at(-1))}</strong>
      <button data-do="back" aria-label="이전 2주">‹</button><button data-do="today">오늘</button><button data-do="next" aria-label="다음 2주">›</button></div>
  </div>
  <section class="gantt">
    <div class="line-wbs heading-wbs"><span>작업</span><span>담당 · 기간</span><span>세부 단계</span>
      <div class="calendar">${days.map(d=>`<span class="${d===today?'current-day':''}">${'일월화수목금토'[dayNum(d)]}<b>${Number(d.slice(8))}</b></span>`).join('')}</div></div>
    ${groups.map(g=>{
      const rows=g.rows.filter(filter);
      return rows.length?`<details class="schedule" data-wgroup="${esc(g.name)}" ${s.fold.has(g.name)&&!s.q?'':'open'}>
        <summary><span>${g.number}</span> ${esc(g.name)}<small>완료 ${g.rows.filter(t=>t.stage==='done').length} / ${g.rows.length}</small></summary>
        ${rows.map(t=>wbsRow(a,t,days)).join('')}</details>`:'';
    }).join('')}
    <p class="focus-empty" id="no-match" hidden>필터에 맞는 티켓이 없어요.</p>
  </section>
  <p class="desk-caption">${a.tasks.editable?'담당이나 일정 막대를 누르면 편집할 수 있어요. 숫자는 마친 단계 수예요.':'이 프로젝트의 일정은 원본 백로그에서 관리해요.'}</p>`;
}
function syncDesk(){
  filterCanvas();
  if(!$('#find-ticket'))return;
  const q=$('#find-ticket').value.toLowerCase().trim();
  let found=false;
  for(const g of document.querySelectorAll('.schedule')){
    for(const row of g.querySelectorAll('.line-wbs'))row.hidden=!row.dataset.match.includes(q);
    g.hidden=!g.querySelector('.line-wbs:not([hidden])');
    if(!g.hidden){found=true;if(q)g.open=true}
  }
  $('#no-match').hidden=found;
}


function readyScope(a,t){
  if(!a.hub.direct||!eligible(a,t)||needsReview(t)||currentJob(a,t)?.state==='applied')return;
  const preset=a.hub.presets[t.id];
  if(preset?.goal&&preset.files?.length)return preset;
  const files=(t.files||'').split(/[\s,·]+/).filter(Boolean);
  const goal=(t.steps||[]).filter(s=>!s.startsWith('✓')).join('\n');
  if(goal&&goal.length<=2000&&files.length&&files.every(v=>/^[\w/-]+\.(?:[cm]?[jt]sx?|css|html|md|py|json|txt)$/.test(v)))
    return {files,goal,role:t.cat==='B'?'ui':'data'};
}
function launchControls(a,t){
  const scope=readyScope(a,t);
  const busy=a.dir==='retire-together'&&Object.values(a.hub.jobs).find(j=>j.id!==t.id&&pinned(j));
  const lock=a.hub.paused?'새 실행 일시 정지':waitFor(a,t).length?'선행 작업 완료 후 요청 가능':busy?busy.id+' 확인 후 요청 가능':'';
  if(lock)return `<small class="request-note">${esc(lock)}</small>`;
  if(!scope)return btn('request',needsReview(t)?'수정 요청':'개발 요청',t.id,true);
  return btn('run','개발 요청',t.id,true)+btn('request','범위 조정',t.id)+
    '<small class="request-note">누르면 개발과 검수를 시작해요. Codex 사용량이 차감돼요.</small>';
}
async function runDirect(a,t,button){
  const scope=readyScope(a,t);
  if(!scope||button.disabled)return;
  button.disabled=true;
  try{
    await sendAction(a.dir,'harness',{...scope,id:t.id,key:currentJob(a,t)?.key,action:'run',version:t.version,head:a.head,attempts:2});
    if(cache.cur?.dir!==a.dir)return;
    closeDrawer();
    toast('개발을 시작했어요');
    if(route().view!=='harness')location.hash=homeLink(a.dir,'harness');
    else await load(true);
  }catch(e){button.disabled=false;toast(e.message||'실행을 시작하지 못했어요.')}
}
function runBox(a,t,r,compact=false){
  const wait=waitFor(a,t);
  const stopped=a.hub.paused;
  const old=r.version!==t.version;
  const start=r.state==='queued';
  const verified=r.state==='verified';
  let reason=r.reason||'';
  if(start||verified)reason=old?'티켓이 바뀌었어요. 취소 후 다시 요청해 주세요.':wait.length?'먼저 완료할 일 · '+wait.join(', '):stopped?'실행을 일시 정지했어요.':'';
  return `<div class="run-box">
    <div class="run-meta">${esc(r.id)} · ${r.role==='ui'?'화면':'기능'} ${r.attempt?' · '+r.attempt+'회차':''}
      <b>${runLabels[r.state]}</b></div>
    ${compact?'':`<button class="run-title" data-open="${esc(t.id)}">${plain(taskName(t))}</button>`}
    <p>${esc(r.goal)}</p>
    ${reason?`<p class="overdue">${esc(reason)}</p>`:''}
    <details><summary>수정 범위${r.developer?'와 검사 결과':''}</summary>
      <code>${esc(r.files.join(' · '))}</code>
      ${r.base?`<p>기준 커밋 ${esc(r.base.slice(0,8))}</p>`:''}
      ${r.developer?`<p>개발 · ${esc(r.developer)}</p>`:''}
      ${r.reviewer?`<p>독립 검수 · ${esc(r.reviewer)}</p>`:''}
    </details>
    <div class="desk-actions">
      ${start?btn('start','실행 설정',t.id,true,!!reason):''}
      ${verified?btn('apply','변경 비교',t.id,true):''}
      ${r.state==='applied'&&!compact?`<button class="act primary" data-open="${esc(t.id)}">결과 확인</button>`:''}
      ${r.state==='failed'?btn('request','다시 요청',t.id,true):''}
      ${pinned(r)||r.state==='failed'?btn('cancel',isLive(r)?'실행 중지':verified?'반영 안 함':'요청 취소',t.id,false,r.state==='stopping'):''}
    </div></div>`;
}
function harnessView(a,all){
  const {paused,log,jobs}=a.hub;
  const todo=recommended(a,all);
  const list=Object.values(jobs).filter(r=>!['cancelled','done'].includes(r.state));
  const lanes=[['대기','todo',['queued']],['개발','build',['starting','building','retry']],['검수','test',['checking','reviewing']],['내 확인','review',['verified','applied']],['완료','done',['done']]];
  const flow=lanes.map(([label,stage,states])=>{
    const tasks=Object.values(jobs).filter(r=>states.includes(r.state));
    return `<div class="flow-cell ${tasks.length?'populated':''}"><span><i class="circle ${stage}"></i>${label}</span><b>${tasks.length}</b></div>`;
  }).join('');
  const ordered=[...list].sort((x,y)=>Number(isLive(y))-Number(isLive(x))||y.time.localeCompare(x.time));
  const unlinked=all.filter(t=>['build','test'].includes(t.stage)&&!pinned(jobs[t.id]));
  const demo=a.dir==='cooking'?`<details class="lower-demo"><summary>작동 예시 · 시뮬레이션</summary><p>실제 티켓은 바뀌지 않아요.</p>
    <a class="sim-link" href="/harness/" target="_blank" rel="noopener">네 가지 예시 보기 ↗</a></details>`:'';
  if(!a.tasks.editable&&!a.hub.direct)return `<section class="run-box"><h3>단일 세션으로 관리해요</h3><p>${esc(a.name)}의 작업 원본은 ${esc(a.source)}예요. 여기서는 일정과 진행 상태를 볼 수 있어요.</p>
    <a href="${homeLink(a.dir,'wbs')}">WBS 보기 →</a></section>`;
  return `<div class="run-head"><h2>${paused?'새 실행 일시 정지':'개발 요청'}</h2>
    ${a.source?btn(paused?'resume':'pause',paused?'실행 재개':'새 실행 일시 정지'):''}</div>
    <div class="flow" aria-label="하네스에서 처리하는 요청">${flow}</div>
    ${paused?'<p class="desk-caption">진행 중인 작업은 계속돼요. 개별 실행은 아래에서 중지할 수 있어요.</p>':''}
    ${ordered.map(r=>{
      const t=a.tasks.tasks.find(t=>t.id===r.id);
      return t?runBox(a,t,r):`<p>${esc(r.id)} · 원본에서 사라졌어요.</p>`;
    }).join('')}
    ${todo?`<section class="run-box suggested"><small>다음에 요청할 일 · ${esc(todo.id)}</small>
      <button class="run-title" data-open="${esc(todo.id)}">${plain(taskName(todo))}</button>
      <p>${plain(a.hub.presets[todo.id]?.goal||progress(todo).cur||todo.note||'')}</p>
      <div class="desk-actions">${a.hub.direct?launchControls(a,todo):btn('request','개발 요청',todo.id,true)}<a href="${homeLink(a.dir,'tickets')}">다른 티켓 선택 →</a></div></section>`:
      !list.length?`<div class="run-box"><p>실행 대기 중인 요청이 없어요.</p><a href="${homeLink(a.dir,'tickets')}">티켓에서 요청하기 →</a></div>`:''}
    ${a.hub.direct?`<p class="desk-caption">${a.tasks.editable?'요청한 카드만 실행해요.':'한 번에 한 건만 실행해요. 백로그는 그대로 유지해요.'} 검수 후 직접 적용해요. 자동 배포는 꺼져 있어요.</p>`:
    '<p class="desk-caption">요청을 등록한 뒤 ‘실행 설정’에서 직접 시작해요. 코드 적용과 배포는 자동으로 진행되지 않아요.</p>'}
    ${unlinked.length?`<div class="run-head"><h2>칸반에서 진행 중 <small>${unlinked.length}</small></h2><small>하네스 외부</small></div>
      <div class="focus-list">${unlinked.map(t=>`<button class="focus-row" data-open="${esc(t.id)}"><small>${esc(t.id)}</small><span class="focus-text">${plain(taskName(t))}</span><small>${esc(t.who)}</small>${chev}</button>`).join('')}</div>`:''}
    <details class="activity" ${log.length?'open':''}><summary>실행 기록 · ${log.length}건</summary>
      ${log.map(x=>`<div><time>${stamp(x.time)}</time> <b>${esc(x.id)}</b> ${runLabels[x.state]} ${x.attempt?'· '+x.attempt+'회차':''}${x.reason?`<p>${esc(x.reason)}</p>`:''}</div>`).join('')||'<p>아직 실행한 작업이 없어요.</p>'}</details>
    ${demo}`;
}
function mountActions(a,t){
  if((!a.tasks?.editable&&!a.hub.direct)||['done','archive'].includes(t.stage)||!t.id)return;
  const r=currentJob(a,t),wait=waitFor(a,t);
  const hasReview=a.reviews[t.id];
  const allow=eligible(a,t);
  const jobVisible=r&&!['cancelled','done'].includes(r.state);
  const outdated=hasReview&&r?.state==='applied'&&r.previousReview===hasReview.revision;
  const drawer=$('#drawer');
  if(pinned(r)||outdated){
    drawer.querySelectorAll('[data-review-complete],[data-review-check],.answer-feedback button,.answer-feedback textarea').forEach(el=>el.disabled=true);
  }
  const summary=[dateRange(t),t.plan?.owner,wait.length?'선행 대기 · '+wait.join(', '):''].filter(Boolean).join('　');
  const canComplete=a.tasks.editable&&!hasReview&&['mine','review'].includes(t.stage)&&!(a.dir==='cooking'&&t.id==='D-5');
  const canMove=a.tasks.editable&&t.stage!=='mine'&&!(a.dir==='cooking'&&t.id==='D-5');
  drawer.querySelector('h3').insertAdjacentHTML('afterend',`<div class="control-area">
    ${summary?`<small>${esc(summary)}</small>`:''}
    ${jobVisible?runBox(a,t,r,true):''}
    ${outdated?'<p class="overdue">이전 버전의 검수예요. 새 검수 자료를 등록한 뒤 확인해 주세요.</p>':''}
    ${!pinned(r)?`<div class="desk-actions">
      ${canComplete?btn('done','확인 완료',t.id,true,!!wait.length):''}
      ${allow&&r?.state!=='failed'?(a.hub.direct?launchControls(a,t):btn('request',t.stage==='review'?'수정 요청':'개발 요청',t.id,!needsReview(t))):''}
      ${a.tasks.editable&&t.stage!=='mine'?btn('edit','WBS 편집',t.id):''}
      ${canMove?btn('move','단계 이동',t.id):''}</div>`:''}
    </div>`);
}
const lines=s=>String(s||'').split('\n').map(s=>s.trim()).filter(Boolean);
function formEdit(a,t) {
  const p=t?.plan||{};
  const tasks=a.tasks||{decisions:[],tasks:[],mine:[]};
  const names=ticketGroups(tasks,activeGroups(tasks).all).map(g=>g.name);
  const options=list=>list.map(v=>`<option value="${esc(v)}"></option>`).join('');
  const deps=[...tasks.tasks].filter(x=>x.id&&x.id!==t?.id&&(!foldedIds(tasks).has(x.id)||p.after?.includes(x.id)));
  return `<label>티켓 이름<input name="title" required value="${esc(t?taskName(t):'')}" maxlength="500" placeholder="예) 첫 방문 때 빈 냉장고 보여주기"></label>
    <div class="field-pair">
      <label class="group-input">작업 묶음<input name="group" list="group-list" placeholder="선택 또는 새 이름" value="${esc(t?.groupName||'')}" maxlength="72"></label>
      ${!t?'<label>분류<select name="category"><option value="A">기능</option><option value="B">디자인</option><option value="D">정리</option></select></label>':''}
      <label>담당<input name="owner" value="${esc(p.owner??'Codex')}" list="owners" maxlength="48"></label>
      <label>우선순위<select name="priority">${['높음','보통','낮음'].map(v=>`<option ${(p.priority||'보통')===v?'selected':''}>${v}</option>`).join('')}</select></label>
      <label>시작일<input type="date" name="start" value="${esc(p.start)}"></label>
      <label>마감일<input type="date" name="end" value="${esc(p.end)}"></label>
    </div>
    <datalist id="group-list">${options(names)}</datalist><datalist id="owners">${options(['Codex','사용자'])}</datalist>
    ${deps.length?`<details class="deps"><summary>선행 티켓 <span>${esc(p.after?.join(', ')||'없음')}</span></summary>
      <div>${deps.map(x=>`<label><input type="checkbox" name="after" value="${esc(x.id)}" ${p.after?.includes(x.id)?'checked':''}>${esc(x.id)}　${plain(taskName(x))}</label>`).join('')}</div>
    </details>`:''}
    <label>세부 단계 <small>한 줄에 하나씩 적고 끝난 단계 앞에 ✓를 붙여요.</small>
      <textarea name="steps" rows="4" placeholder="빈 상태 확인&#10;재료 등록&#10;다시 열어 확인">${esc(t?.steps.join('\n'))}</textarea></label>
    <label>메모<input name="note" value="${esc(t?.note)}"></label>
    <label>관련 파일<input name="files" value="${esc(t?.files)}" placeholder="mobile/app.js"></label>`;
}
function requestForm(a,t,r){
  const preset=a.hub.presets[t.id];
  const wait=waitFor(a,t);
  const source=(t.files||'').split(/[\s,·]+/).filter(v=>/^[\w/-]+\.\w+$/.test(v));
  return `<label>담당<select name="role"><option value="data">기능 개발</option><option value="ui" ${(r?.role||preset?.role)==='ui'||t.cat==='B'?'selected':''}>화면 개발</option></select></label>
    <label>할 일과 완료 조건<textarea required name="goal" rows="4" maxlength="2000" placeholder="어떤 결과를 확인할까요?">${esc(t.stage==='review'?'':r?.goal||preset?.goal||t.steps.filter(s=>!s.startsWith('✓')).join('\n'))}</textarea></label>
    <label>수정할 파일 <small>프로젝트 기준 경로를 한 줄에 하나씩 적어요.</small><textarea name="files" rows="3" required placeholder="${a.dir==='retire-together'?'web/src/model.ts':'mobile/app.js'}">${esc((r?.files||preset?.files||source).join('\n'))}</textarea></label>
    ${wait.length?`<p class="overdue">${esc(wait.join(', '))} 완료 후 실행할 수 있어요.</p>`:''}
    ${a.hub.direct?'<p class="hint">현재 커밋의 사본에서 개발과 검수를 실행해요. 한 번 더 수정할 수 있고 Codex 사용량이 소모돼요. 변경은 직접 적용해요.</p>':'<p class="hint">이 프로젝트의 대기열에 저장해요. 아직 Codex를 실행하지 않아요.</p>'}`;
}


const apiHeaders=()=>({'content-type':'application/json','x-board-session':$('meta[name="board-session"]').content});
async function sendAction(dir,op,body){
  const response=await fetch('/api/agents/'+encodeURIComponent(dir)+'/'+op,{method:'POST',headers:apiHeaders(),body:JSON.stringify(body)});
  const data=response.status===204?{}:await response.json();
  if(!response.ok)throw Error(data.error);
  return data;
}
function actionDialog(a,t,action){
  const modal=$('#editor'),id=t?.id,r=t&&currentJob(a,t);
  const forms={
    create:['새 티켓','티켓 추가'],edit:['WBS 편집','저장'],request:[t?.stage==='review'?'수정 요청':'개발 요청',a.hub.direct?'개발 요청':'대기열에 추가'],
    start:['Codex 실행 설정','Codex 실행'],apply:['변경 비교','로컬에 적용'],cancel:['요청 중지','중지하고 기록 보관'],
    move:['단계 이동','이동'],done:['확인 완료','완료로 옮기기'],pause:['새 실행 일시 정지','일시 정지'],resume:['실행 재개','재개']};
  const [heading,submit]=forms[action];
  let fields='';
  switch(action){
    case 'create':case 'edit':fields=formEdit(a,t);break;
    case 'request':fields=requestForm(a,t,r);break;
    case 'move':fields=`<label>옮길 단계<select name="to">${STAGES.filter(([k])=>k!=='done').map(([k,label])=>`<option value="${k}" ${k===t.stage?'selected':''}>${label}</option>`).join('')}</select></label><p class="hint">단계만 바뀌어요. Codex를 실행하지 않아요.</p>`;break;
    case 'start':fields=`<p>${esc(r.goal)}</p><code>${esc(r.files.join('\n'))}</code>
      <label>검사 실패 시<select name="attempts"><option value="1">한 번 시도하고 중단</option><option value="2">한 번 더 수정</option><option value="3">두 번 더 수정</option></select></label>
      <p class="hint">이 맥의 Codex CLI로 개발과 독립 검수를 실행해요. 계정 사용량이 소모될 수 있어요. 1회당 최대 두 번 호출하고 총 30분 내에 중지해요.</p>
      <p>${esc(a.folder)}의 현재 커밋 ${esc(a.head.slice(0,8))}을 복사해 작업해요. 검수 후 변경을 직접 적용할 수 있어요.</p>`;break;
    case 'apply':fields=`<p>${esc(r.reviewer)}</p><pre id="diff-view">변경 내용 읽는 중…</pre>
      <p class="hint">검수한 변경을 이 맥의 프로젝트에 적용하고 내 확인으로 옮겨요. 커밋, 푸시, 배포는 하지 않아요.</p>`;break;
    case 'done':fields='<p>이 티켓을 마치면 선행 조건이 충족된 다음 요청을 실행할 수 있어요.</p>';break;
    case 'cancel':fields='<p>요청을 중지하고 실행 기록을 남겨요. 원본에는 변경을 적용하지 않아요.</p>';break;
    case 'pause':fields='<p>이 프로젝트의 새 실행과 코드 적용을 막아요. 진행 중인 작업은 계속돼요.</p>';break;
    case 'resume':fields='<p>새 실행과 코드 적용을 허용해요. 대기 중인 작업은 직접 시작해 주세요.</p>';
  }
  modal.innerHTML=`<form><header><div><small>${esc(a.name)} ${id?' · '+esc(id):''}</small><h2 id="dialog-title">${heading}</h2></div>
    <button type="button" class="act" data-exit aria-label="창 닫기">✕</button></header>
    <div class="inputs">${t&&action!=='edit'?`<h3>${plain(taskName(t))}</h3>`:''}${fields}</div>
    <footer><div role="alert"></div><div class="desk-actions"><button type="button" data-exit class="act">닫기</button>
      <button class="act primary" type="submit" ${action==='apply'?'disabled':''}>${submit}</button></div></footer></form>`;
  modal.setAttribute('aria-labelledby','dialog-title');
  const form=modal.querySelector('form'),alert=form.querySelector('[role=alert]'),save=form.querySelector('[type=submit]');
  modal.showModal();
  if(action==='apply')fetch('/api/agents/'+a.dir+'/patch/'+id+'?key='+r.key,{headers:apiHeaders()})
    .then(res=>res.json()).then(data=>{
      if(!data.patch)throw Error(data.error);
      form.querySelector('pre').textContent=data.patch;
      save.disabled=a.hub.paused||t.version!==r.version;
    }).catch(e=>{alert.textContent=e.message});
  form.addEventListener('change',()=>{
    const deps=form.querySelector('.deps span');
    if(deps)deps.textContent=new FormData(form).getAll('after').join(', ')||'없음';
  });
  form.onsubmit=async e=>{
    e.preventDefault();
    if(save.disabled)return;
    save.disabled=true;
    const fd=new FormData(form);
    const data={...Object.fromEntries(fd),action,id,version:t?.version,key:r?.key};
    let op='harness';
    if(action==='edit'||action==='create'){
      op='wbs';
      data.steps=lines(data.steps);
      data.after=fd.getAll('after');
    }
    if(action==='request'){
      data.files=[...new Set(lines(data.files))];
      if(a.hub.direct)Object.assign(data,{action:'run',attempts:2,head:a.head});
    }
    if(action==='start'){data.attempts=Number(data.attempts);data.head=a.head}
    if(action==='apply')data.patchHash=r.patchHash;
    if(action==='move'||action==='done'){op='move';if(action==='done')data.to='done'}
    try{
      const result=await sendAction(a.dir,op,data);
      if(!modal.open||!form.isConnected)return;
      modal.close();
      closeDrawer();
      toast(({run:'개발을 시작했어요',request:'대기열에 추가했어요',create:result.id+' 추가했어요',start:'실행을 시작했어요',apply:'로컬에 적용했어요',done:'완료로 옮겼어요'})[data.action]||'저장했어요');
      if(action==='request'&&route().view!=='harness')location.hash=homeLink(a.dir,'harness');
      else{
        await load(true);
        if(action==='create'&&cache.cur.dir===a.dir)openDrawer(result.id);
      }
    }catch(e){alert.textContent=e.message||'저장하지 못했어요.';save.disabled=false}
  };
}
function reloadDesk(){
  $('#app').innerHTML=home(cache.list);
  syncDesk();
}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-exit]'))return $('#editor').close();
  if(!e.target.closest('.source'))document.querySelectorAll('.source[open]').forEach(d=>d.open=false);
  const action=e.target.closest('[data-do]');
  if(!action)return;
  const a=cache.cur,k=action.dataset.do;
  if(['back','today','next'].includes(k)){
    const s=stateFor(a);
    s.first=k==='today'?addDay(today,-1):addDay(s.first,k==='back'?-14:14);
    return reloadDesk();
  }
  const t=[...(a.tasks?.tasks||[]),...(a.tasks?.mine||[])].find(t=>t.id===action.dataset.ticket);
  if(k==='run')return runDirect(a,t,action);
  actionDialog(a,t,k);
});
document.addEventListener('toggle',e=>{
  if(!e.target.matches?.('.schedule')||!e.target.isConnected)return;
  const s=stateFor(cache.cur);
  if(!s.q)s.fold[e.target.open?'delete':'add'](e.target.dataset.wgroup);
},true);
document.addEventListener('input',e=>{
  if(e.target.id==='find-ticket'){stateFor(cache.cur).q=e.target.value;syncDesk()}
});
document.addEventListener('change',e=>{
  if(e.target.id==='wbs-filter'){stateFor(cache.cur).filter=e.target.value;reloadDesk()}
  if(e.target.id==='include-done'){stateFor(cache.cur).showDone=e.target.checked;reloadDesk()}
});

const icons={
 board:'M3 4h18v16H3z M9 4v16 M15 4v16',kanban:'M3 4h4v14H3z M10 4h4v9h-4z M17 4h4v16h-4z',
 layers:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',pulse:'M2 12h5l3-9 4 18 3-9h5',
 tickets:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',wbs:'M3 3v18h18 M6 7h7v2H6z M10 12h9v2h-9z M14 17h7',
 harness:'M4 6h16v12H4z M8 10l2.5 2L8 14 M13 14h3',summary:'M4 4h7v7H4zM14 4h6v4h-6zM4 14h7v6H4zM14 11h6v9h-6z',
 external:'M5 6H3v15h15v-2M10 4h10v10M20 4L8 16',filter:'M3 6h18M6 12h12M9 18h6',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15.5 15.5L21 21',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
 link:'M10 8L13 5a4.3 4.3 0 0 1 6 6l-3 3M14 16l-3 3a4.3 4.3 0 0 1-6-6l3-3M8 16l8-8',
 check:'M3 5h7v7H3zM14 7h7M6 16l3 3 5-5M16 17h5',photo:'M3 4h18v16H3z M3 16l6-6 4 4 3-3 5 5M16 7h.1'};
function icon(name){return `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[name]}"/></svg>`}
const lanes=[['todo','할 일'],['build','진행 중'],['test','검수 중'],['review','내 확인'],['done','완료']];
function lane(a,t){
  const r=currentJob(a,t);
  if(isLive(r))return ['checking','reviewing'].includes(r.state)?'test':'build';
  if(['verified','applied'].includes(r?.state))return 'review';
  if(r?.state==='queued')return 'todo';
  return ({plan:'todo',mine:'review'})[t.stage]||t.stage;
}
function face(t){
  const owner=t.plan?.owner||t.who?.replace(/ 추천$/,'')||(t.stage==='mine'?'사용자':'');
  return owner?`<span class="assignee ${owner==='Codex'?'ai':''}" title="${esc(owner)}" aria-label="${esc(owner)}">${esc(owner==='Codex'?'C':owner[0])}</span>`:'';
}
function boardTile(a,t){
  const {ok,n}=progress(t),r=currentJob(a,t),shots=a.reviews[t.id]?.screenshots?.length;
  const editable=a.tasks.editable && !pinned(r)&&t.stage!=='mine'&&t.stage!=='done';
  const label=t.groupName||t.group||TAG[t.cat]||'';
  const waits=waitFor(a,t);
  const high=t.plan?.priority==='높음'||t.prio==='P0';
  const date=dateRange(t);
  const state=lane(a,t),done=state==='done';
  const job=pinned(r)||r?.state==='failed';
  return `<button type="button" class="issue" draggable="${editable}" data-open="${esc(t.id)}"
    data-find="${esc([t.id,t.title,label,t.who,t.plan?.owner].join(' ').toLowerCase())}">
    <span class="issue-id">${esc(t.id)}${face(t)}</span>
    <span class="issue-title"><i class="circle ${state}"></i>${plain(taskName(t))}</span>
    <span class="tags">
      <span class="rank-icon ${high?'high':''}" title="${esc(t.plan?.priority||t.prio||'보통')}"><i></i><i></i><i></i></span>
      ${label?`<span class="category cat${esc(t.cat)}">${plain(label)}</span>`:''}
      ${job||t.stage==='plan'||t.hold?`<span class="stage-note">${ticketStatus(t,a).label}</span>`:''}
    </span>
    ${!done&&(n||date||shots||waits.length)?`<span class="issue-foot">
      ${n?`<span class="check-progress">${icon('check')}${ok}/${n}</span>`:''}
      ${waits.length?`<span>${icon('link')} ${esc(waits.join(', '))}</span>`:''}
      ${shots?`<span>${icon('photo')} ${shots}</span>`:''}
      ${date?`<span class="due ${t.plan?.end<=today?'overdue':''}">${icon('clock')} ${esc(date)}</span>`:''}
    </span>`:''}
    </button>`;
}
function canvas(a,all){
  const state=stateFor(a);
  const completed=a.tasks.tasks.filter(t=>t.id&&t.stage==='done');
  const entries=[...all,...completed];
  const groups=ticketGroups(a.tasks,entries);
  const map=new Map(groups.flatMap(g=>g.rows.map(t=>[t.id,g.name])));
  const items=entries.filter(t=>(!state.group||map.get(t.id)===state.group)&&(!state.mine||lane(a,t)==='review'));
  const order=a.tasks.order||[];
  const columns=lanes.map(([id,title])=>{
    const rows=items.filter(t=>lane(a,t)===id);
    const rank=t=>order.includes(t.id)?order.indexOf(t.id):1000;
    if(id==='todo')rows.sort((a,b)=>rank(a)-rank(b));
    return `<section data-lane="${id}" class="board-lane"><header><i class="circle ${id}"></i>${title}
      <span>${rows.length}</span>${a.tasks.editable&&id==='todo'?'<button data-do="create" aria-label="할 일 추가">＋</button>':''}</header>
      <div class="lane-stack">${rows.map(t=>boardTile(a,t)).join('')}<p class="no-cards">비어 있음</p></div></section>`;
  }).join('');
  return `<div class="board-filters">
    <label class="filter-group">${icon('filter')}<select id="group-choice" aria-label="작업 묶음 필터"><option value="">전체 작업</option>
       ${groups.map(g=>`<option ${state.group===g.name?'selected':''}>${esc(g.name)}</option>`).join('')}</select></label>
    <label class="only-mine"><input type="checkbox" id="personal" ${state.mine?'checked':''}>내 확인만</label>
    <label class="search-field">${icon('search')}<input type="search" id="board-find" placeholder="티켓 검색" aria-label="보드 검색" value="${esc(state.search)}"><kbd>/</kbd></label>
    </div>
    <div class="quick-lanes">${lanes.map(([k,v])=>`<button data-jump="${k}"><i class="circle ${k}"></i>${v}</button>`).join('')}</div>
    <div class="canvas">${columns}</div>`;
}
function saveScroll(){
  return {x:$('.canvas')?.scrollLeft,ys:Array.from(document.querySelectorAll('.lane-stack'),x=>x.scrollTop)};
}
function restoreScroll(last){
  if(!$('.canvas'))return;
  $('.canvas').scrollLeft=last.x||0;
  document.querySelectorAll('.lane-stack').forEach((el,i)=>el.scrollTop=last.ys[i]||0);
}
function filterCanvas(){
  if(!$('#board-find'))return;
  const q=$('#board-find').value.trim().toLowerCase();
  document.querySelectorAll('.board-lane').forEach(col=>{
    col.querySelectorAll('.issue').forEach(el=>el.hidden=!el.dataset.find.includes(q));
    const count=col.querySelectorAll('.issue:not([hidden])').length;
    col.querySelector('header span').textContent=count;
    col.querySelector('.no-cards').hidden=!!count;
  });
}
let pickedCard=null;
document.addEventListener('input',e=>{if(e.target.id==='board-find'){stateFor(cache.cur).search=e.target.value;filterCanvas()}});
document.addEventListener('change',e=>{
  if(e.target.id==='personal'||e.target.id==='group-choice'){
    const state=stateFor(cache.cur);
    state.mine=$('#personal').checked;
    state.group=$('#group-choice').value;
    reloadDesk();
    if(state.mine)jump('review');
  }
});
function jump(key){
  const col=document.querySelector('[data-lane="'+key+'"]');
  if(col)col.scrollIntoView({block:'nearest',inline:'start'});
}
document.addEventListener('click',e=>{const jumpTo=e.target.closest('[data-jump]');if(jumpTo)jump(jumpTo.dataset.jump)});
document.addEventListener('keydown',e=>{
  if(route().page!=='home'||$('#editor').open||openTask||e.target.closest('input,select,textarea'))return;
  if(e.key==='/'&&($('#find-ticket')||$('#board-find'))){e.preventDefault();($('#find-ticket')||$('#board-find')).focus()}
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='b'){e.preventDefault();location.hash=homeLink(cache.cur.dir,route().view==='kanban'?'tickets':'kanban')}
});
document.addEventListener('dragstart',e=>{
  const tile=e.target.closest('.issue[draggable="true"]');
  if(!tile)return;
  pickedCard=cache.cur.tasks.tasks.find(t=>t.id===tile.dataset.open);
  e.dataTransfer.setData('text/plain',tile.dataset.open);
  e.dataTransfer.effectAllowed='move';
  tile.classList.add('moving');
});
function unpick(){
  pickedCard=null;
  document.querySelectorAll('.board-lane.target,.issue.moving').forEach(el=>el.classList.remove('moving','target'));
}
document.addEventListener('dragend',unpick);
document.addEventListener('dragover',e=>{
  const col=e.target.closest('.board-lane');
  if(!col||!pickedCard)return;
  e.preventDefault();
  document.querySelectorAll('.board-lane').forEach(c=>c.classList.toggle('target',c===col));
});
document.addEventListener('drop',async e=>{
  const col=e.target.closest('.board-lane');
  if(!col||!pickedCard)return;
  e.preventDefault();
  const t=pickedCard,to=col.dataset.lane,a=cache.cur;
  unpick();
  if(lane(a,t)===to)return;
  if(to==='done'){
    if(t.stage!=='review'||a.reviews[t.id]){openDrawer(t.id);toast('내 확인에서 완료해 주세요.');return}
    return actionDialog(a,t,'done');
  }
  try{await sendAction(a.dir,'move',{id:t.id,to,version:t.version});await load(true);toast('단계를 변경했어요')}
  catch(err){toast(err.message)}
});
