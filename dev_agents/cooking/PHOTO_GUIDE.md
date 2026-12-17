# 우리집 한끼 · 오늘 한끼 사진 규약

2026년 12월 16일 · TD-01 · [개발 앱](http://127.0.0.1:4197/#home) · [덮밥 구도 비교](reviews/B-53/2026-12-16-framing/comparison.png) · [B-51 검수](reviews/B-51.json)

오늘 한끼는 **가족이 먹은 음식과 남긴 말**을 우선한다. 스와이프로 추천을 바꿀 때도 검은 바탕과 큰 사진을 유지한다. 대표 사진은 메뉴별로 미리 검수해 재사용한다. 홈을 열거나 추천을 넘길 때 이미지를 생성하지 않는다.

## 오늘 한끼와 식사 기록

1. 오늘 한끼에서는 한 메뉴를 크게 추천한다. 같은 요리의 식사 기록을 최근 순으로 살펴 가족이 직접 첨부한 사진이 있으면 그중 가장 최근 사진을 쓴다. 다른 요리의 메모를 가져와도 그 사진까지 가져오지 않는다.
2. 기록에 사진이 없으면 직접 등록한 레시피 사진을 쓴다. B-51부터 추천 화면에 한해 둘 다 없을 때 같은 메뉴의 기존 예시 사진을 사용할 수 있다. 생성한 예시에는 ‘AI 예시’를 표시한다. 음식이 다른 사진을 가져오거나 가족 기록에 예시 사진을 저장하지 않는다.
3. 가족 사진은 원본 비율을 지킨다. 예시 사진은 검은 바탕에서 음식이 가운데에 오도록 배치한다. 적합한 사진이 없을 때도 메뉴명과 레시피 버튼을 유지한다. 마지막 장에는 기한이 가까운 재료와 다른 요리를 보여 준다.
4. 식사 기록에는 그날 직접 붙인 사진만 보여 준다. 레시피북과 검색, 상세에서 기존 생성 이미지를 쓰는 곳은 ‘AI 예시’를 유지한다.
5. 식사 사진과 가족 메모를 이미지 생성 도구에 보내지 않는다. 사진은 기기에서 줄여 기록과 함께 저장한다. 가족 공유를 켠 앱에서는 기록과 함께 동기화한다. 예시 미리보기에서는 이 브라우저에만 남는다.

<a id="home-photo-height"></a>
## 메인 화면 정책 · 추천 1~4번의 사진 높이

같은 기기와 화면 방향에서는 **사진 영역의 시작점과 높이를 네 장 모두 동일하게** 유지한다. [porcelain.css](mobile/porcelain.css)의 `--photo-height`로 높이를 정한다. **메인 요리는 온전히 보여야 한다.** 그릇이 여러 개면 대표 요리를 담은 그릇을 기준으로 맞춘다. 로고와 제목, 어두운 그라데이션이 주재료를 가리지 않는지 확인한다.

[food-photos.js](mobile/food-photos.js)의 `bounds`에 사진 파일별로 주인공 그릇의 왼쪽·위·오른쪽·아래 좌표를 원본의 백분율로 기록한다. 돼지고기 숙주덮밥은 앞쪽 그릇이 기준이다. 사진을 교체할 때마다 좌표를 다시 검수한다. 기준을 정하지 않은 사진과 가족 사진은 원본 전체를 비율대로 맞춘다. 닭다리구이는 사용자가 선택한 기존 세로 구도를 보존한다.

블랙 배경, 점 표시, 요리명과 레시피 버튼의 기준선은 메모 유무에 따라 움직이지 않는다. 내용이 길면 잘리지 않게 한다. 5번째 장은 기한이 가까운 재료와 다른 추천을 보여 주는 목록이다.

요리 사진이 없거나 열리지 않으면 레시피에 실제로 들어가는 재료의 내장 사진을 찾아 ‘재료’와 이름을 표시한다. 그 사진도 없으면 검은 배경과 메뉴 정보를 유지한다.

메인을 바꿀 때마다 [검사 코드](verify-porcelain.cjs)로 화면 너비별 사진의 상단·높이, 점 표시, 제목, 버튼의 좌표를 비교한다. 스와이프 전후 캡처를 열어 음식 구도와 하단 탭 간격도 확인한다.

## 대표 사진 준비와 검수 · B-53

1. **먼저 선별한다.** 메인 후보에서 완성 사진이 없는 요리, 주재료가 잘리거나 메뉴와 맞지 않는 사진, 자주 노출되는 저해상도 사진 순으로 검토한다. 사진이 없다는 이유로 가족에게 필요한 메뉴를 추천에서 빼지 않는다.
2. **한 요리씩 준비한다.** [간장 닭다리구이](mobile/assets/home/chicken.jpg)의 옆에서 들어오는 빛, 따뜻한 색과 음식의 질감을 기준으로 삼는다. 실제 재료·조리법에서 완성 모습과 빠져야 할 재료를 추린다. 예를 들어 볶음밥은 밥알과 달걀, 맑은 국은 국물과 건더기, 구이는 노릇한 표면과 촉촉한 단면이 보이는지 확인한다.
3. **메인 사진 생성 요청에는 [닭다리구이 원본](docs/home-photos/chicken-reference.jpg)을 매번 첨부한다.** `npm run --silent photo:home -- --main --request "돼지고기 숙주덮밥"`으로 이미지 생성 도구에 넘길 문구와 첨부 파일 배열을 받는다. 새 요리는 `--appearance`로 완성 모습을 지정한다. 명령 자체는 생성 요청을 보내지 않는다. 정사각형 목록 사진용 `photo:dish`와 구분한다. 가족 자료는 전달하지 않는다.
4. **검수한 사진만 쓴다.** 320·390·430px 및 높이 738px의 데스크톱 창에서 요리명, 원재료, 초점, 그릇 끝, 가려짐을 확인한다. 메뉴가 다르거나 음식 자체가 원본에서 잘렸다면 교체 대상으로 남긴다. 확정한 파일을 `examples`와 오프라인 목록에 등록하고 **AI 예시** 표시를 확인한다. [개발 계획](PLAN.md#frontend)에 따라 Stitch의 별도 시안에도 동기화한다.

`node verify-photo-catalogue.cjs`는 기본 레시피 목록과 내장 사진을 검사한다. `node verify-photo-catalogue.cjs /tmp/hankki-photo-review --online`은 메인 후보의 공개 사진까지 브라우저로 열어 비교 화면과 `catalogue.json`을 만든다. 자동 검사는 파일이 열리는지와 크기를 판별한다. 음식 일치 여부와 먹음직스러운지는 비교 화면에서 직접 판단한다.

12월 16일 기본 레시피 430건 중 메인 후보는 169건이었다. 완성 사진이 연결된 156건의 사진 146장을 중복 없이 열어 봤다. 이 중 117장은 짧은 변이 480px 미만이었다. 해상도는 재검토 표식으로만 쓴다. 대표 사진이 없는 13건은 소갈비찜·돼지갈비찜·수육·김치찜·닭볶음탕·찜닭·장조림·육개장·감자탕·닭백숙·갈비탕·닭한마리·보쌈이다.

```home-photo-main
Create a portrait food photograph of {{dish}} for a Korean family dinner app. {{appearance}}
Use the reference for its warm side light, natural contrast and appetizing textures. Serve only the requested recipe in one appropriate vessel on a dark wooden table. Use the ingredients and cooking style specified for this dish. Keep a realistic portion with a crisp focal point and natural highlights. Leave the chicken, garnishes and sauce out unless the recipe calls for them.
Frame the entire main dish and rim with space on every side. Use a 3:4 portrait composition, ideally 1200 by 1600 pixels or larger. Center the food slightly above the middle. Leave the top and bottom clear for interface elements. No text, logos, hands, decorations or extra dishes.
```

## 사진 후보 비교 · B-54

12월 17일 [닭다리구이 원본](docs/home-photos/chicken-reference.jpg)을 첨부해 [소갈비찜, 육개장, 돼지고기 숙주덮밥과 소갈비찜의 넓은 구도](reviews/B-54.json)를 만들었다. [당시 생성 문구](docs/home-photos/trial-01.json)에서 ①~③은 공통 문구 뒤에 요리별 설명을 붙였다. ④는 ①과 닭다리구이 원본을 순서대로 첨부했다. 사용자가 PASS로 선택한 사진만 메인 적용 후보로 삼는다. 후보 비교 중에는 기존 사진과 Stitch 시안을 유지한다.

## 시안과 대조하기 · B-48 당시 기준

`node prototypes/hankki/preview.mjs --stitch`를 실행하면 4197 포트에서 예시 식사 기록에만 시안의 닭다리구이 사진이 들어간다. 일반 미리보기와 가족 앱에는 이 사진을 넣지 않는다. 세로 사진은 아래를 어둡게 해 글씨와 겹쳐도 읽을 수 있게 한다. 가로 사진은 설명을 사진 아래에 둔다. 레시피 상단에는 같은 사진 일부를 가로로 잘라 보여 준다.

## 추가와 검수

[식사 기록](http://127.0.0.1:4185/#notes)에서 날짜를 고르고 **기록하기 → 식사 사진 추가 → 기록 저장** 순으로 남긴다. 기록 옆 연필을 누르면 사진을 바꾸거나 뺄 수 있다. 조리 후 평가할 때도 사진을 넣을 수 있다. 최근 이틀과 오늘 먹은 메뉴는 추천에서 빠지므로 같은 메뉴의 사진을 확인할 때는 사흘 이상 지난 예시 기록을 쓴다.

[사진 선택과 시간 계산](mobile/meal-book.js) · [화면과 입력 처리](mobile/app.js) · [검수 코드](verify-home-photo.cjs)

요리 폴더에서 `node prototypes/hankki/preview.mjs`로 미리보기를 켜고 다른 터미널에서 `APP_ONLY=1 node verify-home-photo.cjs`를 실행한다. 테스트용 그림으로 사진 추가, 비율, 삭제, 새로고침과 사진 없는 화면을 확인한다. 320·390·430px에서 첫 화면과 맨 아래를 직접 열어 보고 칸반에 검수 결과를 남긴다. 실제 가족 사진은 검수 자료로 쓰지 않는다.

## B-29 보관본 · 과거 시안 재현용

아래 기준과 프롬프트는 이전 시안의 생성 이력이다. 오늘 한끼 기본 화면에는 적용하지 않는다. 이전 시안 재현을 요청받았을 때만 `npm run photo:home -- "달걀볶음밥"`으로 문구를 확인한다. 이 명령은 기준 사진 경로와 문구만 출력한다.

![기존 시안의 기준 사진](mobile/assets/beef-pot-rice.webp)

솥밥의 아이보리 식탁과 자연광을 맞췄다. 45~60도로 내려다본 가로 8:5 구도에서 그릇은 너비의 65~75%를 차지했다. [당시 생성한 사진과 문구](mobile/assets/home/prompts-v1.json) · [이전 검수 화면](reviews/B-29.json)

```home-photo
Edit the attached Korean home dining photograph to show {{dish}}. Replace the main pot and its entire contents. {{appearance}}
Keep the warm ivory stone table, soft daylight from the upper left, natural shadows toward the lower right, neutral whites and the realistic textures of the reference. Keep the light oatmeal linen, a glimpse of brass cutlery at the far right and a softly blurred white vase near the upper left. Other props stay quiet and at the very edges. Do not carry over the reference toppings.
Reframe as a single landscape 8:5 photograph, looking down from 45–60 degrees above the table. Remove the wide empty area on the left. Center the entire serving vessel just slightly right of center. Its full width including handles should occupy 65–75 percent of the image width. Leave breathing room above and below the whole rim, with the main food clear of both lower corners for app controls.
Make a modest, freshly cooked Korean home meal, with natural irregular shapes, restrained saturation, true textures and delicate highlights. No text, graphics, watermarks, people, collage, flat colored backdrop, vertical overhead view or extreme close-up.
```
