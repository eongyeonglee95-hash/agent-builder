# 우리집 한끼 · 오늘 한끼 사진 규약

2026년 12월 15일 · TD-01 · [앱 미리보기](http://127.0.0.1:4185/#home) · [칸반 B-29](reviews/B-29.json)

Codex와 Claude가 함께 쓰는 원본이다. 오늘 한끼에서 추천을 넘길 때 같은 식탁에서 찍은 사진처럼 보여야 한다. 새 메뉴를 넣거나 사진을 교체할 때 아래 기준을 따른다. 촬영 기준과 공통 프롬프트는 이 문서에서 함께 고친다.

## 기준 사진

![소고기 버섯솥밥 원본](mobile/assets/beef-pot-rice.webp)

위 소고기 버섯솥밥 원본을 매번 첨부한다. 가로로 긴 원본에서 [휴대폰에 보이는 구도](reviews/B-29/2026-12-15-ivory/chromium-390-2.png)를 기준으로 삼는다. 다른 메뉴를 생성할 때는 솥밥의 조명과 식탁만 이어받는다.

| 항목 | 지킬 기준 |
|---|---|
| 식탁과 빛 | 따뜻한 아이보리 식탁, 왼쪽 위 창에서 들어오는 부드러운 자연광과 오른쪽 아래로 드리우는 그림자. 흰 그릇이 누렇게 보이지 않도록 한다. |
| 구도 | 가로 8:5. 식탁에서 45~60도 높이로 내려다본다. 손잡이까지 그릇 너비가 화면의 65~75%를 차지하고 가장자리와 식탁이 보이게 한다. |
| 그릇과 소품 | 요리에 어울리는 도자기나 무쇠솥을 고른다. 천과 수저는 가장자리에만 살짝 보인다. 한 장에 주인공은 한 요리다. |
| 음식 | 레시피에 맞는 재료, 익힘과 담음새를 보여 준다. 솥밥의 고명이나 다른 요리 재료가 섞이지 않게 한다. 과한 윤기와 채도를 피한다. |
| 화면 표시 | 사진 안에 글자나 로고를 넣지 않는다. 왼쪽 아래 ‘AI 예시’와 오른쪽 아래 넘김 버튼이 중요한 재료를 가리지 않게 한다. |

## 메뉴를 추가할 때

1. `dev_agents/cooking`에서 아래 명령으로 기준 사진 경로와 완성된 프롬프트를 확인한다. 네트워크 요청이나 이미지 생성 비용은 없다.

   ```sh
   npm run photo:home -- "달걀볶음밥"
   npm run photo:home -- "감자조림" --appearance "한입 크기 감자를 간장에 졸여 얕은 백자 접시에 담는다."
   ```

2. 기준 사진을 직접 열어 본 뒤 이미지 생성 도구에 첨부하고 출력한 문구로 한 장을 만든다. 메뉴명과 완성된 음식의 모습만 바꾼다. 가족 메모와 영수증은 보내지 않는다.
3. 결과를 8:5로 확인하고 `mobile/assets/home/`에 새 파일로 저장한다. [사진 이력](mobile/assets/README.md)에 출처와 사용한 문구를 남긴다. 기존 사진과 사용자가 등록한 사진은 보존한다.
4. [사진 목록](mobile/food-photos.js)에 레시피 ID로 연결하고 [오프라인 목록](mobile/sw.js)에 추가한다. 추천 순서가 바뀌어도 같은 요리에 같은 사진이 보여야 한다.
5. [미리보기](http://127.0.0.1:4185/#home)에서 320·390·430px로 처음부터 끝까지 넘겨 본다. 그릇 잘림, 식탁 색, 촬영 거리, 음식과 메뉴명의 일치, 두 모서리 표시를 확인한다. 실제 캡처를 열어 보고 칸반 카드에 붙인다. 실제 휴대폰 확인은 사용자에게 남긴다.

이 규약은 오늘 한끼의 추천 사진에 적용한다. 장보기 재료와 기존 정사각형 썸네일은 별도다. `photo:dish`는 그릇과 바닥색을 맞춘 정사각형용이다. 가로 사진을 만들 때는 `photo:home`을 쓴다.

## 미리보기에서 확인하는 법

예시 가족으로 네 장을 비교하려면 `node prototypes/hankki/preview.mjs`로 미리보기를 켠다. 다른 터미널에서 `APP_ONLY=1 node verify-home-photo.cjs`를 실행하면 가로 비율, 사진과 요리의 연결, 양방향 넘김을 검사한다. 새 캡처가 필요하면 `PHOTO_OUT`에 새 폴더를 지정한다. 개인 기록에 따라 추천 메뉴와 순서는 달라진다.

| [간장 닭다리구이](reviews/B-29/2026-12-15-ivory/chromium-390-1.png) | [소고기 버섯솥밥](reviews/B-29/2026-12-15-ivory/chromium-390-2.png) | [배추 된장국](reviews/B-29/2026-12-15-ivory/chromium-390-3.png) | [달걀볶음밥](reviews/B-29/2026-12-15-ivory/chromium-390-4.png) |
|---|---|---|---|
| ![닭다리구이](reviews/B-29/2026-12-15-ivory/chromium-390-1.png) | ![솥밥](reviews/B-29/2026-12-15-ivory/chromium-390-2.png) | ![된장국](reviews/B-29/2026-12-15-ivory/chromium-390-3.png) | ![볶음밥](reviews/B-29/2026-12-15-ivory/chromium-390-4.png) |

## 공통 프롬프트

[생성 문구 스크립트](scripts/home-photo.mjs)는 이 문서 첫 번째 사진의 경로를 읽고 다음 문단에 메뉴명과 음식 설명을 채운다. 새 메뉴는 `--appearance`에 완성 모습을 적는다. [처음 만든 세 메뉴의 문구](mobile/assets/home/prompts-v1.json)도 확인할 수 있다.

```home-photo
Edit the attached Korean home dining photograph to show {{dish}}. Replace the main pot and its entire contents. {{appearance}}
Keep the warm ivory stone table, soft daylight from the upper left, natural shadows toward the lower right, neutral whites and the realistic textures of the reference. Keep the light oatmeal linen, a glimpse of brass cutlery at the far right and a softly blurred white vase near the upper left. Other props stay quiet and at the very edges. Do not carry over the reference toppings.
Reframe as a single landscape 8:5 photograph, looking down from 45–60 degrees above the table. Remove the wide empty area on the left. Center the entire serving vessel just slightly right of center. Its full width including handles should occupy 65–75 percent of the image width. Leave breathing room above and below the whole rim, with the main food clear of both lower corners for app controls.
Make a modest, freshly cooked Korean home meal, with natural irregular shapes, restrained saturation, true textures and delicate highlights. No text, graphics, watermarks, people, collage, flat colored backdrop, vertical overhead view or extreme close-up.
```
