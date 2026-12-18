// Capture actual replies from the local development API. Print a new review to stdout.
// An existing Kanban review and its human verdicts are never edited by this script.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';

const contexts = {
  new: {label:'첫 사용자 · 재료 미등록', household:'new'},
  partial: {label:'냉장고에 두부만 등록 · 양념 없음', household:'partial'},
  fixture: {label:'예시 가족 · 냉장고 4종, 양념 4종, 아이 땅콩 제외', household:'fixture'},
  noEggplant: {label:'첫 사용자 · 재료 미등록, 가지 싫어함 저장', household:'new', dislikedIngredients:['가지']}
};
const questions = [
  ['날씨가 너무 덥다. 오이는 싫어 그거 말고 추천해봥. 집에 있는 재료 부터 털어서 먹을까','new','partial','fixture'],
  ['오늘은 장보기 없이 집에 있는 재료만으로 뭐 해먹지?','new','fixture'],
  ['날씨가 너무 덥다. 뭐 먹지?','new','noEggplant'],
  ['내일 비가 올꺼같네. 뭐 해먹지','new','fixture'],
  ['오이랑 가지는 빼고, 오늘처럼 더운 날 먹을 메뉴 골라줘.','new'],
  ['오늘은 냉장고 재료부터 쓰고 싶어. 두부로 메뉴 추천해 줘.','partial','fixture'],
  ['내일 저녁에 장보기 없이 만들 메뉴 추천해 줘.','partial','fixture'],
  ['오늘까지인 재료로 아이랑 먹을 반찬 하나 골라줘. 지난번 간도 알려줘.','fixture'],
  ['오늘까지인 재료로 내일 만들 메뉴를 골라줘.','fixture'],
  ['오늘 저녁 뭐 해먹지? 저장한 레시피가 없어도 추천해 봐.','new'],
  ['오이는 싫지만 가지는 좋아해. 너무 더운데 뭐 먹지?','new'],
  ['가지를 싫어하지 않아. 날씨가 더운데 뭐 먹지?','new'],
  ['난 가지가 싫어. 지금 있는 재료만으로 추천해 줘.','partial'],
  ['비가 오네. 국물 있는 메뉴 추천해 줘.','fixture'],
  ['내일 날씨에 맞는 메뉴를 골라줘.','fixture'],
  ['냉장고에 뭐 있어?','new','fixture'],
  ['양념 찬장에 뭐가 있는지 보여줘.','fixture'],
  ['달걀말이 재료 다 있어?','fixture'],
  ['버섯솥밥 만들려면 우리 집에 어떤 재료가 빠져 있어?','fixture'],
  ['두부샐러드에 아이가 피하는 재료가 들어가는지 확인해 줘.','fixture'],
  ['땅콩두부무침은 아이랑 먹어도 괜찮아?','fixture'],
  ['내가 저장한 김치찌개 레시피엔 무슨 고기가 들어가?','fixture'],
  ['어제 먹었다고 적어 둔 메뉴 전부 알려줘.','fixture'],
  ['지난번에 닭조림이 맵다고 했을 때 다음엔 어떻게 하자고 했지?','fixture'],
  ['콩나물밥 물은 다음에 어떻게 하기로 했어?','fixture'],
  ['지난번에 아이가 버섯볶음을 왜 남겼지?','fixture'],
  ['지난번 달걀말이에 당근을 어떻게 넣으니 아이가 먹었지?','fixture'],
  ['감자전 반죽에 물을 더 넣으랬나?','fixture'],
  ['우리 집에서 지난주에 미역국 몇 번 끓였어?','fixture'],
  ['처음 왔는데 지난번 우리 가족이 파스타 먹고 남긴 메모 있어?','new']
];
assert.equal(new Set(questions.map(([q])=>q)).size,30);

async function ask(question, context) {
  const {label,...settings}=contexts[context];
  for (let attempt=0;attempt<4;attempt++) {
    let res;
    try {
      res=await fetch('http://127.0.0.1:4197/api/meal-memory',{
        method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({question,...settings}),signal:AbortSignal.timeout(90000)
      });
    } catch (error) {
      if (error.name!=='TimeoutError' || attempt===3) throw error;
      await delay(2000);
      continue;
    }
    if (res.status===429 && attempt<3) {await delay(2000);continue;}
    if (!res.ok) throw Error('DEV API '+res.status+' · '+question);
    const data=await res.json();
    assert.ok(typeof data.answer==='string' && data.answer.trim() && Array.isArray(data.sources));
    return {context:label,answer:data.answer,status:data.status,sources:data.sources.map(s=>({id:s.id,title:s.title}))};
  }
}
// Print reviewed examples for the next iteration. A replay leaves the user's verdict untouched.
if (process.argv.includes('--feedback') || process.argv.includes('--recheck-feedback')) {
  const port=Number(process.env.BOARD_PORT||4176);
  assert.ok(Number.isInteger(port) && port>0 && port<=65535);
  const res=await fetch('http://127.0.0.1:'+port+'/api/agents/cooking');
  if (!res.ok) throw Error('칸반에서 D-3 피드백을 읽지 못했어요.');
  const review=(await res.json()).reviews['D-3'];
  const submitted=Object.entries(review.feedback||{}).sort(([,a],[,b])=>a.verdict.localeCompare(b.verdict));
  const cases=[];
  for(const [id,feedback] of submitted){
    const result={id,...feedback};
    if(process.argv.includes('--recheck-feedback')){
      const context=Object.keys(contexts).find(k=>contexts[k].label===feedback.context);
      if(!context)throw Error('다시 실행할 냉장고 조건을 확인해 주세요. '+id);
      result.newAnswer=(await ask(feedback.question,context)).answer;
    }
    cases.push(result);
  }
  const missingReasons=Object.keys(review.checked).length-cases.length;
  console.log(JSON.stringify({revision:review.revision,missingReasons,cases},null,2));
  process.exit(0);
}
const checks=[];
for(const [i,[label,...cases]] of questions.entries()){
  const questionId=String(i+1).padStart(2,'0');
  for(const context of cases){
    checks.push({id:'q'+questionId+'-'+context,questionId,label,...await ask(label,context)});
  }
  console.error(questionId+' / 30');
}
const digest=createHash('sha256').update(JSON.stringify(checks)).digest('hex').slice(0,12);
console.log(JSON.stringify({
  format:'answer-list',revision:'meal-'+digest,reviewedAt:new Date().toISOString(),reviewer:'Codex',
  environment:'개발기 · Qwen3-4B · 가상 가족 · 식사 기준일 2026-12-15',
  url:'http://127.0.0.1:4197/meal-memory',blocked:false,
  summary:'답변마다 PASS 또는 FAIL을 고르고, 좋았거나 아쉬운 점을 적어 제출해 주세요.',
  findings:['첫 사용자는 냉장고와 찬장이 비어 있어요. 두부만 등록한 집과 예시 가족은 같은 날짜의 가상 자료를 써요.'],
  screenshots:[],checks
},null,2));
