# 시안 이미지

12월 18일 사용자 요청으로 오늘 한끼 대표 사진은 [간장 닭다리구이](home/chicken.jpg) 한 장만 유지한다. 아래 과거 시안의 사진 표는 이력이다.

**B-30부터 오늘 한끼와 식사 기록에는 가족이 첨부한 사진을 쓴다.** 사진이 없을 때는 그림을 채우지 않는다. [공용 사진 규약](../../PHOTO_GUIDE.md)이 우선이며 아래 자료는 검색·레시피 화면 또는 과거 시안의 이력이다.

`soy-chicken.png`는 2026-12-07 내장 image_gen 도구로 생성한 독창적인 시안용 사진이다. 실재 전문가의 레시피·사진을 전재하지 않았다. 원본은 1584×992px이며 모바일 화면에서 비율을 유지해 표시한다.

생성 프롬프트:
> Use case: photorealistic-natural. Asset type: food photograph for a Korean mobile recipe app concept. Create one square editorial food photograph of delicious home-cooked Korean soy-braised boneless chicken thigh, glossy dark soy glaze, sesame seeds and finely sliced spring onion, in a shallow off-white ceramic plate on a clean pale cool-gray kitchen table. Natural soft window daylight, realistic food textures, appetizing but genuinely homemade, close overhead three-quarter view. Main plate fills most of the photograph with calm edges suitable for 16:10 cropping. Tiny glimpse of a bowl of steamed rice in the upper corner. No text, no letters, no watermark, no people, no illustration. This is original illustrative sample imagery, not a real chef's recipe.

`icon.svg`는 이 프로젝트에서 작성한 접시·수저 기하 도형이다. `icon-192.png`, `icon-512.png`는 해당 벡터를 브라우저 canvas로 렌더한 설치 아이콘이다.

`sprout-rice.png`는 2026-12-07 내장 image_gen 도구로 생성한 콩나물밥 예시 사진이다. 연결한 6개 레시피의 실제 완성 사진이나 알레르기 안전성을 확인한 음식 사진이 아니다. 원본 생성물: `01a24ead-d300-7580-9666-3bb43bc2dbca/exec-8f49374d-2702-48d0-811a-e9d31ec4d5b5.png`.

생성 방향: 흰 도자기 그릇에 흰 쌀밥과 노란 머리의 콩나물, 약간의 파를 담은 사실적인 가정식 사진. 양념장은 별도의 작은 그릇에 담고, 옅고 차가운 회색 식탁과 자연광을 사용한다. 넓은 모바일 사진 영역에 맞는 구도. 글씨·로고·사람 없이 독창적인 예시 이미지로 제작한다.

## 추천 목록 대표 이미지

내장 `image_gen`으로 소고기 콩나물밥, 무·소고기 콩나물밥, 달래장을 곁들인 콩나물밥 예시를 새로 생성했다. 정확한 생성 프롬프트는 [thumbnail-prompts.json](thumbnail-prompts.json)에 있다. 모두 원문 작성자의 실제 사진이 아니며 화면에 ‘AI 예시’로 표시한다.

- `sprout-beef.jpg`: 생성 원본 `exec-2f16a724-35b6-46d9-864b-bc5b63623e17.png`.
- `sprout-radish.jpg`: 생성 원본 `exec-3820946d-8272-4d93-b4d9-78ecca43a298.png`.
- `sprout-dallae.jpg`: 생성 원본 `exec-831e1a9f-c119-400b-9acf-223968302706.png`.
- `sprout-rice-thumb.jpg`, `soy-chicken-thumb.jpg`: 이 폴더의 기존 생성 PNG를 목록용으로 변환했다.

원본은 Codex `generated_images/01a24ead-d300-7580-9666-3bb43bc2dbca`에 보존한다. 배포본은 긴 변 720px, JPEG 품질 78로 변환했으며 약 100~190KB다. 검색 시 새 이미지를 생성하지 않는다. 제목·시간·재료는 동기적으로 표시하고 이미지는 `loading="lazy" decoding="async"`로 불러온다. 이미지를 받지 못하면 내용과 선택 기능을 유지한다.

## 홈 메뉴 사진 (v8)

내장 `image_gen` 도구로 생성했다. 정확한 프롬프트 세 개는 [menu-prompts.json](menu-prompts.json)에 저장하고 각 JPEG에도 `impeccable embed-prompt`로 넣었다. 원작자의 사진이 아니며 화면에 ‘AI 예시’로 표시한다.

- [egg-rice.jpg](egg-rice.jpg): 달걀볶음밥. 원본 `exec-2782a927-6dae-42b5-b010-70e6ac4f3f9e.png`.
- [soy-tofu.jpg](soy-tofu.jpg): 간장두부조림. 원본 `exec-1c96b3fd-b788-44a3-88f0-595c31e72922.png`.
- [seaweed-soup.jpg](seaweed-soup.jpg): 소고기미역국. 원본 `exec-25a4d88e-fcc0-43dd-a1dc-66bea398162f.png`.

원본은 위와 같은 Codex 생성 폴더에 보존했다. 배포 자산은 sips로 긴 변720px, JPEG 품질78로 변환했다. 세 장 모두 직접 열어 음식·텍스트 없음·구도를 확인했다. 사진을 검색 때 생성하지 않고 저장된 이미지를 불러온다.

## 2026-12-11 · 장보기 사진

`market/`의 기본 재료 19종, 보라색 장바구니, 홈에 놓인 달걀밥 사진은 이 앱을 위해 imagegen으로 만들었다. 재료 두 세트는 같은 크기의 정사각형으로 나누고 JPEG로 저장했다. 컬리와 이마트 주문 화면은 목록 간격과 사진 배치를 참고하는 데만 썼다.

`fsk-37.jpg`, `fsk-137.jpg`, `fsk-873.jpg`, `fsk-216.jpg`, `fsk-329.jpg`는 앱이 이미 연결하던 된장국, 된장 두부찌개, 고등어구이, 닭고기볶음밥, 채소비빔밥의 대표 사진이다. 원본 URL은 `public-recipes.js`의 같은 ID에서 확인할 수 있다. [식품의약품안전처 조리식품의 레시피 DB](https://www.data.go.kr/data/15060073/openapi.do)

새 재료 사진에는 재료명을 쓴다. 메뉴 사진에는 메뉴명과 앱에 저장된 촬영용 기준 사진을 쓰고, 분류와 직접 지정한 완성 모양이 있으면 함께 쓴다. 완성한 WebP는 서버의 영구 디스크에 저장한다. 영수증 원본과 가족 메모는 썸네일 생성 요청에 넣지 않는다.

## 2026-12-11 · 같은 그릇에 담은 추천 메뉴

내장 ImageGen으로 비교용 사진 한 장을 만들었다. 윗줄은 간장두부조림·고등어구이·김치양배추볶음, 가운데는 된장국·된장 두부찌개·소고기미역국, 아랫줄은 달걀볶음밥·닭고기볶음밥·콩나물밥이다. 각 칸을 JPEG로 나눠 `tableware/`에 저장한다. [전체 비교 사진](tableware/collection.jpg)을 함께 볼 수 있다.

생성에 사용한 문구

> Create one precisely aligned 3 by 3 food photography comparison contact sheet for a Korean home cooking application. Square canvas. Nine equal square tiles in three rows and three columns, no gutters, no lines, backgrounds all the same seamless warm oatmeal-cream. Each tile is a straight-down 90 degree studio photograph, an entire vessel perfectly centered in the exact middle of the tile, exterior including any handles fits within 78 percent of tile width, viewed from the identical distance. Soft left window light, small natural shadow to lower right. Cute real Korean household ceramics, appetizing real food with tactile detail and balanced portions. No text, glyphs, labels, watermarks, utensils, human beings, placemats, extra cups or props. Do not mix contents across positions. This is a contact sheet documenting dishes for direct comparison: replicate the same exact vessel geometry and color throughout each row, only contents change.
> Top row: three identical shallow ivory porcelain banchan dishes with a gently scalloped flower petal rim and a very fine warm ochre line tracing the rim. Left: Korean ganjang dubu jorim, neat rectangles of pan-seared tofu in glossy amber soy glaze with scallion and sesame. Middle: Korean grilled mackerel, two modest pieces of silvery striped skin-on fish fillet grilled golden brown; no garnish. Right: pan-fried kimchi and cabbage, chopped napa kimchi with bits of pale sweet cabbage and scallion, red-orange glossy texture and a few black sesame seeds.
> Middle row: three identical small round matte light sage-green enamel Korean stew pots with two short rounded sage loop handles at exactly 9 and 3 o'clock and an ivory interior. No lid. Left: Korean doenjang guk, light tan cloudy soybean broth, potato, very small tofu cubes, oyster mushroom and green onion. Middle: Korean doenjang tofu jjigae, deeper rust-orange broth with distinctly larger white tofu cubes, pork slivers, small red and green chili slices. Right: Korean beef miyeok guk, clear brown broth with many dark green wide ribbons of wakame seaweed and a few small beef pieces.
> Bottom row: three identical round deep rimmed ivory Korean rice bowls with a thin double cobalt blue line on the rim, all equally large. Left: golden egg fried rice, yellow scrambled egg curds, chopped scallion and a few pink ham cubes among individual rice grains. Middle: chicken fried rice with pieces of pale cooked chicken, green garden peas, carrots and turmeric-yellow rice. Right: fluffy white Korean rice with a generous pile of pale bean sprouts with yellow tips. Keep the photo mode consistent in all nine cells, and make the dish differences apparent at small size.

빈 그릇 세 장도 같은 원본에서 내장 ImageGen으로 만들었다. 추천할 메뉴에 원래 사진이 있으면 음식이 있는 가운데 부분을 이 그릇에 겹쳐 보여 준다. 상세 화면에서 원본 사진도 볼 수 있다.

> Edit this exact 3 by 3 tabletop comparison contact sheet into the empty tableware version, for use as background frames behind food in a Korean family cookbook. The supplied image is the edit target. Remove all food and liquid from all nine vessels, leaving clean EMPTY softly shadowed warm ivory interiors. Preserve exactly the same entire 3x3 contact sheet, positions of all nine vessels, scale, vertical and horizontal alignment, identities, orientation, lighting, background shades, and exterior shadows. In particular keep the cream scalloped rim with ochre line for the top row, the two handles of the sage enamel soup pot in the middle row, and the double blue ring of the creamy rice bowl in the bottom row. Preserve each opening as it appears in the edit target. Every vessel must be a realistic EMPTY vessel to be populated later. Do not move, shrink or restyle anything and do not add text, graphics or ingredients. Square sheet with nine equal square tiles, no gutters.

## 2026-12-11 · 메뉴 사진의 바닥색

내장 ImageGen으로 음식이 담긴 사진과 빈 그릇 사진의 바닥색을 살구빛, 세이지빛, 하늘빛으로 바꿨다. 같은 메뉴에는 같은 색을 쓴다. [메뉴 9종 비교](tableware/collection.jpg)와 [빈 그릇 사진](tableware/surfaces.jpg)에 반영했다.

수정에 사용한 공통 문구

> This is a precise background-color adjustment to the supplied single 3x3 contact sheet used as existing production food photography. Modify ONLY the flat tabletop behind each vessel. The original vessels, rims, enamel handles, their interiors, contents if any, original subject colors, highlights, contours, positions, framing, overhead angle, tile boundaries, size and natural cast shadows absolutely must remain the same. Keep nine equal square tiles, 3 columns and 3 rows, no gutters. Replace the current uniform beige tabletop with these 3 muted matte painted studio surface colors alternating in this EXACT 3-by-3 scheme. A = pale muted apricot pink, roughly #F2DDD3, soft clay blush. B = quiet pale grey sage, roughly #DFE7D8, very clearly greenish. C = misty powder blue, roughly #DCE6EB, clearly soft blue. Row 1 left-to-right A,B,C. Row 2 left-to-right B,C,A. Row 3 left-to-right C,A,B. The colors are flat backdrops and stop at the outside edge of the dishes; keep subtle natural contact shadows darkening each new backdrop. Avoid generic creamy beige yellowness in all new backdrops. The colors should be distinct when juxtaposed on a phone while staying restrained. No graphics, captions, props, colored rims, different food, cropping or color grading of the food. Match the original contact sheet precisely.

음식 사진에는 “All nine filled dishes keep their ORIGINAL food exactly.”, 빈 그릇 사진에는 “All nine clean empty vessels stay completely EMPTY.”를 덧붙였다.

## 2026-12-11 · 반찬 사진 두 장

표고버섯쇠고기찜은 다진 쇠고기로 속을 채운 표고버섯이고, 콩나물부추볶음에는 부추와 가늘게 썬 채소가 들어간다. 내장 ImageGen으로 꽃잎 접시와 음식을 한 장면으로 만들었다. 목록에서는 AI 예시로 표시한다. 다른 메뉴의 원본 사진은 테두리까지 보여 준다. 빈 그릇은 사진을 기다리거나 불러오지 못했을 때 표시한다.

[표고버섯쇠고기찜](tableware/shiitake-beef.jpg)

> Create a single square photorealistic Korean home cooking editorial photograph, using the attached photo as the visual reference for the same family of menu photos. Keep the single pale ivory scalloped flower-petal side plate with its thin ochre rim, the vessel diameter and central position, a direct overhead camera, matte tabletop color, and the broad soft daylight and shadow direction from the reference. Completely replace the reference food with the named finished dish below. Treat the contents and the vessel as a single real photographed scene: food weight against the porcelain, individual contact shadows where food meets the dish, natural daylight on the moist surfaces, modest slightly irregular home portions, ample visible inner rim, clean edges and an entirely visible plate. No collage, secondary plate, fuzzy boundary, props, text, watermark or hands.
> Korean pyogo-beoseot soegogi jjim: five or six whole steamed shiitake mushroom caps, stems removed, each filled on its gill side with a modest mound of fully cooked minced beef mixed with finely minced onion and scallion and a little soy sauce. They are steamed stuffed shiitakes, not sliced mushrooms, steak strips, meatballs on their own, tofu or a stir-fry. A couple sit slightly tilted, dark brown mushroom sides clearly visible under the browned cooked mince. A small amount of natural cooking juice glints at the bases. Warm pale apricot-pink tabletop.

[콩나물부추볶음](tableware/sprout-chives.jpg)

> Create a single square photorealistic Korean home cooking editorial photograph, using the attached photo as the visual reference for the same family of menu photos. Keep the single pale ivory scalloped flower-petal side plate with its thin ochre rim, the vessel diameter and central position, a direct overhead camera, matte tabletop color, and the broad soft daylight and shadow direction from the reference. Completely replace the reference food with the named finished dish below. Treat the contents and the vessel as a single real photographed scene: food weight against the porcelain, individual contact shadows where food meets the dish, natural daylight on the moist surfaces, modest slightly irregular home portions, ample visible inner rim, clean edges and an entirely visible plate. No collage, secondary plate, fuzzy boundary, props, text, watermark or hands.
> Korean kongnamul buchu bokkeum, a lightly oil-tossed Korean soybean sprout and garlic-chive side dish. A modest loose mound of pale slender bent soybean sprouts, a few yellow sprout tips, clearly visible fresh green flat garlic chive strips about 5cm long, a few thin matchsticks of carrot, slivered onion and potato. All lightly wilted with a subtle sheen. Individual strands overlap and some touch the plate naturally. The food should read as bean sprouts and garlic chives first. No fish, no noodles, no meat, no chili sauce. Pale muted sage-green tabletop.

## 2026-12-14 · 달밤의 학과 모란 양념 찬장

`moon-tide.png`와 `peony.png`는 내장 image_gen으로 만든 자개문 원본이다. 식재료 찬장과 양념 찬장에 좌우 절반씩 보여 준다. [그림 이력과 최종 생성 문구](../../prototypes/moon-table/art.md)

## 달항아리 양념 찬장

`moon-jar.png`는 2026년 12월 14일 우리집 한끼의 달항아리 찬장 시안에 사용한 1254×1254 투명 배경 원본이다. 직접 제작한 시안의 `assets/jar.png`를 사용한다. 양념 이름은 동해독도로 화면에 별도로 그린다. 자개문에는 기존 `peony.png`를 쓴다. 동해독도, 페이퍼로지, Wanted Sans의 라이선스는 `webfonts/`에 포함한다.

## 소고기 버섯솥밥 · B-28

`beef-pot-rice.webp`는 사용자가 지정한 [달항아리 시안](https://hankki-dalhangari.eongyeonglee95.chatgpt.site) v1의 `assets/sot.webp` 원본이다. 삭제 전 1983×793 이미지를 홈과 레시피북에서 그릇 중심으로 배치하고 ‘AI 예시’로 표시한다. 전문가 원문에 실린 사진으로 소개하지 않는다.

## 오늘 한끼 대표 사진 · B-29

2026년 12월 15일 [공용 사진 규약](../../PHOTO_GUIDE.md)에 맞춰 내장 ImageGen으로 세 장을 만들었다. 위 솥밥 원본을 매번 첨부했다. [생성 당시의 메뉴별 프롬프트와 원본 파일명](home/prompts-v1.json)은 이력을 확인할 때 쓴다. 다음 작업은 공용 규약에서 시작한다.

| 요리 | 오늘 한끼 파일 | 레시피 ID |
|---|---|---|
| 간장 닭다리구이 | soy-chicken.jpg (삭제) | `preview-chicken` |
| 소고기 버섯솥밥 | beef-pot-rice.webp (삭제) | `house-beef-pot-rice` |
| 배추 된장국 | cabbage-soup.jpg (삭제) | `preview-cabbage` |
| 달걀볶음밥 | egg-rice.jpg (삭제) | `egg-rice-wtable` |

새 사진 세 장은 1586×992 PNG에서 1120×700 JPEG로 내보냈다. B-29의 대표 사진과 추천 목록에서 ‘AI 예시’로 표시했다. B-30부터 홈의 연결과 세 장의 사전 캐시를 해제했다. 파일과 프롬프트는 보존한다.

## 오늘 한끼 대표 사진 비교

아래는 **교체 전** B-29 진단 기록이다. 2026년 12월 15일 미리보기의 기본 예시 가족으로 확인했다. 추천 순서는 재료와 기록에 따라 달라진다. 화면 폭 390px에서 대표 사진은 모두 350×219px이고 색상 필터는 없다.

| 순서와 캡처 | 실제로 불러온 사진 | 보이는 차이 |
|---|---|---|
| [1/4 간장 닭다리구이](../../reviews/B-29/2026-12-15-photo-sources/1.png) | `soy-chicken-thumb.jpg` 720×450 | 비스듬히 내려다본 접시와 회색 식탁이 가로 틀에 들어간다. |
| [2/4 소고기 버섯솥밥](../../reviews/B-29/2026-12-15-photo-sources/2.png) | `beef-pot-rice.webp` 1983×793 | 오른쪽의 솥을 중심으로 왼쪽에 식탁이 보인다. |
| [3/4 배추 된장국](../../reviews/B-29/2026-12-15-photo-sources/3.png) | `tableware/doenjang-soup.jpg` 418×418 | 연녹색 바닥에서 수직으로 찍은 냄비다. 위아래가 잘린다. |
| [4/4 달걀볶음밥](../../reviews/B-29/2026-12-15-photo-sources/4.png) | `egg-rice.jpg` 720×720 | 흰 그릇의 위아래가 잘려 노란 밥이 화면을 거의 채운다. |

달걀볶음밥에는 같은 이름의 사진이 두 장 있다. [레시피 목록](../catalogue.js)의 외부 레시피에는 [기존 프롬프트](menu-prompts.json)로 만든 [흰 그릇 사진](egg-rice.jpg)이 지정돼 있다. [홈 사진 선택 함수](../app.js)의 `recipeImage`가 이 사진을 먼저 쓰고 [가로 틀](../identity.css)에 맞춰 원본 높이의 62.5%만 보여 준다.

요리 폴더에서 `npm run photo:dish -- "달걀볶음밥" --course 한끼 --brief`를 실행하면 [현재 생성 규칙](../../lib/dish-photo.mjs)이 고른 [파란 테두리 그릇](tableware/egg-rice.jpg)과 지시문을 확인할 수 있다. 이 명령은 이미지를 만들지 않는다. [서버](../../lib/thumbnails.mjs)도 같은 이름의 기본 사진이 있으면 그 경로부터 반환한다. 생성 문구만 바꿔도 홈에 지정된 사진은 그대로 남는다.
