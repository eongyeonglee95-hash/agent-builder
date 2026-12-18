import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { openQueue } from './engine.mjs';

export const plan = JSON.parse(readFileSync(new URL('../../dev_agents/cooking/harness.plan.json',import.meta.url)));
const mock = input => createHash('sha1').update('simulation/' + input).digest('hex');

// Every example has its own in-memory database. No real assignment, Git change or API call.
export function simulate(mode = 'retry') {
  let now = 0;
  const q = openQueue(':memory:', plan, mock('start'), () => now);
  const frames = [];
  const save = (title, text) => {
    const {jobs, used} = q.snapshot();
    frames.push({title, text, used, jobs:jobs.map(({id,state,tries,failures,owner,notes})=>
      ({id,state,tries,failures,owner,notes:notes.map(({attempt,reason}) => ({attempt,reason}))}))});
    now += 1000;
  };
  function build(work) {
    q.submit(work.lease,{passed:true, revision:mock(work.id+work.tries),
      files:[work.writes[0]],test:'모의 단위 검사 통과'});
  }
  function grade(work, pass) {
    q.review(work.lease, {revision:work.revision, passed:pass,
      evidence:pass ? '고정한 사례와 이전 실패 사례 모두 통과' : '재접속하면 예시 재료가 다시 나타남'});
  }
  function integrate(id) {
    const {jobs,head} = q.snapshot();
    q.integrate(id,{revision:jobs.find(j=>j.id===id).revision,parent:head,result:mock(id+' integration'),check:'모의 통합 검사 통과'});
  }
  try {
    let a=q.claim('data','기능'), b=q.claim('ui','화면');
    save('두 세션이 동시에 시작해요','기능 담당은 저장 방식을 바꾸고, 화면 담당은 첫 사용 테스트를 준비해요. 파일이 겹치지 않아요.');
    if(mode==='timeout'){
      now += plan.leaseSeconds*1000-3000;
      q.heartbeat(b.lease);
      now += 4000;
      save('응답이 없는 작업만 멈춰요','기능 세션이 15분 동안 응답하지 않았어요. 총괄이 작업 폴더를 확인할 때까지 같은 카드를 다시 배정하지 않아요.');
      build(b);grade(q.claim('qa','검수'),true);integrate(b.id);
      save('독립적인 테스트 준비는 끝낼 수 있어요','A-17 화면 연결은 A-16의 복구를 기다려요. 기록을 덮어쓰거나 다음 단계로 건너뛰지 않아요.');
      return frames;
    }
    build(a);
    let qa=q.claim('qa','검수');
    save('구현한 사람과 검수하는 사람을 나눠요','검수 담당은 A-16의 제출 버전으로 빈 냉장고와 재접속을 확인해요. 다른 버전의 통과 기록은 쓸 수 없어요.');
    if (mode!=='pass') {
      for(let i=1;i<=(mode==='block'?plan.maxFailures:1);i++){
        grade(qa,false);
        if(i===plan.maxFailures) break;
        save('재접속 오류를 수정 요청에 담아요','다시 열면 예시 재료가 생겼어요. 실패한 입력과 버전을 다음 작업에 넘겨요. 기준은 그대로 유지해요.');
        a=q.claim('data','기능'); build(a); qa=q.claim('qa','검수');
        save('수정한 버전으로 다시 검사해요','기존 검사와 재접속 사례를 함께 확인해요. 현재 '+a.tries+'번째 시도예요.');
      }
    }
    if(mode==='block'){
      build(b);grade(q.claim('qa','검수'),true);integrate(b.id);
      save('세 번째 실패에서 멈춰요','A-16은 총괄에게 넘겼어요. 첫 사용 테스트 자료는 보관하고 A-17과 D-16은 대기해요.');
      return frames;
    }
    grade(qa,true);
    save('검수 근거를 총괄에게 넘겨요','검수 통과만으로 병합하지 않아요. 총괄이 최신 main과 합친 상태로 다시 검사해요.');
    integrate(a.id);build(b);grade(q.claim('qa','검수'),true);integrate(b.id);
    a=q.claim('data','기능'); b=q.claim('ui','화면');
    save('다음 두 작업을 배정해요','저장 분리와 첫 사용 테스트가 모두 통과했어요. 다섯 가구의 검증 자료와 화면 연결을 나눠 진행해요.');
    for (const job of [a,b]) {
      build(job);grade(q.claim('qa','검수'),true);integrate(job.id);
    }
    save('이제 사람이 확인할 차례예요','실제 휴대폰에서 기록이 섞이지 않는지 확인한 뒤 초대 범위를 정해요. 자동 배포와 초대는 실행하지 않아요.');
    return frames;
  } finally { q.close(); }
}
