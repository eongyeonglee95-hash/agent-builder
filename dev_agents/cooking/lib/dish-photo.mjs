import {fileURLToPath} from 'node:url';
import {soupForRecipe,soupPreset} from './soup-photo.mjs';

export const dishReference=fileURLToPath(new URL('../docs/home-photos/chicken-reference.jpg',import.meta.url));

// Distances are in cm. Pitch is measured down from horizontal, heights from the table.
// Width and centerY are percentages of the complete source, never of a cropped preview.
const profiles={
  seaweed:{width:76, angle:30, diameter:19, height:6, vessel:'둥근 백자 국그릇'},
  soup:{width:82, angle:33, diameter:19, height:6, vessel:'둥근 백자 국그릇'},
  stew:{width:84, angle:35, diameter:19, height:6, vessel:'둥근 백자 찌개 그릇'},
  friedRice:{width:76, angle:36, diameter:20, height:5, vessel:'입구가 넓은 백자 밥그릇'},
  rice:{width:84, angle:36, diameter:20, height:5, vessel:'입구가 넓은 백자 밥그릇'},
  plate:{width:86, angle:32, diameter:24, height:3, vessel:'낮고 둥근 백자 접시'},
  bowl:{width:84, angle:35, diameter:21, height:5, vessel:'완만하게 오목한 백자 그릇'}
};
const meals=new Map([
  ['sprout-cooker',{
    name:'콩나물밥',profile:'rice',
    food:[
      '쌀 위에 콩나물을 얹어 밥솥에 함께 취사한 뒤 가볍게 섞어 담은 한 그릇.',
      '밥 — 촉촉하고 윤기 있는 흰 쌀알이 표면의 약 3분의 2에 보인다. 앞쪽에 쌀알 하나하나의 둥근 결이 보인다.',
      '콩나물 — 나머지에는 익어서 반투명하게 휘는 가는 줄기와 연노란 머리가 밥알 사이에서 불규칙하게 드러난다. 앞과 가운데에 고루 섞인다.',
      '양념장은 따로 먹는 메뉴다. 간장, 기름, 고춧가루, 깨는 밥에 섞거나 곁에 놓지 않는다.'
    ],
    avoid:'콩나물을 탑처럼 쌓지 않는다. 생숙주, 쇠고기, 달걀, 채소 고명과 별도의 양념 종지는 뺀다.'
  }],
  ['egg-rice-wtable',{
    name:'달걀볶음밥',profile:'friedRice',
    food:[
      '달걀물과 밥을 팬에 함께 볶아 주걱으로 가볍게 떠낸 따뜻한 한 그릇.',
      '달걀과 밥 — 연한 황금빛으로 코팅된 짧은 쌀알과 폭신하게 익은 달걀 조각이 거의 전부를 차지한다. 앞쪽에 윤기 나는 낱알과 포슬한 달걀의 주름을 선명하게 담는다.',
      '스팸 — 모서리만 노릇해진 작은 분홍빛 조각을 밥 사이에 간간이 섞는다. 대파는 잘게 썰어 익힌 초록 단면 몇 개, 통깨는 약간만.',
      '굴소스는 밥에 스며들어 은은한 볶은 색만 남긴다.'
    ],
    avoid:'틀로 찍은 반구 모양이나 과한 기름막을 피한다. 달걀프라이, 당근, 완두콩, 새우, 케첩은 뺀다.'
  }],
  ['soy-tofu-10000',{
    name:'간장두부조림',profile:'plate',
    food:[
      '기름에 두부 양면을 부친 뒤 맛간장과 마늘, 설탕, 물을 넣고 자작하게 조린 집 반찬.',
      '두부 — 손가락 한 마디 두께의 납작한 사각 두부를 느슨하게 한두 겹으로 포갠다. 앞쪽 한 조각에서 노릇한 기공과 촉촉한 흰 속살이 함께 보인다.',
      '양념 — 엷은 호박빛 간장이 구운 면의 골을 따라 배어들고 접시 바닥에는 소량만 남는다. 참기름의 은근한 윤기를 살린다.',
      '대파·마늘·통깨 — 숨이 죽은 잘게 썬 대파와 다진 마늘, 통깨 몇 알이 양념에 자연스럽게 붙어 있다.'
    ],
    avoid:'정렬된 격자, 짙은 물엿 코팅, 빨간 고춧가루 양념, 두부가 잠긴 국물과 밥은 뺀다.'
  }]
]);
export function mealPreset(name){
  const key=name.replace(/\s+/g,'');
  return soupPreset(key)||[...meals.values()].find(m=>m.name===key);
}
function profileFor(name,course){
  const key=name.replace(/\s+/g,'');
  if(/(찌개|전골)$/.test(key))return 'stew';
  if(/(국|탕|국수|라면|우동|백숙|닭한마리)$/.test(key)||course==='국')return 'soup';
  if(/(밥|죽|면)$/.test(key))return 'rice';
  if(/(구이|수육|보쌈|전|부침|조림)$/.test(key)||course==='반찬')return 'plate';
  return 'bowl';
}
export const dishStyle=`[빛과 초점]
첨부한 간장 닭다리구이 한 장에서 짙은 호두나무 식탁, 왼쪽 창가의 부드러운 옆빛과 오른쪽으로 짧게 지는 그림자만 참고한다. 음식의 고유한 색과 촉촉한 결이 살아나는 따뜻한 자연광.
앞쪽 테두리부터 음식 중앙까지 초점을 깊게 둔다. 뒤쪽 나뭇결만 부드럽게 흐린다. 물기에는 작은 반사만 남기고 하얀 빛 번짐이나 뿌연 김으로 재료의 결을 덮지 않는다.`;

export const homeTemplate=`[촬영 목표]
{{dish}} 완성 사진 한 장. {{shape}}. 한국 가정에서 막 담아낸 한 끼를 전문 음식 사진처럼 자연스럽게 촬영한다.

[카메라 높이와 각도]
{{camera}}

[그릇 크기와 담는 높이]
{{vessel}}

[화면 배치와 여백]
{{framing}}

{{style}}

[재료와 조리 상태]
{{appearance}}

[제외할 요소]
{{avoid}}`;

// Estimate the projected bowl height from the rim ellipse and the visible front wall.
function geometry(profile,square){
  const {width,angle,height,diameter,vessel}=profiles[profile];
  const pitch=angle*Math.PI/180;
  const distance=diameter*2;
  const cameraHeight=Math.round(height+distance*Math.tan(pitch));
  const centerY=square?50:44;
  const projected=width*(square?1:0.75)*(Math.sin(pitch)+height/diameter*Math.cos(pitch));
  const top=Math.round(centerY-projected/2),bottom=Math.round(centerY+projected/2);
  const margin=(100-width)/2;
  const fill=['soup','seaweed','stew'].includes(profile)
    ? '국물은 안쪽 테에서 약 1cm 아래까지. 건더기는 수면에 살짝 걸치고 그릇 위로 쌓지 않는다.'
    : profile==='plate'?'접시 안을 넉넉히 채우되 음식은 낮게 펼치고 가장 높은 곳도 접시 테 위 약 3cm 이내로 둔다.'
    :'그릇 안을 넉넉히 채우고 중심만 테보다 약 1~2cm 높게 봉긋하게 담는다.';
  return {
    shape:square?'정사각형 1:1, 목록 썸네일용':'세로 3:4, 오늘 한끼 메인용',
    camera:'렌즈 중심은 식탁에서 약 '+cameraHeight+'cm 높이, 그릇 중심에서 수평 거리 약 '+distance+'cm. 수평선에서 아래로 약 '+angle+'도 기울여 앞쪽 옆면과 음식 윗면을 함께 담는다. 좌우 기울기와 광각 왜곡은 없다.',
    vessel:'따뜻한 흰색 '+vessel+' 하나. 지름 약 '+diameter+'cm, 식탁부터 그릇 윗테까지 약 '+height+'cm. '+fill,
    framing:[
      ...(profile==='friedRice'?['카메라를 한 걸음 뒤로 당긴 여유 있는 구도. 왼쪽과 오른쪽 모두 테두리 바깥으로 손가락 세 개 폭의 나뭇결이 끊김 없이 보인다.'] : []),
      '가로 — 그릇 중심은 사진 폭의 50%, 그릇 폭은 약 '+width+'%. 양옆 각각 약 '+margin+'%는 실제 나무 식탁이 이어진다.',
      '세로 — 사진 위에서부터 그릇 윗끝 약 '+top+'%, 중심 '+centerY+'%, 밑선 약 '+bottom+'%. 그릇은 사진 높이의 약 '+(bottom-top)+'%를 차지한다.',
      square?'작은 정사각형에서도 주재료가 먼저 읽히도록 음식 중심을 화면 가운데 둔다.':'상단 14%와 하단 25%는 앱 로고와 제목을 위한 어두운 식탁으로 비운다. 주재료는 사진 높이 35~55%에 선명하게 보인다.',
      '수치는 구도 목표다. 음식과 그릇 테두리, 굽, 손잡이까지 상하좌우가 전부 보이는 것을 우선한다.'
    ].join('\n')
  };
}

function compose(name,{square=false,course,appearance,matchByName=true,recipeId}={}){
  const preset=appearance?.trim()?undefined:recipeId
    ? soupForRecipe(recipeId)||meals.get(recipeId)
    : matchByName?mealPreset(name):undefined;
  const dish=preset?.name||name.trim();
  const profile=preset?.profile||profileFor(dish,course);
  const fields={
    dish, ...geometry(profile,square), style:dishStyle,
    appearance:preset?.food.join('\n')||appearance?.trim()||'요리명에 맞는 주재료와 익은 결이 가장 크게 보이도록 한다. 부재료는 주재료 사이로 조금만 보이고 양념은 조리법에 맞게 배어 있다.',
    avoid:[preset?.avoid,'참고 사진의 잘린 구도나 요청한 요리에 없는 재료를 옮기지 않는다. 인위적인 윤기, 과한 채도, 반복 무늬, 복제한 배경, 글자, 로고, 워터마크, 손, 수저, 반찬과 소품은 뺀다.'].filter(Boolean).join('\n')
  };
  return {reference:dishReference,prompt:homeTemplate.replace(/{{(\w+)}}/g,(_,key)=>fields[key])};
}

export function dishPhotoSpec(name,{course,appearance,matchByName=true,recipeId}={}){
  if(typeof name!=='string'||!name.trim()||name.length>120)throw Error('invalid_request');
  if(course!==undefined&&!['반찬','국','한끼'].includes(course))throw Error('invalid_request');
  if(appearance!==undefined&&(typeof appearance!=='string'||appearance.length>400))throw Error('invalid_request');
  return compose(name,{square:true,course,appearance,matchByName,recipeId});
}

export function homePhotoBrief(dish,appearance,{matchByName=true,recipeId}={}){
  const {reference,prompt}=compose(dish,{appearance,matchByName,recipeId});
  return {references:[reference],prompt};
}
