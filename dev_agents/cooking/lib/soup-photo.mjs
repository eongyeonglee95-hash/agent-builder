import {fileURLToPath} from 'node:url';

// B-67. Preserve the selected tofu brief. The beef soup has a new description after both samples were rejected.
const reference = fileURLToPath(new URL('../docs/home-photos/chicken-reference.jpg', import.meta.url));
const framing = '한식 집밥 사진 한 장을 만들어 줘. 첨부한 닭구이 사진의 짙은 호두나무 식탁, 왼쪽에서 비치는 창가 자연광, 반대편의 부드러운 그림자, 낮게 비스듬한 약 35도 시점과 앞쪽에 맞은 초점만 참고해. 닭구이와 그 접시, 깨, 장식은 완전히 빼고 따뜻한 백자 국그릇 하나에 아래 요리를 담아줘. 그릇이 화면 폭의 84% 정도, 중앙보다 약간 위. 그릇 테두리와 바닥까지 전부 보이고 양옆에 나무 식탁이 조금씩 남도록. 실제 한국 가정에서 국자로 막 한 그릇 떠낸 상태. 국물 속에 잠긴 부분과 살짝 드러난 재료 사이의 경계가 자연스럽고 앞쪽에서 익은 결이 선명하게 보여야 해. 재료를 장식으로 쌓거나 규칙적으로 배치하지 말고 모형 같은 코팅 광택, 과한 채도, 글씨, 손, 수저, 반찬, 다른 소품은 모두 없애줘. ';
const groundTofu = '실제로 두부를 쌀뜨물에 곱게 갈아 넣는 한국 집밥 레시피야. 양념을 씻어 작게 썬 김치와 돼지고기를 함께 볶고 체에 거른 된장, 간 두부, 소량의 고춧가루와 홍고추, 청양고추를 넣고 끓인 뒤 대파를 조금 넣어 익힌다. 묽은 콩비지찌개와 비슷한 구수한 황갈색 국물에 붉은 기가 살짝 돌고, 크기가 들쭉날쭉한 작은 두부 입자들이 반투명하게 익은 배추와 야들야들한 돼지고기 사이에 고루 섞여 있는 모습. 국물이 보이고 앞쪽 김치와 고기의 결도 살아 있게. 두부 큐브, 긴 배추 잎, 고추 링 장식, 새빨간 김치찌개나 매끈한 크림수프처럼 보이지 않게.';

const beefSeaweed = '소고기 양지와 불린 미역을 오래 끓인 맑은 미역국. 푹 익은 얇은 미역 잎 대부분이 옅은 갈색 국물에 자연스럽게 잠겨 있고 부드럽게 접힌 가장자리 몇 곳만 수면 위로 비친다. 잎 사이에 작은 양지 조각을 띄엄띄엄 흩어 담아. 앞쪽 한입 크기 고기의 촉촉한 결과 반투명한 미역 주름에 초점을 맞추고 그 사이로 국물이 드러나게 해. 통고기를 얹거나 고기를 실타래처럼 찢어 뭉치지 말고 잎을 위로 쌓지 마. 파나 고명은 넣지 마.';

const recipes = new Map([
  ['fsk-137', {name:'된장 두부찌개', food:groundTofu}],
  ['seaweed-wtable', {name:'소고기미역국', food:beefSeaweed}]
]);

export function soupNameForRecipe(id) {
  return recipes.get(id)?.name;
}

export function soupPreset(name) {
  const key = name?.replace(/\s+/g, '');
  return [...recipes.values()].find(dish => dish.name.replace(/\s+/g, '') === key);
}

export function soupPhoto(name, {square = false, appearance} = {}) {
  const preset = soupPreset(name);
  const dish = preset?.name || name.trim();
  const food = appearance?.trim() || preset?.food;
  if (!dish || !food || dish.length > 120 || food.length > 1200) {
    throw Error('국이나 찌개 이름과 완성 모습을 입력해 주세요.');
  }
  const shape = square ? '정사각형 1:1' : '세로 3:4';
  return {reference, prompt:shape+' '+framing+dish+'. '+food};
}
