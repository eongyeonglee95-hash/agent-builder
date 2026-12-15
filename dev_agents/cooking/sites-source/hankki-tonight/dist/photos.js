// Standalone art direction. No family data, recipe notes or uploaded images go into a prompt.
const directions={
  chicken:'간장 닭다리구이. 뼈를 발라 팬에 구운 닭다리살 두 조각을 비스듬히 썰어 넓고 낮은 미색 접시에 담아 줘. 한쪽은 껍질이 바삭하게 익었고 단면은 촉촉한 흰 살이야. 접시 뒤쪽에 파릇한 대파 토막과 노릇하게 익은 양파 두 쪽이 보여. 간장 양념은 얇고 윤기만 살짝 돌게. 조각 크기와 방향은 조금씩 다르게. 통닭이나 닭봉, 검게 탄 자국, 걸쭉한 소스는 빼 줘.',
  egg:'달걀볶음밥. 옅은 회청색 사기 대접에 밥주걱으로 가볍게 퍼 담은 밥 한 그릇. 흰 밥알 사이에 보드라운 노란 달걀 덩어리와 잘게 썬 분홍빛 햄, 송송 썬 대파가 고루 보여. 겉은 살짝 노릇하고 밥알 몇 개가 가장자리에 따로 놀아. 틀로 찍은 반구 모양, 달걀프라이, 케첩, 파슬리는 빼 줘.',
  cabbage:'배추 된장국. 작고 투박한 짙은 갈색 뚝배기에 구수한 갈색 된장 국물이 보여. 숨이 부드럽게 죽은 노란 배추 잎과 반투명한 흰 줄기, 모서리가 뭉툭한 두부 몇 조각, 어슷하게 썬 대파가 자연스럽게 떠 있어. 가지런하게 재료를 줄 세우거나 국물 위에 올리지 말아 줘. 고춧가루, 고기, 조개, 연출한 수증기는 빼 줘.',
  spinach:'들깨 시금치나물. 한 뼘만 한 백자 찬기에 방금 데쳐 무친 시금치 한 줌을 가볍게 담아 줘. 진한 초록색 잎과 연둣빛 줄기가 엉켜 있고 일부 줄기 끝은 옅은 분홍색이야. 볶은 들깨가루가 거칠게 조금씩 묻고 들기름은 은은하게만 보여. 길게 한두 줄기가 옆으로 빠져 있어도 좋아. 생잎 샐러드, 붉은 고추, 과한 물기와 산처럼 쌓은 모양은 빼 줘.',
  tofu:'간장 두부조림. 흰색 타원형 접시에 도톰한 네모 두부 여섯 조각을 서로 조금씩 포개지게 담아 줘. 노릇하게 지진 면에 작은 기공이 보이고 옆면은 부드러운 흰색이야. 묽은 간장 양념이 접시 바닥에 조금 남고 송송 썬 대파와 깨가 군데군데 보여. 빨간 양념이나 튀김옷, 반듯한 격자 배열은 피해주세요.',
  sprout:'콩나물밥. 연한 흙빛의 깊은 밥공기에 윤기 나는 흰쌀밥과 가느다란 콩나물 줄기가 뒤섞여 있어. 연노란 콩나물 머리와 불투명해진 흰 줄기가 군데군데 보이도록. 뒤쪽 한 귀퉁이에 다진 파를 섞은 간장 종지가 살짝 보여도 좋아. 양념장은 밥에 붓지 말고 고기나 다른 나물, 달걀은 넣지 말아 줘.',
  seaweed:'소고기 미역국. 푸른빛이 감도는 흰 국그릇 하나에 짙은 녹색 미역과 한입 크기의 작은 소고기 조각이 든 맑은 갈색 국물. 표면에 참기름이 작은 점처럼 조금 보이고, 푹 익은 미역은 접히고 겹쳐져 있어. 소고기는 국물에 살짝 잠겨 있게. 대파, 달걀, 두부, 홍고추와 인위적인 김은 빼 줘.'
}
function pictureBrief(id){
  return [
    '평일 저녁, 한국 가정에서 상을 차리다 휴대폰으로 한 장 찍은 듯한 음식 사진을 만들어 줘. 한 화면에 한 요리만, 실제 사진처럼 자연스럽게.',
    directions[id],
    '연한 참나무 식탁과 왼쪽 창에서 들어오는 부드러운 빛. 색온도는 따뜻한 중립으로 맞추고 흰 그릇은 하얗게 보여 줘. 식탁 위 45~55도에서 살짝 비껴 내려다본 구도. 가로 8:5에 가깝게, 그릇은 화면 너비의 65~72%를 차지하고 테두리가 온전히 보이게. 음식의 특징은 가운데에 모으고 아래 왼쪽 모서리에는 식탁만 남겨 줘.',
    '생활감은 음식 모양과 그릇의 질감으로만 표현해 줘. 카페 소품, 화병, 장식용 천, 반복되는 수저 세팅, 손이나 사람, 글자, 로고, 테두리, 여러 장을 합친 구성은 제외해 줘. 지나친 윤기, 세게 보정한 색, 뿌옇게 날린 배경도 피하고.'
  ].join('\n\n')
}
const trialPhotos=new Map()
function openPhotos(id=state.current) {
  if(!byId[id])id='chicken'
  const m=byId[id],trial=trialPhotos.has(id)
  show('pictures','메뉴 사진 바꿔 보기',`
    <div class="picker">${meals.map(x=>`<button data-act="photoMenu" data-id="${x.id}" aria-pressed="${x===m}">${x.name}</button>`).join('')}</div>
    <div class="samples">
      <figure>${photo(m)}<figcaption>대표 사진</figcaption></figure>
      <figure>${photo(m)}<figcaption>다른 메뉴</figcaption></figure>
    </div>
    <p class="sub">${trial?'직접 고른 이미지로 보고 있어요.':'Gemini에 요청문을 붙여 넣고, 만든 사진을 아래에서 골라 보세요.'}</p>
    ${action('copyBrief','나노바나나 요청문 복사',id,'secondary')}
    <details><summary>요청문 읽기</summary><textarea readonly rows="6" aria-label="사진 요청문">${esc(pictureBrief(id))}</textarea></details>
    <button class="secondary" data-act="loadPhoto">${trial?'다른 사진 고르기':'내 기기에서 사진 고르기'}</button>
    <input hidden id="pictureInput" type="file" accept="image/png,image/jpeg,image/webp">
    <p class="sub">JPG, PNG, WebP · 15MB까지. 사진은 이 탭에서만 보이며 새로고침하면 원래대로 돌아가요.</p>
    ${trial?action('discardPhoto','원래 사진으로',id,'text'):''}
    <a class="download" href="hankki-prompts.txt" download>일곱 가지 요청문 내려받기</a>`,
    action('tryPhoto','오늘 한끼에서 보기',id))
  const field=$('#pictureInput')
  field.onchange=async()=>{
    const file=field.files?.[0]
    if(!file)return
    if(file.size>15*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type)){
      toast('15MB 이하의 JPG, PNG, WebP를 골라 주세요.')
      field.value=''
      return
    }
    const src=URL.createObjectURL(file)
    const img=new Image()
    img.src=src
    try {await img.decode()} catch {
      URL.revokeObjectURL(src)
      if(field.isConnected){toast('이미지를 열 수 없어요. 다른 사진을 골라 주세요.');field.value=''}
      return
    }
    if(!field.isConnected){URL.revokeObjectURL(src);return}
    clearTrial(id)
    trialPhotos.set(id,src)
    render()
    openPhotos(id)
  }
}
function clearTrial(id){
  if(trialPhotos.has(id))URL.revokeObjectURL(trialPhotos.get(id))
  trialPhotos.delete(id)
}
async function copyBrief(id){
  try {await navigator.clipboard.writeText(pictureBrief(id));toast('요청문을 복사했어요.')}
  catch{
    if(panel!=='pictures')return
    $('dialog details').open=true
    $('dialog textarea').focus()
    $('dialog textarea').select()
    toast('선택한 문장을 복사해 주세요.')
  }
}
