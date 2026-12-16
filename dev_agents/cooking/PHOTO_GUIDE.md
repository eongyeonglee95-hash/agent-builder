# 우리집 한끼 · 오늘 한끼 사진 규약

2026년 12월 16일 · TD-01 · [개발 앱](http://127.0.0.1:4197/#home) · [B-48 검수](reviews/B-48.json) · [이전 검수](reviews/B-30.json)

Codex와 Claude가 함께 쓰는 원본이다. 오늘 한끼는 **가족이 먹은 음식과 남긴 말**을 우선한다. 사진을 넣기 위해 사진을 만들지 않는다. 같은 식탁과 구도로 통일하던 B-29 방식은 아래에 작업 이력으로 보관한다.

## 오늘 한끼와 식사 기록

1. 오늘 한끼에서는 한 메뉴를 크게 추천한다. 같은 요리의 식사 기록을 최근 순으로 살펴 가족이 직접 첨부한 사진이 있으면 그중 가장 최근 사진을 쓴다. 다른 요리의 메모를 가져와도 그 사진까지 가져오지 않는다.
2. 기록에 사진이 없으면 사용자가 직접 등록한 해당 레시피의 사진을 쓴다. 둘 다 없으면 빈 틀과 썸네일을 생략한다. 사진 하나 때문에 음식의 색이나 구도를 꾸미거나 새 이미지를 생성하지 않는다.
3. 대표 사진은 원본 비율로 보여 준다. 대안은 요리명과 조리 시간, 해당하는 경우 ‘장보기 없이’와 가족 메모로 구분한다. 가족 사진이 있을 때만 작은 사진을 둔다.
4. 식사 기록에는 그날 직접 붙인 사진만 보여 준다. 레시피북과 검색, 상세에서 기존 생성 이미지를 쓰는 곳은 ‘AI 예시’를 유지한다.
5. 식사 사진과 가족 메모를 이미지 생성 도구에 보내지 않는다. 사진은 기기에서 줄여 기록과 함께 저장한다. 가족 공유를 켠 앱에서는 기록과 함께 동기화한다. 예시 미리보기에서는 이 브라우저에만 남는다.

## 메인 미리보기 · B-50

[Stitch 01 오늘](https://stitch.google.com/projects/747046202736251583?node-id=node_1507068571973690736)의 [768 × 1376 원본](prototypes/hankki/chicken-portrait.jpg)을 4197 예시 화면에만 연결했다. 기존 시안 사진과 일치하는 경우에만 브라우저가 고해상도 파일을 선택한다. 사용자가 바꾼 사진과 브라우저에 저장한 기록은 수정하지 않는다. [변경 전후](reviews/B-50/2026-12-16-home/comparison.png)

## 시안과 대조하기 · B-48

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
