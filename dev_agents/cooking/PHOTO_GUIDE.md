# 우리집 한끼 · 오늘 한끼 사진 규약

2026년 12월 18일 · TD-01 · [개발 앱](http://127.0.0.1:4197/#home) · [대표 사진 검수 기준](#home-photo-review) · [30가지 요리 비교](docs/home-photos/preview-30.html) · [B-57 검수](reviews/B-57.json)

오늘 한끼는 **가족이 먹은 음식과 남긴 말**을 우선한다. 스와이프로 추천을 바꿀 때도 검은 바탕과 큰 사진을 유지한다. 대표 사진은 메뉴별로 미리 검수해 재사용한다. 홈을 열거나 추천을 넘길 때 이미지를 생성하지 않는다.

## 관리자 사진 검수 · B-60

[사진 검수](https://our-table.fly.dev/admin/photos)에서 관리자 암호로 들어간다. [Stitch 예시](https://stitch.google.com/projects/747046202736251583?node-id=node_10112141138206329030)는 내장 사진 12장으로 동작을 확인하는 별도 화면이다.

- 기본 음식·재료 사진과 외부 레시피 사진, 서버에서 생성한 썸네일을 원본 주소별로 모은다. 이름을 복구할 수 없는 예전 썸네일은 ‘이전 생성 사진’과 식별자로 표시한다. 가족이 직접 올린 사진과 앱 장식은 수집하지 않는다.
- 사진을 눌러 원본, 해상도, 사용처를 확인한다. 여러 장은 왼쪽 위 체크박스로 고른다. 검색하거나 분류를 바꾸면 선택이 해제된다. 외부 사진은 보이는 순서로 불러온다. 로딩 실패는 불러오기를 시도한 사진 기준이다.
- 관리자 ‘좋아요’는 해당 사진에 대한 판정이다. 가족의 요리 평가, 저장 목록, 추천 순위를 변경하지 않는다. 처음에는 미검수로 보이며 이전 CSV의 사용자·AI 판정은 별도로 보존한다.
- ‘품질 저하로 제외’에서 사유와 고칠 점을 기록하고 ‘운영에서 제외’를 누른다. 최대 100장까지 가족 앱에서 즉시 숨긴다. 원본과 검수 이력을 보관하며 ‘제외됨’에서 복원하면 미검수 상태가 된다. 가족 사진이 있으면 계속 우선한다.
- 운영 검수 상태와 정적 파일 검사 결과는 구분한다. 내장 사진은 파일 경로와 내용, 외부 사진은 주소, 서버 생성 사진은 캐시 ID로 구분한다. 외부 주소의 내용만 바뀌어도 제외는 유지된다.

## 관리자 재생성 · B-62

1. 한 장을 열어 ‘품질 저하로 제외’에서 ‘제외하고 다시 만들기 · 유료 1장’을 누르면 사진을 숨기고 후보 한 장을 요청한다. 생성 요청을 접수할 수 없으면 둘 다 실행하지 않는다. 접수 후 생성에 실패하면 제외는 유지한다. 일반 제외·여러 장 제외·홈 열기에는 생성 비용이 들지 않는다.
2. **이미 제외한 사진도 복원할 필요가 없다.** ‘제외됨’에서 해당 사진을 열고 ‘사진 다시 만들기’를 누른다. 제외하지 않고 기존 사진을 유지하면서 후보만 만들 수도 있다. 이름이 없는 예전 사진은 이름과 종류를 먼저 지정한다.
3. 해당 사진의 최근 피드백 최대 5건과 새 지시, 연결된 공개 레시피의 재료·조리법을 활용한다. 동일 사진을 여러 메뉴가 쓰면 공통 요리를 요청한다. 요리는 달걀볶음밥의 식기·식탁과 닭구이의 빛·질감을 함께 참고한다. 재료는 별도로 만든다. 피드백에 개인정보를 적지 않는다.
4. ‘새 후보’에서 진행 중인 작업과 관리자 전용 후보를 본다. 후보가 준비되면 원본과 양옆, 음식 질감, 메뉴 일치 여부를 비교한다. ‘운영에 적용’ 후 ‘적용 확정’으로 같은 사진을 사용하는 곳만 교체한다. 이전 상태는 ‘이전 사진으로 되돌리기’로 복원하며 당시 제외 상태도 복원한다. ‘후보 버리기’는 후보 파일만 지우고 피드백을 보관한다. 새 생성은 매번 별도 유료 요청이다.

## 오늘 한끼와 식사 기록

1. 오늘 한끼에서는 한 메뉴를 크게 추천한다. 같은 요리의 식사 기록을 최근 순으로 살펴 가족이 직접 첨부한 사진이 있으면 그중 가장 최근 사진을 쓴다. 다른 요리의 메모를 가져와도 그 사진까지 가져오지 않는다.
2. 기록에 사진이 없으면 직접 등록한 레시피 사진을 쓴다. B-51부터 추천 화면에 한해 둘 다 없을 때 같은 메뉴의 기존 예시 사진을 사용할 수 있다. 생성한 예시에는 ‘AI 예시’를 표시한다. 음식이 다른 사진을 가져오거나 가족 기록에 예시 사진을 저장하지 않는다.
3. 가족 사진은 원본 비율을 지킨다. 예시 사진은 검은 바탕에서 음식이 가운데에 오도록 배치한다. 적합한 사진이 없을 때도 메뉴명과 레시피 버튼을 유지한다. 마지막 장에는 기한이 가까운 재료와 다른 요리를 보여 준다.
4. 식사 기록에는 그날 직접 붙인 사진만 보여 준다. 레시피북과 검색, 상세에서 기존 생성 이미지를 쓰는 곳은 ‘AI 예시’를 유지한다.
5. 식사 사진과 가족 메모를 이미지 생성 도구에 보내지 않는다. 사진은 기기에서 줄여 기록과 함께 저장한다. 가족 공유를 켠 앱에서는 기록과 함께 동기화한다. 예시 미리보기에서는 이 브라우저에만 남는다.

<a id="home-photo-height"></a>
## 메인 화면 정책 · 추천 1~4번의 사진 높이

같은 기기와 화면 방향에서는 **사진 영역의 시작점과 높이를 네 장 모두 동일하게** 유지한다. [porcelain.css](mobile/porcelain.css)의 `--photo-height`로 높이를 정한다. **음식과 그릇 전체를 보여 준다. 원본과 실제 홈 모두 왼쪽이나 오른쪽이 조금이라도 잘리면 FAIL이다.** 그릇이 여러 개면 대표 요리를 담은 그릇을 기준으로 맞춘다. 로고와 제목, 어두운 그라데이션이 주재료를 가리지 않는지 확인한다.

[food-photos.js](mobile/food-photos.js)의 `bounds`에 사진 파일별로 주인공 그릇의 왼쪽·위·오른쪽·아래 좌표를 원본의 백분율로 기록한다. 돼지고기 숙주덮밥은 앞쪽 그릇이 기준이다. 사진을 교체할 때마다 좌표를 다시 검수한다. 기준을 정하지 않은 사진과 가족 사진은 원본 전체를 비율대로 맞춘다. 닭다리구이는 사용자가 선택한 기존 세로 구도를 보존한다.

블랙 배경, 점 표시, 요리명과 레시피 버튼의 기준선은 메모 유무에 따라 움직이지 않는다. 내용이 길면 잘리지 않게 한다. 5번째 장은 기한이 가까운 재료와 다른 추천을 보여 주는 목록이다.

요리 사진이 제외됐거나 열리지 않으면 ‘완성 사진 준비 중’과 메뉴명, 레시피 버튼을 유지한다. 재료 사진을 메인 요리 자리에 쓰지 않는다. 승인된 새 버전은 ‘AI 예시’로 표시한다.

메인을 바꿀 때마다 [검사 코드](verify-porcelain.cjs)로 화면 너비별 사진의 상단·높이, 점 표시, 제목, 버튼의 좌표를 비교한다. 스와이프 전후 캡처를 열어 음식 구도와 하단 탭 간격도 확인한다.

### B-67 · OpenAI API와 제미나이 사진 비교

앱의 영수증·장보기 인식, 새 썸네일, 관리자 사진 후보는 기존 OpenAI API 경로를 유지한다. 제미나이는 사진 비교용으로만 썼다. Gemini 웹에 공용 닭구이 원본과 조리 설명만 보냈고 가족 자료나 키는 보내지 않았다. 로컬 서버 설정에서 OpenAI 키를 찾지 못해 새 유료 호출은 하지 않았다. 이번 대조군은 이전 내장 ImageGen v07이다. 두 쪽의 생성 문구와 시도 횟수가 달라서 이 결과로 API 모델의 우열을 정할 수 없다.

[사진 비교](http://127.0.0.1:4201/photo-review/#3) · [로컬 파일](docs/home-photos/compare-b67.html) · [생성 문구](reviews/B-67/2026-12-18-compare/generation.json) · [판정표](reviews/B-67/2026-12-18-compare/verdicts.json). 비교판은 `node docs/home-photos/compare-b67.mjs`로 실행한다. 같은 예시 브라우저에서 [기존 배치](docs/home-photos/compare-b64.css)에 [작은 화면 표시 위치](docs/home-photos/compare-b67.css)를 적용해 캡처했다. 비교판의 A/B 선택은 브라우저에만 저장하며 앱의 사용자 승인으로 간주하지 않는다.

12월 18일 사용자는 **소고기미역국은 둘 다 아쉽고, 된장 두부찌개는 B가 더 좋다**고 답했다. 미역국 A(제미나이 NB02)와 B(내장 ImageGen v07)는 해당 원본만 제외한다. 첫 미역국 NB01은 비교판에 없었다. [두부찌개 B](reviews/B-67/2026-12-18-compare/tofu.png)는 나노바나나 3 NB01이다. 다음 OpenAI 사진에서는 이 사진의 두부 입자와 된장 국물의 농도를 참고한다. B의 선호를 앱 적용 승인으로 기록하지 않고 A의 판정도 비워 둔다.

제미나이 첫 미역국은 양옆이 잘려 비교에서 제외했다. 수정본은 고기 가닥이 실로 묶인 것처럼 보인다. 된장 두부찌개는 두부가 풀어진 국물과 김치의 질감이 조리법에 가깝다. 세 원본 모두 오른쪽 아래 별 표식이 있어 비교 자료로만 남겼다. 다음에 관리자에서 OpenAI 후보를 만들 때 미역국은 한 덩어리로 뭉치지 않은 양지와 국물에 잠긴 잎을, 된장 두부찌개는 잘게 푼 두부와 고기 사이로 보이는 옅은 된장 국물을 함께 확인한다.

#### B-67 두부찌개 사진 만들기

[선택한 B 문구](lib/soup-photo.mjs)를 **된장 두부찌개**의 기본값으로 쓴다. 오늘 한끼와 관리자 후보는 세로 3:4, 요리 썸네일은 같은 내용의 정사각형이다. 관리자는 단일 레시피 `fsk-137`일 때만 이 문구를 쓰고 기존 조리법과 수정 의견을 덧붙인다. 이름으로 요청할 때는 띄어쓰기를 무시하며 완성 모습을 따로 적으면 그 설명을 우선한다. 앱의 OpenAI API 경로와 저장된 사진은 유지한다.

- `npm run --silent photo:home -- --request "된장 두부찌개"`로 홈 요청을, `npm run --silent photo:dish -- "된장 두부찌개" --brief`로 썸네일 요청을 확인한다. 두 명령 모두 이 옵션에서는 비용이 들지 않는다.
- `npm run --silent photo:nano -- "된장 두부찌개"`는 제미나이 비교용 문구와 첨부할 공용 닭구이 경로만 출력한다. 다른 국이나 찌개는 `--appearance`로 실제 조리법과 완성 모습을 적는다. 미역국 탈락본의 문구는 기본값으로 쓰지 않는다.
- 실제 비교용 사진 한 장이 필요할 때만 `GEMINI_API_KEY`가 설정된 환경에서 `npm run photo:nano -- "된장 두부찌개" --generate`를 실행한다. [Google 이미지 생성 API](https://ai.google.dev/gemini-api/docs/image-generation)를 한 번 호출하며 비용이 발생할 수 있다. 공용 참고 이미지 한 장과 입력한 설명만 보내므로 설명에 가족 정보는 넣지 않는다. 결과는 `.data/nano-banana/`에 새 파일로 저장한다. 검수표·운영 앱·기존 캐시에는 등록하지 않는다.
- `node verify-nano-banana.mjs`는 B 원문과 실제 요청 문구를 대조하고, 외부 요청을 모의 응답으로 바꿔 저장과 관리자 후보 생성을 검사한다.

<a id="photo-audit"></a>
## 다음 세션에서도 지킬 사진 점검 순서 · B-58

1. **사용자 판정을 파일 단위로 남긴다.** [기존 검수표](docs/home-photos/review-100.csv)의 해당 버전에 기록한다. 후보 목록 밖의 사진과 공용 이미지는 [별도 판정표](docs/home-photos/other-versions.csv)에 둔다. AI 판정을 보존한다. 사용자 FAIL은 같은 파일을 쓰는 모든 레시피에 적용한다. 사용자 PASS는 레시피 ID와 사진 내용이 모두 맞을 때만 인정한다. 배포용으로 별도 변환한 파일은 원본과 대조한 뒤 적용본 SHA-256을 적는다. 바뀔 수 있는 외부 URL만으로 PASS를 부여하지 않는다.
2. **두 생성 경로를 함께 확인한다.** [공통 참고 사진과 문구](lib/dish-photo.mjs)를 메인 생성 요청과 서버의 새 요리 썸네일이 공유한다. 달걀볶음밥의 잔점 있는 아이보리 식기와 밝은 리넨, 비스듬한 시점을 유지하고 메뉴에 맞춰 깊이를 조절한다. 메인은 세로, 썸네일은 정사각형이다. 식재료 인식·재료 사진은 별개다. `node verify-thumbnails.mjs`로 외부 요청 없이 실제 전송 문구와 첨부 파일을 시험한다. 문구를 바꿔도 기존 파일과 캐시는 자동 교체되지 않는다.
3. **추천 대상 전체를 확인한다.** `npm run photo:audit`는 기본 레시피별로 홈에서 선택하는 사진 경로를 조사한다. `npm run --silent photo:audit -- --json`은 ID별 상세 결과를 출력한다. `--strict`는 전용 사진이 없거나, 탈락·보류·미검수 경로가 남으면 종료 코드 1을 돌려준다. 이 검사는 파일 출처와 판정 이력을 확인한다. 새 사진의 미감과 일치 여부는 [전담 검수](#home-photo-review)를 거친다.
4. **추천 순서를 고정하지 않은 화면도 본다.** 예시 가족의 재료와 기록을 바꿔 실제 추천 네 장을 한 묶음으로 확인한다. 같은 이름의 다른 조리법, 외부 사진, 목록용 사진, 이미지 로딩 실패, 가족 사진 우선 표시를 포함한다. 달걀볶음밥과 비교해 식기·식탁·빛·각도·음식 크기와 양쪽 끝을 확인한다. 원본·실제 화면 검수와 파일 점검을 따로 기록한다.
5. **보고 범위를 구분한다.** 배포 성공 여부, 생성한 묶음의 검수 결과, 전체 추천에서 남은 문제를 구분한다. 실패한 사진과 연결된 레시피 수를 함께 적고, 미검수나 사용자 FAIL이 남아 있으면 전체 사진 품질을 통과로 표시하지 않는다. 일반 배포는 사진 문제를 경고하며, 추천 순위·가족 기록·기존 사진을 임의로 바꾸지 않는다.

운영 v46에서 예시 레시피를 제외한 166개를 대조했다. 사용자 PASS 1개, AI PASS만 있는 29개, 사용자 FAIL 사진을 쓰는 10개, 현재 파일에 대한 판정이 없는 126개였다. 사용자 FAIL 세 장은 닭갈비볶음면과 된장국 각 한 개, 콩나물밥 여덟 개에 연결됐다. 밥솥 콩나물밥 전용 사진은 다른 파일이다. 이 숫자는 12월 18일 기준이며 이후에는 검사 결과를 다시 확인한다.

## 대표 사진 준비와 검수 · B-53

1. **먼저 선별한다.** 메인 후보에서 완성 사진이 없는 요리, 주재료가 잘리거나 메뉴와 맞지 않는 사진, 자주 노출되는 저해상도 사진 순으로 검토한다. 사진이 없다는 이유로 가족에게 필요한 메뉴를 추천에서 빼지 않는다.
2. **한 요리씩 준비한다.** [간장 닭다리구이](mobile/assets/home/chicken.jpg)의 옆에서 들어오는 빛, 따뜻한 색과 음식의 질감을 기준으로 삼는다. 실제 재료·조리법에서 완성 모습과 빠져야 할 재료를 추린다. 예를 들어 볶음밥은 밥알과 달걀, 맑은 국은 국물과 건더기, 구이는 노릇한 표면과 촉촉한 단면이 보이는지 확인한다.
3. **메인 사진 생성에는 [달걀볶음밥](mobile/assets/home/egg-rice.jpg)과 [닭다리구이](docs/home-photos/chicken-reference.jpg)를 이 순서로 첨부한다.** 그릇과 식탁은 첫 사진, 빛과 질감은 두 번째 사진을 따른다. `npm run --silent photo:home -- --main --request "돼지고기 숙주덮밥"`으로 이미지 생성 도구에 넘길 문구와 첨부 파일 배열을 받는다. 새 요리는 `--appearance`로 완성 모습을 지정한다. 명령 자체는 생성 요청을 보내지 않는다. 정사각형 목록 사진용 `photo:dish`와 구분한다. 가족 자료는 전달하지 않는다.
4. **검수한 사진만 쓴다.** 320·390·430px 및 높이 738px의 데스크톱 창에서 요리명, 원재료, 초점, 그릇 끝, 가려짐을 확인한다. 메뉴가 다르거나 원본에서 음식이나 그릇이 잘렸다면 교체한다. 홈에서만 잘리면 배율과 위치를 조정한 후 다시 검수한다. 확정한 파일을 `homeRecipes`에 레시피 ID로 등록하고 **AI 예시** 표시를 확인한다. [개발 계획](PLAN.md#frontend)에 따라 Stitch의 별도 시안에도 동기화한다.

<a id="v46-feedback"></a>
## 운영에서 추천된 네 장 · 12월 18일 사용자 판정

운영 v46에서 사용자가 본 네 장 중 달걀볶음밥만 통과했다. 아래 관찰은 운영 사진과 화면을 대조한 결과다. 사용자 판정은 화면에 나온 사진에만 적용한다.

| 메뉴 | 사용자 판정 | 실제로 나온 사진과 관찰 |
| --- | --- | --- |
| 닭갈비볶음면 | FAIL | `fsk-305`의 320×320 공공 레시피 사진. 접시가 작고 체크무늬 천과 포크가 시선을 끈다. |
| 된장국 | FAIL | [fsk-37 v02](mobile/assets/home/recipes/fsk-37.webp). AI 검수는 통과했지만 어두운 나무 식탁, 광택이 강한 버섯과 짙은 국물의 인상이 달걀볶음밥과 다르다. |
| 달걀볶음밥 | PASS | [기존 메인 사진](mobile/assets/home/egg-rice.jpg). 잔점이 있는 크림색 도자기, 밝은 리넨과 부드러운 옆빛, 밥알이 선명한 구도를 비교 기준으로 삼는다. |
| 콩나물밥 | FAIL | [418×418 목록용 사진](mobile/assets/tableware/sprout-rice.jpg). 파란 테두리와 수직 구도가 보인다. 화면만으로 세부 레시피 ID는 특정할 수 없다. [밥솥 버전 전용 사진](mobile/assets/home/recipes/sprout-cooker.webp)의 사용자 판정은 비워 둔다. |

예시 전용 레시피를 제외한 기본 추천 대상 166개 중 30개는 새 사진, 4개는 기존 메인 사진을 쓴다. 나머지는 외부 사진 118개, 식기 목록 사진 13개, 기타 내장 사진 1개다. 가족 기록과 직접 등록한 레시피는 집계에서 뺐다. 다음 검수에서는 한 장씩 본 결과와 함께 실제 추천 네 장을 연달아 비교한다. 같은 이름의 다른 조리법, 대표 사진이 없는 경우, 그릇·배경·광원·촬영 각도의 변화와 좌우 잘림을 점검한다.

## 오늘 한끼에 적용한 30장 · B-57

[사진별 홈 캡처](docs/home-photos/preview-30.html) · [전체 비교](reviews/B-57/2026-12-18-r1/all.jpg) · [검수표](docs/home-photos/review-100.csv) · [Stitch 별도 화면](https://stitch.google.com/projects/747046202736251583?node-id=node_10619333908663375920)

메인 디자인 승인 후 [운영 v46](https://our-table.fly.dev/#home)에 대표 사진 30장을 반영했다. [운영 검수 기록](reviews/D-19.json)에 실제 화면을 남겼다. 개별 사진의 사용자 판정과 휴대폰 확인은 따로 관리한다.

소갈비찜 v03을 재사용하고 29장에는 [공통 문구와 메뉴별 묘사](docs/home-photos/batch-30.json)를 사용했다. 두 참고 사진을 순서대로 첨부한다. 소갈비찜은 그릇 전체가 보이는 구도, 간장 닭다리구이는 빛과 질감의 기준이다. 생성할 때 `{menu}`와 `{food}`에 해당 값을 넣는다.

같은 이름이어도 레시피 ID가 일치할 때만 새 사진을 쓴다. 가족 사진이 우선이고, 블랙 홈의 네 추천과 마지막 재료 목록은 그대로다. [검사 코드](verify-home-batch.cjs)는 예시 데이터에서 각 메뉴를 첫 자리에 놓고 앱의 사진 선택과 표시를 확인한다. 4197 실행 후 `node verify-home-batch.cjs`와 `BROWSER=webkit node verify-home-batch.cjs`로 확인한다. 끝에 저장 폴더를 붙이면 메뉴별로 네 크기의 캡처가 남는다.

서비스 워커는 `homeFiles` 목록을 공유한다. 파일을 바꾸면 [sw.js](mobile/sw.js)의 캐시 버전을 올리고 오프라인에서 실제 이미지가 열리는지도 확인한다. 같은 구도일 때만 기존 배치 값을 쓰고 재료가 그릇보다 위에 있으면 보쌈처럼 별도 좌표를 지정한다.

`node verify-photo-catalogue.cjs`는 기본 레시피 목록과 내장 사진을 검사한다. `node verify-photo-catalogue.cjs /tmp/hankki-photo-review --online`은 메인 후보의 공개 사진까지 브라우저로 열어 비교 화면과 `catalogue.json`을 만든다. 자동 검사는 파일이 열리는지와 크기를 판별한다. 음식 일치 여부와 먹음직스러운지는 비교 화면에서 직접 판단한다.

12월 16일 기본 레시피 430건 중 메인 후보는 169건이었다. 완성 사진이 연결된 156건의 사진 146장을 중복 없이 열어 봤다. 이 중 117장은 짧은 변이 480px 미만이었다. 해상도는 재검토 표식으로만 쓴다. 대표 사진이 없는 13건은 소갈비찜·돼지갈비찜·수육·김치찜·닭볶음탕·찜닭·장조림·육개장·감자탕·닭백숙·갈비탕·닭한마리·보쌈이다.

```home-photo-main
Create a portrait food photograph of {{dish}} for a Korean family dinner app. {{appearance}}
{{style}}
Use the second reference only for appetizing textures and the direction of the daylight. Do not copy the chicken or sauce. Serve only the requested dish. Preserve the ingredients and cooking method.
Keep the entire vessel, its rim and the food inside the frame. Show a narrow continuous strip of tabletop beyond both the left and right edges. Fill the vessel generously and show the main ingredient large enough for its texture to be clear on a small phone screen. Never crop either side of the vessel. Use a 3:4 portrait composition, ideally 1200 by 1600 pixels or larger. Center the food slightly above the middle. Leave the top and bottom clear for interface elements. No text, logos, hands, decorations or extra dishes.
```

## 사진 후보 비교 · B-54

12월 17일 [닭다리구이 원본](docs/home-photos/chicken-reference.jpg)을 첨부해 [소갈비찜, 육개장, 돼지고기 숙주덮밥과 소갈비찜의 넓은 구도](reviews/B-54.json)를 만들었다. [당시 생성 문구](docs/home-photos/trial-01.json)에서 ①~③은 공통 문구 뒤에 요리별 설명을 붙였다. ④는 ①과 닭다리구이 원본을 순서대로 첨부했다. 사용자가 PASS로 선택한 사진만 메인 적용 후보로 삼는다. 후보 비교 중에는 기존 사진과 Stitch 시안을 유지한다.

<a id="home-photo-review"></a>
## 대표 사진 검수 기준 · B-56

**먼저 왼쪽 끝과 오른쪽 끝을 각각 확인한다.** 원본이나 홈 화면 한 곳에서라도 음식이나 그릇이 한쪽이라도 잘리면 즉시 FAIL이다. 흐리게 늘린 배경은 그릇의 연장으로 인정하지 않는다. 사진 끝에 그릇이 닿으면 원본 배율로 외곽선을 확인한다. 외곽을 판별할 수 없으면 보류한다.

**양쪽에 좁은 여백을 남기고 그릇 안의 음식을 크게 담는다.** 졸인 고기의 결, 구운 면의 빛, 국물 위 건더기가 작은 화면에서도 보여야 한다. 여백이 넓어 음식이 작아 보일 때도 그릇을 자르는 확대는 금지한다. 그릇 안에 주재료가 더 크게 담긴 구도를 제안한다.

| 순서 | 확인할 근거 |
| --- | --- |
| 원본 | 메뉴와 레시피의 주재료·조리법이 완성 모습과 맞는지 확인한다. 실제로 보이는 재료, 초점이 잡힌 곳, 빛·색·수분감, 잘린 부위를 적는다. 사진만으로 확인할 수 없는 양념은 추측하지 않는다. |
| 실제 홈 | 320×640, 390×844, 430×932, 1440×738에서 로고·아이콘·표시·점·제목·그라데이션과 주재료의 겹침을 확인한다. 그릇 테두리와 흐린 배경을 제외하고 음식이 얼마나 크게 보이는지 같은 화면끼리 비교한다. 원본과 홈 중 어디에서 문제가 생겼는지 구분한다. |
| 판정 | 원본과 모든 화면에서 음식과 그릇이 온전히 보이고, 메뉴와 조리 특징이 맞고 주재료가 먹음직스럽게 보일 때만 PASS다. 잘림, 메뉴 불일치, 가림·흐림, 여백 탓에 주재료가 작아져 질감을 알아보기 힘든 경우는 FAIL이다. 확실한 결함이 없는데 증거나 캡처가 부족하면 보류한다. 원본이 없으면 미검수로 두고 판정 칸은 비운다. |

### 검수 완료 조건

구도와 질감은 [소갈비찜 v03 원본](reviews/B-56/2026-12-17-r3/galbijjim-v03.png)과 [작은 화면 비교](reviews/B-56/2026-12-17-r3/comparison.png)를 함께 참고한다. 간장 닭다리구이는 빛과 색, 질감의 기준이다. [v03 생성 문구와 첨부 순서](docs/home-photos/galbijjim-v03.json)는 이 사진에만 해당한다.

검수한 뒤 바로 고칠 수 있는 배치 문제는 해당 사진에 맞는 `bounds`를 로컬에서 시험한다. 원본 문제라면 허용된 제작 범위 안에서 새 버전으로 수정한다. 변경 후에는 네 크기를 다시 확인하고 버전별 기록과 칸반 캡처를 연결해 실제로 열리는지 확인한다. AI 판정과 사용자 선택은 따로 남긴다.

### 다음 묶음도 블라인드로 검수하기

1. 준비 담당자가 이 규약과 후보 목록을 읽고 사진 버전별 원본과 레시피를 대조한다. 실제 홈에서 같은 자리와 배율로 각 후보를 캡처한다. 가족 자료는 쓰지 않는다.
2. 매번 무작위 ID를 새로 발급하고 순서를 섞는다. ID별 메뉴명·재료·조리 단계와 익명 원본·캡처 경로만 `manifest.json`에 담는다. 원래 순번, 파일명, 버전, 이전 판정, 생성 문구와 대조표는 전달하지 않는다.
3. 이전 대화를 상속하지 않은 [전담 에이전트](../../.codex/agents/home-photo-reviewer.toml)에 익명 묶음만 전달한다. 이 가이드와 칸반에는 정답이 있어 준비 담당자만 읽는다. 에이전트가 모든 관찰과 AI 판정을 먼저 새 파일에 확정한다.
4. 준비 담당자가 익명 ID로 대조표를 열어 [버전별 기록](docs/home-photos/review-100.csv)에 연결한다. 사용자 판정은 명시된 경우에만 별도로 쓴다. 기준이 바뀌면 이전 판정과 새 AI 판정을 구분한다. 과거 PASS만으로 적용하지 않는다. 사진을 바꾸면 같은 메뉴에 새 버전을 추가한다.

[네 장의 검증 결과와 다음 검수 순서](docs/home-photos/review-trial-01.md) · [100개 후보](docs/home-photos/menu-100.md)

## 시안과 대조하기 · B-48 당시 기준

`node prototypes/hankki/preview.mjs --stitch`를 실행하면 4197 포트에서 예시 식사 기록에만 시안의 닭다리구이 사진이 들어간다. 일반 미리보기와 가족 앱에는 이 사진을 넣지 않는다. 세로 사진은 아래를 어둡게 해 글씨와 겹쳐도 읽을 수 있게 한다. 가로 사진은 설명을 사진 아래에 둔다. 레시피 상단에는 같은 사진 일부를 가로로 잘라 보여 준다.

## 추가와 검수

[식사 기록](http://127.0.0.1:4185/#notes)에서 날짜를 고르고 **기록하기 → 식사 사진 추가 → 기록 저장** 순으로 남긴다. 기록 옆 연필을 누르면 사진을 바꾸거나 뺄 수 있다. 조리 후 평가할 때도 사진을 넣을 수 있다. 최근 이틀과 오늘 먹은 메뉴는 추천에서 빠지므로 같은 메뉴의 사진을 확인할 때는 사흘 이상 지난 예시 기록을 쓴다.

[사진 선택과 시간 계산](mobile/meal-book.js) · [화면과 입력 처리](mobile/app.js) · [검수 코드](verify-home-photo.cjs)

요리 폴더에서 `node prototypes/hankki/preview.mjs`로 미리보기를 켜고 다른 터미널에서 `APP_ONLY=1 node verify-home-photo.cjs`를 실행한다. 테스트용 그림으로 사진 추가, 비율, 삭제, 새로고침과 사진 없는 화면을 확인한다. 320·390·430px에서 첫 화면과 맨 아래를 직접 열어 보고 칸반에 검수 결과를 남긴다. 실제 가족 사진은 검수 자료로 쓰지 않는다.

## B-29 보관본 · 과거 시안 재현용

아래 기준과 프롬프트는 이전 시안의 생성 이력이다. 오늘 한끼 기본 화면에는 적용하지 않는다. 이전 시안 재현을 요청받았을 때만 `npm run photo:home -- --legacy "달걀볶음밥"`으로 문구를 확인한다. 이 명령은 기준 사진 경로와 문구만 출력한다.

![기존 시안의 기준 사진](mobile/assets/beef-pot-rice.webp)

솥밥의 아이보리 식탁과 자연광을 맞췄다. 45~60도로 내려다본 가로 8:5 구도에서 그릇은 너비의 65~75%를 차지했다. [당시 생성한 사진과 문구](mobile/assets/home/prompts-v1.json) · [이전 검수 화면](reviews/B-29.json)

```home-photo
Edit the attached Korean home dining photograph to show {{dish}}. Replace the main pot and its entire contents. {{appearance}}
Keep the warm ivory stone table, soft daylight from the upper left, natural shadows toward the lower right, neutral whites and the realistic textures of the reference. Keep the light oatmeal linen, a glimpse of brass cutlery at the far right and a softly blurred white vase near the upper left. Other props stay quiet and at the very edges. Do not carry over the reference toppings.
Reframe as a single landscape 8:5 photograph, looking down from 45–60 degrees above the table. Remove the wide empty area on the left. Center the entire serving vessel just slightly right of center. Its full width including handles should occupy 65–75 percent of the image width. Leave breathing room above and below the whole rim, with the main food clear of both lower corners for app controls.
Make a modest, freshly cooked Korean home meal, with natural irregular shapes, restrained saturation, true textures and delicate highlights. No text, graphics, watermarks, people, collage, flat colored backdrop, vertical overhead view or extreme close-up.
```
