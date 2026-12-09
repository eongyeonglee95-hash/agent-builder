# 시안 이미지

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
