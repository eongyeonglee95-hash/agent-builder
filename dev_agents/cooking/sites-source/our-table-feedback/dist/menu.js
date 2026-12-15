const meals = [
 ['소고기 콩나물밥','밥',50,'쌀 2컵, 콩나물 250g, 소고기 다짐육 150g, 물 1½컵, 간장 2큰술, 참기름 1큰술, 쪽파 2줄기, 깨 1작은술',
 '씻은 쌀을 15분간 불린 뒤 물기를 빼세요.|소고기를 참기름 반 큰술에 볶아 속까지 익히세요.|밥솥에 쌀과 물을 넣고 씻은 콩나물과 소고기를 올려 백미 모드로 밥을 지으세요.|다진 쪽파에 간장, 남은 참기름, 깨를 섞어 밥과 따로 내세요.'],
 ['간장 두부조림','반찬',20,'두부 1모, 대파 ½대, 간장 2큰술, 물 100ml, 설탕 1작은술, 식용유 1큰술, 깨 약간',
 '두부는 1cm 두께로 썰고 물기를 닦으세요.|기름 두른 팬에 앞뒤로 노릇하게 구우세요.|간장, 물, 설탕과 송송 썬 대파를 넣고 중약불에서 6분간 졸인 뒤 깨를 뿌리세요.'],
 ['소고기 미역국','국',40,'소고기 국거리 150g, 건미역 12g, 참기름 1큰술, 국간장 1큰술, 물 1.2L, 소금 약간',
 '미역을 찬물에 10분간 불린 뒤 헹궈 먹기 좋게 자르세요.|참기름에 소고기를 볶다가 미역과 국간장을 넣고 2분 더 볶으세요.|물을 붓고 끓어오르면 중약불로 줄여 25분간 끓이세요. 소금으로 간을 맞추세요.'],
 ['고등어구이','생선',20,'고등어 순살 3쪽, 레몬 ½개, 소금 약간, 식용유 1큰술',
 '고등어에 남은 가시를 확인하고 물기를 닦아 소금을 살짝 뿌리세요.|기름 두른 팬에 껍질부터 중불로 5분간 구우세요.|뒤집어 속살이 불투명해지고 결대로 잘 떨어질 때까지 익힌 뒤 레몬을 곁들이세요.'],
 ['닭다리살 덮밥','밥',25,'닭다리살 450g, 밥 3공기, 대파 1대, 간장 3큰술, 올리고당 2큰술, 물 4큰술',
 '닭다리살을 한입 크기로 자르고 대파는 얇게 썰어 두세요.|팬에 껍질부터 노릇하게 구운 뒤 뒤집어 익히세요.|간장, 올리고당과 물을 넣어 졸이세요. 가장 두꺼운 살의 중심이 75°C 이상에서 1분 이상 익도록 하세요.|밥에 닭고기를 올리고 대파를 뿌리세요.'],
 ['애호박 된장찌개','찌개',20,'애호박 ½개, 두부 ½모, 양파 ½개, 표고버섯 2개, 대파 ½대, 된장 2큰술, 멸치 육수 600ml',
 '애호박, 양파, 두부를 깍둑썰고 버섯과 대파는 얇게 썰어 두세요.|끓는 육수에 된장을 풀고 양파와 버섯을 넣어 5분간 끓이세요.|애호박과 두부를 넣고 5분 더 끓인 뒤 대파를 올리세요.'],
 ['표고버섯 불고기','고기',30,'소고기 불고기용 400g, 표고버섯 5개, 양파 ½개, 당근 ¼개, 대파 ½대, 간장 3큰술, 설탕 1큰술, 참기름 1큰술',
 '소고기에 간장, 설탕과 참기름을 버무려 10분간 재우세요.|표고버섯과 양파, 당근을 채 썰고 대파는 길게 썰어 두세요.|달군 팬에 고기를 펴서 볶다가 채소를 넣고 고기가 완전히 익도록 볶으세요.']
].map(([name,kind,min,amounts,steps],id)=>({name,kind,min,amounts,steps:steps.split('|'),id,image:'assets/meal-'+id+'.webp',time:min+'분',ingredients:amounts.split(', ').map(a=>a.split(' ')[0])}))
// Each indexed document belongs to a dish. Public entries contain attribution and short descriptors only.
const sources=[
 [0,6238095,'봉자바리','다시마와 표고를 넣은 콩나물밥',0,'표고버섯 다시마 소고기 콩나물 쌀'],
 [0,7024044,'춤추는루나','보리쌀 냄비 콩나물밥',60,'보리쌀 쌀 소고기 콩나물 청양고추'],
 [1,6977834,'해피레시피류이','실고추를 올린 간장 두부조림',30,'두부 대파 간장 실고추'],
 [2,7057069,'거북이네','참치액과 멸치액젓으로 끓인 미역국',30,'소고기 미역 참치액 멸치액젓'],
 [3,7016242,'하이디랑','간장 양념 고등어구이',30,'고등어 간장 대파 매실청'],
 [4,7027629,'뚜루','마늘 간장 닭다리살 덮밥',30,'닭다리살 우유 마늘 간장'],
 [5,7073876,'요리조이','순두부 애호박 된장찌개',20,'순두부 애호박 무 된장 표고버섯'],
 [6,5495088,'과일짱','홍고추와 잔파를 곁들인 불고기',60,'표고버섯 불고기 홍고추 잔파']
]
const docs=[...meals.map(m=>({...m,dish:m.id,author:'우리집 한끼',title:['전기밥솥 콩나물밥','팬에 구운 두부조림','참기름에 볶은 미역국','레몬을 곁들인 구이','대파 간장 덮밥','두부와 멸치 육수','채소 듬뿍 불고기'][m.id]})),
 ...sources.map(([dish,id,author,title,min,keys])=>({...meals[dish],id,dish,author,title,min,time:min?min+'분 이내':'',url:'https://www.10000recipe.com/recipe/'+id,ingredients:keys.split(' '),steps:null,amounts:null}))]
const byId=id=>docs.find(r=>r.id===id)
const versions=dish=>docs.filter(r=>r.dish===dish)
const normalize=s=>s.replace(/\s/g,'').replaceAll('쇠고기','소고기')
function retrieve(query){
 const terms=query.trim().split(/\s+/).map(normalize).filter(x=>x&&!['레시피','추천'].includes(x))
 return docs.map(r=>{
 const name=normalize(r.name),title=normalize(r.title),author=normalize(r.author)
 const matches=terms.map(t=>author.includes(t)?12:title===t?11:name===t?10:title.includes(t)?8:name.includes(t)?7:r.ingredients.some(i=>i.includes(t))?4:0)
 const count=matched(r).length
 return {r,score:matches.includes(0)?-1:matches.reduce((a,b)=>a+b,0)*100+count*3+(r.url?0:1)}
 }).filter(x=>x.score>=0).sort((a,b)=>b.score-a.score).map(x=>x.r)
}
