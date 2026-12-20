# 우리집 한끼 — 가족용 온라인 배포

> 이 문서는 한 가족이 함께 쓰는 서버의 운영 절차다. 다른 가구를 초대하기 전에는 [서비스 고도화 가이드](SERVICE_GUIDE.md)에서 계정과 가구별 데이터 분리, 복구 시험 항목을 확인한다.

## 요청할 때만 배포하기

[로컬 홈](http://127.0.0.1:4197/#home) · [로컬 레시피](http://127.0.0.1:4197/#recipe?id=house-grilled-chicken&from=home) · [운영](https://our-table.fly.dev/#home)

사진 품질은 [배포 전 점검](PHOTO_GUIDE.md#photo-audit)에서 따로 보고한다. `plan`과 `deploy`는 배포 후보에서 추출한 기본 레시피와 사진 선택 코드를 로컬 최신 판정표와 대조한다. Node.js와 두 CSV가 필요하다. 경고는 사진을 자동 교체하거나 일반 배포를 중단하지 않는다. `npm run photo:audit -- --strict`는 현재 작업 폴더의 사진 경로만 따로 검사할 때 쓴다.

- **개발과 검수**는 이 폴더에서 `node prototypes/hankki/preview.mjs --stitch`로 실행한다. 가족 암호 없이 예시 자료로 확인하고 장보기와 기록은 이 브라우저에만 저장한다. 변경에 맞춰 `node verify-porcelain.cjs`와 `BROWSER=webkit node verify-porcelain.cjs` 등을 실행한다. 가족 공유는 임시 DB로 `node verify-sync.cjs`에서 검사한다.
- **운영 배포**는 명시적으로 요청받을 때만 실행한다. Fly 대상은 도쿄의 `our-table` 한 곳이며 기존 머신 한 대와 `hankki_data`를 유지한다. 가족 암호 등록, 직전 릴리스와 복구 이미지를 확인한다. 커밋·푸시만으로 배포되지 않는다.
- 로컬 검수 커밋을 `reviewed`, 운영 후보를 `sha`에 전체 SHA로 지정한다. `bash scripts/deploy.sh plan main "$sha" "$reviewed"`로 Dockerfile, fly.toml, 패키지, 서버와 실행 파일을 비교한다. 다르면 후보를 다시 검수한다. 예전 인자 없는 배포 스크립트는 사용하지 않는다.
- 후보를 원격 main에 반영한 후 `bash scripts/deploy.sh deploy main "$sha" "$reviewed"`로 배포한다. 이미 같은 버전이면 `bash scripts/deploy.sh verify main "$sha"`만 실행한다. 커밋 표시와 상태, 로그인 설정, 공개 파일과 화면을 확인하고 카드에 기록한다.

사진 생성 기준만 배포할 때는 현재 운영 커밋의 바로 다음 커밋으로 사진 모듈만 수정한다. 검수한 커밋을 main에 병합한 뒤 `plan`과 `deploy`에 `--photo-main "$main_sha"`를 붙인다. 배포 도구는 현재 운영 버전과 검수본의 부모가 일치하고, 세 사진 모듈 외에는 변경이 없고, 검수본이 지정한 main에 병합됐는지 확인한다. 세 모듈의 내용도 main과 같아야 한다. 배포 직전에 원격 main이 지정한 SHA와 같은지 다시 확인한다. 일반 배포에는 이 옵션을 쓰지 않는다.

우리 가족 화면(B-65)을 분리 배포할 때는 운영 커밋에서 직접 만든 검수본을 main에 병합하고 `plan`과 `deploy`에 `--family-main "$main_sha"`를 붙인다. 배포 도구는 운영 버전과 부모 커밋, 병합 이력과 원격 main을 확인한다. 가족 화면 파일 10개만 바뀌어야 한다. 전용 파일은 main과 일치해야 하고, 공용 스크립트와 스타일은 같은 위치에서 main에 반영한 수정만 허용한다. 서비스 워커는 운영 사진 목록을 보존하고 캐시 버전과 가족 그림 목록만 반영한다.

2026년 12월 16일 원격 개발 앱과 전용 1GB 볼륨을 삭제했다. Git 기록은 유지한다.

## <a id="meal-memory-prod"></a>식사 기록 검색을 운영에 반영할 때

개발기는 이 맥의 모델을 쓴다. 저장소의 Fly 앱 설정은 256MB이고, 현재 Dockerfile에는 언어 모델이 들어 있지 않다. 운영 API가 이 맥을 경유하지 않게 운영용 추론 서비스를 별도로 준비한다. 운영 추론 서비스는 아직 선택하거나 연결하지 않았다.

1. 운영 담당자가 사용할 모델·서비스를 고른다. 질문과 최대 다섯 건의 식사 날짜·요리 이름·메모가 전송될 수 있으므로 저장·로그 정책과 요청당 비용을 확인한다. 레시피, 가족 제외 재료와 냉장고를 조합하는 정형 조회는 앱 서버 안에서 처리한다.
2. 운영과 같은 모델을 사용하는 검증 환경에서 가상 가족의 30문제를 다시 풀고 응답 지연과 동시 요청을 확인한다. 추론 서비스는 HTTPS와 `POST /v1/chat/completions`를 지원해야 한다. `MEAL_MEMORY_MODEL_ORIGIN`은 경로 없는 HTTPS 주소, `MEAL_MEMORY_MODEL`은 모델명, `MEAL_MEMORY_MODEL_TOKEN`은 서비스 인증용 비밀값이다. 서비스가 별도 인증을 요구할 경우 비밀값은 배포 환경에서 등록한다. 개발기의 `MEAL_MEMORY_MODEL_PORT`는 운영 머신에 같은 로컬 모델이 있을 때만 쓴다.
3. 운영 반영 요청을 받으면 위의 배포 절차로 검수한 커밋을 고정하고 Fly 앱에 반영한다. 실제 사용자에게 제공할 화면과 가족 로그인 흐름을 검수한다. 개발기 전용 질문 페이지는 운영 이미지에 들어가지 않는다.
4. 운영에서는 로그인 전 접근, 모델 오류·시간 초과, 가상 자료의 답과 출처를 확인한다. 문제가 생기면 모델 연결 설정을 해제하고 앱을 재시작해 이 기능을 끄거나 직전 이미지로 복구한다. 가족 데이터 마이그레이션은 필요 없다.

## 관리자 사진 검수 설정

[검수 페이지](https://our-table.fly.dev/admin/photos)는 가족 앱과 별도인 `PHOTO_ADMIN_PASSCODE`를 쓴다. 16~200자의 별도 무작위 암호를 Fly secret으로 등록한다. 설정하지 않으면 관리자 API는 닫힌다. 관리자 세션은 8시간이며 가족 암호로는 접근할 수 없다. 암호와 쿠키를 저장소, 로그, 검수 화면에 남기지 않는다.

검수 이력과 썸네일 이름은 기존 `/data/food-photos.sqlite` 안에 각각 `photo_review`와 `photo_labels`로 저장한다. 제외와 복원은 접속 중인 가족 앱에 전달한다. 오프라인에서는 마지막으로 받은 목록을 쓴다. 이전 버전으로 되돌리면 해당 버전은 이 목록을 읽지 않는다. `node verify-photo-admin.cjs`는 임시 DB에서만 제외·복원과 권한 분리를 시험한다.

## <a id="launch-v54"></a>2026년 12월 21일 · Fly v54 · 아이폰 홈 아이콘과 시작 화면

[우리집 한끼](https://our-table.fly.dev/) · [아이콘](https://our-table.fly.dev/assets/icon-black-180.png) · [세로 시작 이미지](https://our-table.fly.dev/assets/launch/jar-1170x2532.png) · [검수 결과](reviews/B-74.json)

- 아이폰용 아이콘에 남아 있던 흰 바탕과 노란 해를 앱 상단의 흰 달항아리와 검은 배경으로 교체했다. `mobile/index.html`의 `#brand-mark`를 기준으로 `node scripts/build-launch-icons.cjs`로 다시 만들 수 있다. 앱을 여는 동안만 같은 로고를 표시한다. 앱 식별자, 시작 주소와 범위는 `./`를 유지한다.
- 운영과 검수 커밋은 `c4bb0e996e5e17ba0defb642436dd07eff9599ac`이고 배포 시점의 main은 `321b2f2a0b3db1df5be55be68d518324314021e8`이다. v53에서 앱 진입 문서, 매니페스트, 서비스 워커, 아이콘 4개와 세로 시작 이미지 13개만 바꿨다. 이 범위의 분리 배포는 `plan`과 `deploy`에 `--launch-main "$main_sha"`를 붙여 이전 버전 및 main과 파일을 대조한다.
- 검수본의 앱 파일을 기준으로 `node verify-launch.cjs https://our-table.fly.dev`를 실행한다. WebKit과 Chromium에서 19개 파일의 일치와 세 폭의 앱 로딩 화면을 확인했다. 운영 상태, 로그인 전 접근 제한과 가상 목록을 이용한 사진 비교도 재확인했다. 사진 판정과 가족 데이터는 수정하지 않았다. v53의 기본 사진 경로 중 기존 탈락 사진에 연결된 12개와 미검수 125개는 그대로다.
- 실제 아이폰은 미확인이다. 예전 아이콘이 남아 있으면 기존 설치와 기록을 유지한 채 Safari에서 앱 첫 주소를 열고 공유 → 홈 화면에 추가로 들어가 새 아이콘을 확인한다. 추가한 앱에서 사진과 기록도 확인한 뒤 기존 설치의 처리 여부를 결정한다.
- 도쿄 머신 한 대와 암호화된 1GB `hankki_data`를 유지했다. 운영 이미지는 `registry.fly.io/our-table:deployment-01MAAWBMBPD7H58JAP9BP6W6HG`, 직전 v53은 `registry.fly.io/our-table:deployment-01MA636ZAQ8TJBHZEV43RT350J`다.

## <a id="photos-v53"></a>2026년 12월 19일 · Fly v53 · 사진 검수와 공개 레시피 큰 사진

[운영 검수](<https://our-table.fly.dev/admin/photos?photo=81a4945b0d98139e4ad6f8d621683a4a6050b6f5fa37fc7176a501c146805a54>) · [화면과 결과](reviews/B-71.json) · [사진 규약](PHOTO_GUIDE.md)

- 운영 및 검수 커밋은 `951663fd8e771f67f964989f07ed660f114dadd4`이고 배포 당시 main은 `5945d1a101bba5f93e0112e3dbe6ba7909696d22`이다. v52에서 관리자와 공개 사진 관련 파일 9개만 반영했다. 이 범위의 분리 배포에서는 `plan`과 `deploy`에 `--preview-main "$main_sha"`를 붙인다. 검수본의 부모, 파일별 수정 위치와 내용, main 병합 여부, 배포 직전 원격 커밋을 대조한다.
- 운영 응답과 파일 12개, 관리자 인증 전 401 및 서버 상태를 확인했다. 두 브라우저로 운영 정적 파일을 열고 가상 목록에서 닭구이, 소고기미역국, 닭가슴살 브로콜리 만두, 간장두부조림을 홈과 대조했다. 임시 DB로 후보 비공개와 복원을 검사했다. 실제 아이폰은 미확인이다.
- 최신 판정표와 대조한 운영 기본 경로 166개 중 사용자 PASS 2개, AI PASS 27개, 미검수 125개다. 목록용 콩나물밥 8개, 메인용 소고기미역국·된장국·된장 두부찌개와 외부 닭갈비볶음면 각 1개가 사용자 FAIL 사진에 연결되어 엄격 점검을 통과하지 못했다. 운영 검수 DB의 실제 제외·교체 내역은 포함하지 않았다.
- 도쿄 머신 한 대와 암호화된 1GB `hankki_data`를 유지했다. 운영 이미지는 `registry.fly.io/our-table:deployment-01MA636ZAQ8TJBHZEV43RT350J`, 직전 v52는 `registry.fly.io/our-table:deployment-01MA627VBB8SDJA1ZZZ7ENV23Y`다.

## <a id="family-v52"></a>2026년 12월 19일 · Fly v52 · 우리 가족 첫 등록과 캐릭터

[우리 가족](https://our-table.fly.dev/#family) · [운영 버전](https://our-table.fly.dev/hankki-release.txt) · [B-65 운영 검수](reviews/B-65.json)

- 운영 커밋은 `8eb437cfb239347ea59f7622a20d97b6abc8144e`이고 배포 시점 main은 `93f6ec179b7e22ef942d28a5b058214d9e53b5e4`이다. v51에서 가족 화면에 필요한 파일 10개만 반영했다. 냉장고, 메뉴 추천, 싫어하는 재료 입력과 사진 변경은 제외했다. 예시 인물 없이 첫 등록을 시작하며 나이에 따른 캐릭터와 목록·식탁 전환을 제공한다.
- 운영 후보를 로컬 Chromium과 WebKit의 320·375·390·430·844·1440px에서 검수했다. 임시 DB 동기화와 오프라인 재실행도 통과했다. 운영에서 상태, 비로그인 설정과 버전을 확인하고 변경 파일과 index.html을 대조했다. 운영 화면은 가족 API를 차단하고 가상 가족으로 두 브라우저의 320·390px에서 검수했다. 실기기 확인은 남아 있다.
- 테스트 재료로 본 추천 네 장은 두 브라우저 모두 배포 전후 캡처가 일치했다. 간장두부조림은 AI PASS, 달걀볶음밥은 사용자 PASS다. 기존 메인 사진 `assets/home/recipes/seaweed-wtable.webp`(소고기미역국)는 사용자 FAIL이고 `assets/beef-pot-rice.webp`(소고기 버섯솥밥)는 미검수다.
- 최신 판정표로 다시 대조한 166개 중 사용자 PASS 2개, AI PASS 27개, 사용자 FAIL 사진 5장에 연결된 레시피 12개, 미검수 125개다. 탈락한 목록용 콩나물밥은 8개에, 메인용 소고기미역국·된장국·된장 두부찌개와 외부 닭갈비볶음면은 각 1개에 연결된다. 새 사진은 만들지 않았다.
- 도쿄의 기존 머신 한 대와 암호화된 1GB `hankki_data`를 유지했다. v52 이미지는 `registry.fly.io/our-table:deployment-01MA627VBB8SDJA1ZZZ7ENV23Y`이고 v51 복구 이미지는 `registry.fly.io/our-table:deployment-01MA432VJV0TP5T9SY2CGYNY80`이다.

## 2026년 12월 18일 · Fly v51 · 미역국과 두부찌개 사진 생성 기준

[운영 버전](https://our-table.fly.dev/hankki-release.txt) · [운영 검수](reviews/B-67.json) · [사진 비교 결과](reviews/B-67/2026-12-18-compare/verdicts.json)

- 운영 커밋은 `6358f47c356e1b165546a5acf76c0a52f8bc6f28`이다. v50의 `429d587643f9761fe522538f719fa5088f756c3c`에서 lib의 dish-photo, soup-photo, photo-candidates 세 모듈만 바꿨다. 배포 시점 main은 `71e9b78a8445d9789a1344972c4d76b733cc01c8`이다. 냉장고 변경과 비교용 이미지는 제외했다.
- 새 요청부터 소고기미역국은 미역이 잠기고 양지 조각이 흩어진 모습을, 된장 두부찌개는 선택한 B의 두부 입자와 국물 농도를 반영한다. 기존 사진과 캐시를 유지했다. 유료 생성 없이 모의 요청, 임시 DB와 두 브라우저로 관리자 생성·승인·복원을 확인했다.
- 운영에서 로그인 설정과 상태, 서버 파일 9개와 홈 사진 35개를 확인했다. 예시 재료로 확인한 추천 네 장은 Chromium과 WebKit에서 검수본과 각각 일치했다. 정적 경로 166개 중 사용자 FAIL 사진에 연결된 10개와 미검수 126개는 남아 있다. 예시 추천에도 기존 된장국 사진이 보였다.
- 도쿄의 머신 한 대와 암호화된 1GB `hankki_data`를 유지했다. v51 이미지는 `registry.fly.io/our-table:deployment-01MA432VJV0TP5T9SY2CGYNY80`이고 직전 v50 복구 이미지는 `registry.fly.io/our-table:deployment-01MA3FFH3EVTZ760DVHFSR8Y3D`이다.

## 2026년 12월 18일 · Fly v50 · 사진 생성 인증 복구

- 운영의 만료된 이미지 API 키를 교체했다. v49와 같은 서버 이미지와 실행 커밋 `429d587643f9761fe522538f719fa5088f756c3c`를 유지했다. 기존 도쿄 머신의 상태 검사와 앱 버전, 로그인, 모델 조회를 확인했다. 키 값은 파일과 저장소에 남기지 않았다.
- 닭갈비볶음면 1건이 생성 완료됐다. [관리자 비교 화면](https://our-table.fly.dev/admin/photos?photo=be2c15a8b3aa08fc7fb90ded186969d56f2d39e7b83740d49b49a62be9712256)에서 1152×1536 WebP를 확인하고 승인 전 비공개를 검증했다. 예시 가족으로만 홈에 적용한 모습을 검사했다. [B-62 결과](reviews/B-62.json)에서 후보는 AI FAIL로 기록했고 운영 원본의 제외 상태를 유지했다.
- 다음 키 교체 시에는 만료 전에 새 키를 등록하고 사용 권한과 상태를 확인한 뒤 이전 키를 폐기한다. 월 한도는 키마다 별도 설정한다. 이번 작업에서는 결제 설정을 변경하지 않았다.

## 2026년 12월 18일 · Fly v49 · 관리자 재생성과 요리 사진 대체 표시

[닭갈비볶음면 검수](https://our-table.fly.dev/admin/photos?photo=be2c15a8b3aa08fc7fb90ded186969d56f2d39e7b83740d49b49a62be9712256) · [검증 기록](reviews/B-62.json) · [Stitch 비교 예시](https://stitch.google.com/projects/747046202736251583?node-id=node_5470490237800361351) · [사용법](PHOTO_GUIDE.md#관리자-재생성--b-62)

- [main 429d587643f9761fe522538f719fa5088f756c3c](https://github.com/eongyeonglee95-hash/agent-builder/commit/429d587643f9761fe522538f719fa5088f756c3c)를 검수하고 배포했다. 기존 도쿄 머신 한 대와 암호화된 1GB 볼륨을 유지했다. 상태 검사와 로그인, 서버 파일 10개와 공개 파일 6개, 홈 사진 30장의 바이트가 일치했다. 서비스 워커 캐시는 v9이다.
- 한 장의 ‘제외하고 다시 만들기’와 제외한 사진의 ‘사진 다시 만들기’를 추가했다. `/data/food-photos.sqlite`의 `photo_candidates`에 진행 상태, 버전, 피드백과 후보를 보관한다. 승인된 사진의 경로만 가족 앱에 전달한다. 기존 앱은 제외 목록만 보므로 열어 두었던 탭은 새로고침한다.
- 후보는 기존 썸네일과 UTC 일일 요청 한도(기본 24회)를 공유한다. 실패 시에도 요청 횟수를 차감한다. 관리자 생성은 동시에 최대 두 건으로 제한한다. 생성 중 서버가 중단된 건은 5분 경과 후 실패로 표시한다. 자동 재시도하지 않는다.
- 임시 DB와 모의 응답을 이용해 Chromium·WebKit에서 권한 분리, 중복과 한도, 제외·생성, 승인·폐기·되돌리기 및 동기화를 검증했다. 관리자 목록 502장을 확인했다. 실제 닭갈비볶음면 재생성은 운영 API 키 만료로 거절됐다. 원본과 제외 상태는 유지했다. 새 키로 실제 생성과 이미지 검수를 마쳐야 한다.
- v49 이미지는 `registry.fly.io/our-table:deployment-01MA3FFH3EVTZ760DVHFSR8Y3D`, 직전 v48 복구 이미지는 `registry.fly.io/our-table:deployment-01MA3DH8PFRC4VJDX2AGH44MRB`이다. v48은 후보와 교체 경로를 읽지 않는다.

## 2026년 12월 18일 · Fly v48 · 관리자 사진 검수와 품질 제외

[운영 검수 페이지](https://our-table.fly.dev/admin/photos) · [검수 결과](reviews/B-60.json) · [사진 검수 설명](PHOTO_GUIDE.md#관리자-사진-검수--b-60) · [Stitch 예시](https://stitch.google.com/projects/747046202736251583?node-id=node_10112141138206329030)

- [main 3b3345823248a77b30c227a3289f0f5861b16836](https://github.com/eongyeonglee95-hash/agent-builder/commit/3b3345823248a77b30c227a3289f0f5861b16836)의 실행 파일을 로컬에서 검수하고 동일 버전을 배포했다. 별도 관리자 암호를 등록했고 기존 가족 암호와 AI 키는 유지했다. 기존 도쿄 머신 한 대와 암호화된 1GB `hankki_data` 볼륨을 사용한다.
- 운영에서 내장 80장, 외부 400장, 서버 생성 22장 등 502장을 모두 열었다. Chromium·WebKit에서 관리자 로그인과 로그아웃, 상세와 선택, 제외 전 확인창까지 검증했다. 운영 품질 판정을 바꾸지 않았다. 가족 앱의 등록 사진과 실제 기록도 열지 않았다.
- 검수본에서 두 브라우저와 임시 DB로 관리자 권한, 동시 검수 충돌, 품질 제외와 복원, 접속 중인 가족 화면 반영 및 캐시 재사용 방지, 재시작 후 유지 여부를 확인했다. 운영의 기존 사진을 지우거나 재생성하지 않았다. 정적 파일 검사에는 사용자 FAIL 10개, 미검수 126개가 남아 있다.
- 사진 30장, 공개 파일 6개, 서버의 관리자 및 동기화 파일을 대조했다. 서비스 워커 캐시는 v8이다. v48 이미지는 `registry.fly.io/our-table:deployment-01MA3DH8PFRC4VJDX2AGH44MRB`, 직전 v47 복구 이미지는 `registry.fly.io/our-table:deployment-01MA3BV9S15F0QT6Z2EJ0D0CF3`이다.

## 2026년 12월 18일 · Fly v47 · 오늘 한끼 생성 기준과 추천 사진 점검

[운영 홈](https://our-table.fly.dev/#home) · [배포 표시](https://our-table.fly.dev/hankki-release.txt) · [B-58 검수](reviews/B-58.json) · [사진 점검 순서](PHOTO_GUIDE.md#photo-audit)

- [main 69ba8a7e32138883ce9925404f0a6eec38ff19d6](https://github.com/eongyeonglee95-hash/agent-builder/commit/69ba8a7e32138883ce9925404f0a6eec38ff19d6)을 별도 작업 폴더에서 검수하고 배포했다. 운영 서버의 생성 코드와 달걀볶음밥 기준 사진, 패키지 파일의 SHA-256이 검수본과 일치했다. 기존 사진, 추천 순서, 가족 기록과 캐시 정책은 유지했다.
- 메인 사진과 서버 썸네일의 공통 문구와 참고 사진을 모의 요청으로 대조했다. 유료 이미지 생성은 실행하지 않았다. 로컬에서 임시 DB 동기화, 오프라인 사진 30장, Chromium·WebKit 네 가지 크기의 사진 배치와 스와이프를 검사했다.
- 운영에서 로그인 설정, 상태 검사, DNS, 공개 파일 6개와 사진 30장의 바이트를 확인했다. 예시 가족의 재료와 기록을 바꿔 두 가지 추천 조합을 보고 외부 사진 오류와 가족 사진 우선 표시도 시험했다. 실제 가족 API는 호출하지 않았다.
- 사진 품질 검사는 재검토가 필요하다. 기본 레시피 166개 중 사용자 PASS 1개, AI PASS만 29개, 사용자 FAIL 10개, 미검수 126개다. 기존 FAIL 사진 3장이 연결된 10개 중 된장국과 콩나물밥이 두 번째 조합에서 나타났다. 일반 배포는 경고를 남기고 진행했다.
- 도쿄의 기존 머신 한 대와 암호화된 1GB `hankki_data` 볼륨을 유지했다. v47 이미지는 `registry.fly.io/our-table:deployment-01MA3BV9S15F0QT6Z2EJ0D0CF3`이고 직전 v46 복구 이미지는 `registry.fly.io/our-table:deployment-01MA371ZWT35HQM4C73REB6V2Y`이다.

## 2026년 12월 18일 · Fly v46 · 오늘 한끼 대표 사진 30장

[운영 홈](https://our-table.fly.dev/#home) · [배포 표시](https://our-table.fly.dev/hankki-release.txt) · [운영 화면 10장](reviews/D-19.json) · [사진 30장 비교](reviews/B-57/2026-12-18-r1/all.jpg)

- [main a1c5d1bd9689da7d77caea7d74aa3adb37181eaf](https://github.com/eongyeonglee95-hash/agent-builder/commit/a1c5d1bd9689da7d77caea7d74aa3adb37181eaf)을 별도 작업 폴더에서 검수하고 같은 커밋을 배포했다. 대표 사진 30장과 레시피별 사진 선택, 오프라인 캐시 v7을 반영했다. v45 이후 main에 병합된 생선·조개류 재료 분류 보완도 포함됐다. 가족 기록과 사진 우선순위, 로그인, API 설정은 유지했다.
- Chromium과 WebKit에서 30장 각각 네 가지 크기와 추천 전환을 확인했다. 임시 DB 동기화, 가족 재료 분류, 오프라인 사진 30장도 검사했다. 운영에서는 버전 표시, 로그인 설정, 상태 검사와 DNS를 확인하고 사진 30장과 공개 파일 6개의 바이트를 대조했다. 실제 가족 API 접근 없이 예시 가족으로 추천 네 장과 재료 목록, 레시피 복귀를 확인했다.
- 도쿄의 기존 머신 한 대와 1GB `hankki_data` 볼륨을 유지했다. 이번 이미지는 `registry.fly.io/our-table:deployment-01MA371ZWT35HQM4C73REB6V2Y`이고 직전 v45 복구 이미지는 `registry.fly.io/our-table:deployment-01MA0MH77M4K0A9BGRH9ZYVAG8`이다. 휴대폰 로그인은 D-19에서 확인한다.

## 2026년 12월 17일 · Fly v45 · 가족용 휴대폰 배포

[운영 홈](https://our-table.fly.dev/#home) · [배포 표시](https://our-table.fly.dev/hankki-release.txt) · [검수 5장](reviews/D-15.json)

- [main 6cb48c4](https://github.com/eongyeonglee95-hash/agent-builder/commit/6cb48c434235b6d6c63540aa23f8b3ebff0eb302)에서 B-52 냉장고 선반과 B-53 요리 사진 구도를 배포했다. 이후 병합한 식품 분류 변경과 B-54 사진 후보는 이 릴리스에 포함되지 않는다.
- 배포 전 Chromium·WebKit으로 추천과 레시피, 냉장고를 확인하고 임시 DB의 가족 동기화를 검사했다. 도쿄 머신 1대와 기존 1GB 볼륨을 유지했다. v45 이미지는 `deployment-01MA0MH77M4K0A9BGRH9ZYVAG8`, 직전 v44는 `deployment-01M9YDD8SFV8PZSB8ZFN7WG9Q5`다.
- 상태와 DNS, 버전 표시, 로그인 설정, 공개 파일 세 개, 로그인 전 버전 조회 401을 확인했다. 내부 화면은 운영 가족 API를 차단한 브라우저에서 예시 자료로 시험했다. 실제 휴대폰과 가족 기록 확인은 D-15에 남겼다.

## 2026년 12월 16일 · Fly v44 · B-51 추천 넘기기

[운영 홈](https://our-table.fly.dev/#home) · [버전 확인](https://our-table.fly.dev/hankki-release.txt) · [화면 검수](reviews/B-51.json)

- [main 2fd5311](https://github.com/eongyeonglee95-hash/agent-builder/commit/2fd5311c49062cfd89e9e2d36632d0196f04ba84)의 실행 파일이 로컬 검수본 `822a7a41f543ae3af2dbadbf9dd13845bee49090`과 일치하는지 확인하고 배포했다. 추천 네 장과 마지막 재료 화면을 좌우로 넘길 수 있다. 재료·양념·만드는 법 구분과 만들어 본 요리 표시도 포함한다.
- 도쿄 머신 한 대와 기존 `hankki_data`를 유지했다. v44 이미지는 `deployment-01M9YDD8SFV8PZSB8ZFN7WG9Q5`, 복구용 v43 이미지는 `deployment-01M9Y9HDT2SE5WK3QJAR58QZ2M`이다.
- 상태와 DNS, 로그인 전 401 응답, 공개 파일 107개의 일치와 비공개 자료 3개의 404 응답을 확인했다. Chromium과 WebKit에서 로그인 화면을 확인하고 운영 가족 API를 차단한 뒤 예시 자료로 320~1440px 화면을 검사했다. 실제 가족 계정과 휴대폰은 확인하지 않았다.

상태(2026-12-09): **Fly.io에 올렸다.** 주소 https://our-table.fly.dev , 앱 이름 `our-table`, 도쿄(nrt), shared-cpu-1x 256MB 1대, 볼륨 `hankki_data` 1GB(`/data`). 올린 직후 확인한 것: 첫 화면, `/healthz`, 암호 없이는 401, 틀린 암호 401, 맞는 암호 로그인과 Secure 쿠키, 저장 버전 조회. 실제 휴대폰 두 대 공유와 사진 읽기는 아직 확인하지 않았다.

## 2026년 12월 16일 · Fly v43 · B-48 운영 배포

[운영 앱](https://our-table.fly.dev/#home) · [버전 확인](https://our-table.fly.dev/hankki-release.txt) · [칸반 검수](reviews/D-11.json)

- [main 77b7d6f](https://github.com/eongyeonglee95-hash/agent-builder/commit/77b7d6f11691231a4a45e9aa3d68beae2820bb85)에서 배포했다. 실행 파일은 B-48 커밋 524a5b1과 일치한다. 구매할 재료와 부족한 분량, 가족 메모 반영, 조리 재개가 포함된다. 이후 작업 중인 앱 파일과 B-49 목업은 제외했다.
- 첫 배포에 한해 사용자가 로컬 재검수 후 바로 운영 반영을 선택했다. 원격 개발 서버는 만들지 않았다. 격리한 폴더에서 B-48과 같은 파일을 확인하고 두 브라우저의 화면과 임시 가족 동기화를 검사했다. 개발 서버 검증 절차는 그대로 두었다.
- 기존 도쿄 머신 한 대와 `hankki_data`를 유지했다. 앱 이미지 `deployment-01M9Y9HDT2SE5WK3QJAR58QZ2M`, 직전 v42 이미지 `deployment-01M9SWCS3T9MXYC4ZXVGQ9HGP7`. 상태와 DNS, 로그인 전 401 응답, 배포 파일 92개를 확인했다.
- 320·393px에서 로그인 화면을 확인했다. 가족 API를 차단한 별도 브라우저에서 320~1440px로 예시 가족의 메뉴와 조리 흐름을 검수했다. 실제 계정과 휴대폰 확인은 남았다. Fly가 조직의 머신 3대 한도 도달을 알렸다. 첫 개발 서버 생성 전에 가용 대수를 확인한다.

## 2026년 12월 14일 · Fly v42 · B-26과 B-27

[오늘 한끼](https://our-table.fly.dev/#home)에서 한 메뉴를 추천하고 재료 기한과 장보기 상태 등 이유를 두 개까지 보여 준다. 나머지는 상세에서 확인한다. [홈 동선 검수](reviews/B-26.json) · [추천 라벨 검수](reviews/B-27.json)

- 개발 버전은 [daecafc](https://github.com/eongyeonglee95-hash/agent-builder/commit/daecafce791dcfb863dfe2ab368ebc5cef1c6d26)다. 운영은 v41의 b1262ba 위에 홈과 연결된 다섯 파일만 반영한 [a4dc549](https://github.com/eongyeonglee95-hash/agent-builder/commit/a4dc5499b478ea714e14311bd6f17c97129df67c)다. 서버, 가족 로그인, DB, 탭별 기록 화면은 이전 운영 버전을 유지했다. v40과 v41의 배포 이력은 v42에 포함된다.
- 운영 커밋에서 Dockerfile, fly.toml, package.json, server.mjs, lib, mobile, scripts/dish-photo.mjs만 추출해 `fly deploy --app our-table --ha=false --remote-only`로 배포했다. 도쿄의 기존 머신 한 대가 실행 중이며 상태 검사와 DNS가 정상이다. 홈페이지와 공개 파일 88개의 내용이 배포용 커밋과 일치한다.
- Chromium과 WebKit에서 320~1440px의 홈, 21시와 자정 전환, 메뉴 선택, 저장, 재료별 검색, 다시 하기와 사진 실패 시 대체 표시를 검사했다. 운영 주소에서 가족 API를 차단하고 독립된 브라우저 저장소에만 가상 가족·재료·레시피를 넣었다. 기본 목록만 사용한 추천도 확인했다. 실제 가족 데이터와 휴대폰은 검수에 사용하지 않았다.

## 2026년 12월 14일 · Fly v41 · B-24와 B-25

[홈](https://our-table.fly.dev/#home)과 다른 탭에 같은 로고와 검색·장보기 버튼을 적용했다. 홈은 요일과 끼니, 먼저 쓸 재료를 표시한다. [양념 찬장](https://our-table.fly.dev/#spice)에는 아직 담지 않은 양념도 노란 +가 붙은 흰 단지로 보인다. 보유 수량은 직접 담은 양념만 센다. [상단 바 검수](reviews/B-24.json) · [양념 찬장 검수](reviews/B-25.json)

- 개발 코드는 [main @ 403ff87](https://github.com/eongyeonglee95-hash/agent-builder/commit/403ff87a8bdadcdc20779cf35051e393a11c8ac0)에 있다. 운영은 v40의 `c3c2074`에서 분리한 [release/our-table-wordmark-spices-20261214 @ b1262ba](https://github.com/eongyeonglee95-hash/agent-builder/commit/b1262ba524e45ee809789fe3951f9b89af7d959c)다. 운영의 추천 배치와 로그인 흐름을 유지했다. 다른 세션에서 작업 중인 새 홈과 예시 재고는 배포하지 않았다.
- 운영 커밋의 `Dockerfile`, `fly.toml`, `package.json`, `server.mjs`, `lib`, `mobile`, `scripts/dish-photo.mjs`만 내보내 `fly deploy --app our-table --ha=false --remote-only`로 배포했다. 서버와 DB 구조는 그대로다. 도쿄의 기존 서버 한 대와 `hankki_data` 볼륨, 상태 검사, DNS, 로그인 필요 설정을 확인했다. 앱의 공개 HTML·JS·CSS·매니페스트·글꼴·이미지 88개가 커밋과 일치한다.
- 운영 커밋에서 `BASE_URL=https://our-table.fly.dev/ node verify-brand.cjs`, `node verify-spice.cjs https://our-table.fly.dev/`와 `node verify-cabinet.cjs https://our-table.fly.dev/`를 Chromium과 WebKit으로 실행했다. 별도 브라우저 저장소에 예시 재고를 넣고 실제 가족 API 접근과 쓰기를 차단했다. 운영 가족 데이터는 조회하거나 수정하지 않았다.
- 두 브라우저에서 로컬 v40을 v41로 교체하고 새로고침, 기존 재료와 장보기 보존, 양념 추가와 오프라인 재시작을 확인했다. 실제 아이폰 조작과 VoiceOver는 사용자 확인이 남았다.

## 2026년 12월 14일 · Fly v40 · B-23

[식재료 찬장](https://our-table.fly.dev/#cabinet)에서 문을 열면 보관 칸별로 재료를 모두 보여 준다. 같은 화면에서 기한을 좁혀 보고, 수량과 포장 날짜를 고치거나 다른 칸으로 옮길 수 있다. [화면 검수](reviews/B-23.json)

- GitHub main의 구현은 `60e5ef4`다. 운영은 v39의 `a55c6bd`에서 분리한 `release/our-table-food-shelves-20261214`의 `c3c2074`를 사용한다. 식재료 찬장과 여기에 필요한 선반 분류, 기한 필터, 등록·편집, 오프라인 캐시를 반영했다. 서버, 로그인, DB 구조, 홈과 로고는 v39와 같다.
- 위 운영 커밋에서 Dockerfile, fly.toml, package.json, server.mjs, lib, mobile, scripts/dish-photo.mjs만 묶어 `fly deploy --ha=false --remote-only`로 배포했다. 도쿄 서버 한 대와 기존 `hankki_data` 볼륨, 상태 검사 및 공개 파일 15개가 배포용 커밋과 일치하는지 확인했다.
- 실제 운영 주소에서 가족 API를 차단하고 별도 브라우저 저장소에 예시 재료를 담아 검수했다. 새 칸 위치의 기기 간 동기화는 로컬 임시 DB로 확인했다. 운영 사용자의 기록은 조회하거나 수정하지 않았다. 실제 기기와 실제 사진 인식은 확인하지 않았다.

## 2026년 12월 14일 · Fly v39 · B-22

[달항아리 양념 찬장](https://our-table.fly.dev/#spice)을 배포했다. [사용법과 개발기](docs/moon-spice.md) · [운영 검수](reviews/B-22.json)

- GitHub `main`의 적용 커밋은 `c38f949`다. 운영은 v38 위에 필요한 앱 파일만 반영한 `release/our-table-moon-spice-20261214`의 `a55c6bd`다. 이 커밋의 Dockerfile, fly.toml, package.json, 서버와 실행에 필요한 lib, mobile, scripts/dish-photo.mjs만 모아 `fly deploy --ha=false --remote-only`로 올렸다. 개발기 홈과 시안의 예시 자료는 배포에 포함하지 않았다.
- 양념은 기존 `pantry.staples` 순서를 사용한다. `pantry.spiceStock`은 조금 남음·다 씀과 구매 후 복원할 위치를 보관한다. 서버와 DB 스키마는 변경하지 않았다. 기존 서버 한 대와 `hankki_data` 볼륨의 연결, 상태 검사, DNS와 공개 파일 15개의 일치를 확인했다.
- `node verify-spice.cjs https://our-table.fly.dev/` 및 `BROWSER=webkit node verify-spice.cjs https://our-table.fly.dev/`로 320·390·430·1440px를 확인했다. `node verify-cabinet.cjs https://our-table.fly.dev/`로 식재료와 양념 화면 전환도 확인했다. 검수 브라우저에서 가족 API를 차단했다. 실제 동기화는 임시 데이터베이스와 로컬 서버로 시험했다.

## 2026년 12월 14일 · Fly v38 · B-19

[자개문을 열어 내용물 보기](https://our-table.fly.dev/#cabinet)를 운영 v37에서 이어서 배포했다. `release/our-table-najeon-20261214`의 `caed2f8`이며 main에는 `f861e5b`로 반영했다. 자개문과 선반 표시, 조작, 오프라인 캐시를 변경했다. 저장 형식과 가족 공유 서버는 유지했다. [모바일 검수 기록](reviews/B-19.json)

## 2026년 12월 14일 · Fly v37 · B-19

[식재료장](https://our-table.fly.dev/#cabinet)과 [양념 찬장](https://our-table.fly.dev/#cabinet?tab=spices)을 배포했다. v36의 운영 코드와 일치하는 `922a4b4`에서 `release/our-table-najeon-20261214` 브랜치를 분리했다. 그 위에 자개 변경을 적용한 `5fdcc3d`의 앱 파일만 묶어 Fly에 올렸다. 홈 개편과 도자기 재료 담기는 포함하지 않았다. main에는 `c3ea05a`와 `7c09d3d`로 반영했다. 이번 작업에서 GitHub 푸시는 실행하지 않았다.

기존 서버 한 대와 `hankki_data` 볼륨 연결, 상태 검사, 공개 파일 9개의 배포본 일치를 확인했다. [검수 결과](reviews/B-19.json)는 가족 API를 차단하고 예시 자료로 확인한 기록이다. 요리 폴더에서 `node verify-cabinet.cjs https://our-table.fly.dev/`로 다시 검사한다. 캡처를 남길 때는 주소 다음에 새 폴더 경로를 지정한다.

## 이전 원격 개발기 기록

2026년 12월 16일 개발 앱을 삭제했다. [당시 화면 검수](reviews/B-48/2026-12-16-dev-v2/review.json)와 커밋은 보관하고, 현재 개발은 4197에서 진행한다.

### 2026년 12월 16일 · Fly 개발기 v2 · B-48 레시피 팝업

- 당시 검수한 커밋은 [dev-qa `849ee1e42bd726067c980f364aea886d75170b40`](https://github.com/eongyeonglee95-hash/agent-builder/commit/849ee1e42bd726067c980f364aea886d75170b40)다. 후속 커밋은 배포 기록과 검수 자료만 갱신했다. 운영 앱과 원격 main은 변경하지 않았다.
- v1은 Fly 체험 계정의 머신 3대 한도로 실행되지 않았다. 사용자 승인 후 중지된 예전 빌드용 머신 한 대만 삭제하고 50GB 빌드 볼륨은 보존했다. v2는 개발 앱과 암호, 도쿄의 암호화 볼륨 `hankki_qa_data` 1GB를 재사용했다. 도쿄 머신 한 대와 상태 검사, DNS, 버전 표시를 확인했다. 이미지 태그는 `deployment-01M9YAZKEKV2D6Q4EX4PRA6ZN4`다.
- 개발 주소에서 로그인 전후 버전 조회가 401에서 200으로 바뀌고 새로고침해도 로그인이 유지됐다. 공개 파일 106개가 배포 커밋과 일치하고 비공개 JSON 3개는 404를 반환했다.
- Chromium과 WebKit에서 320~1440px로 레시피 화면을 확인했다. 브라우저 안에만 예시 가족을 넣고 장보기 분량, 지난번 기록, 집밥 표시, 조리 재개, 제외 재료를 확인했다. 실제 휴대폰과 기기 간 동기화는 개발기에서 확인하지 않았다. 동기화 검사는 로컬 임시 DB에서 통과했다.

## 구성

- 서버 하나(`server.mjs`, 추가 패키지 없음)가 앱 화면, 사진 읽기, 가족 공유 저장을 모두 맡는다.
- 저장은 서버 디스크의 SQLite 파일 하나(`DATA_DIR/hankki.sqlite`). **재배포해도 남도록 영구 디스크(볼륨)를 `/data`에 붙여야 한다.** 볼륨이 없으면 재배포 때 가족 기록이 사라진다.
- 로그인은 가족 암호 하나. 맞게 넣은 기기는 180일 동안 다시 묻지 않는다. 암호를 바꾸면 모든 기기가 로그아웃된다. 10번 틀리면 15분 잠긴다.
- 공유되는 것: 냉장고, 가족 기준, 내 레시피, 요리 기록, 저장한 레시피, 지난 선택. 기기에만 남는 것: 지금 요리 중인 진행 상태, 작성 중인 레시피·평가.
- 두 사람이 같은 목록을 각자 고치면 추가·삭제·수정을 항목 단위로 합친다. 같은 항목을 둘 다 고쳤으면 나중에 맞춘 쪽이 남는다. 가족 기준은 통째로 나중 것이 남는다.

## 환경변수

| 이름 | 용도 | 비밀 |
| --- | --- | --- |
| `NODE_ENV` | `production` (Dockerfile 기본값) | 아니오 |
| `FAMILY_PASSCODE` | 가족 암호, 8자 이상. 없으면 서버가 시작을 거부한다 | 비밀 |
| `OPENAI_API_KEY` | 사진 읽기용. 없으면 사진 버튼만 안 되고 나머지는 동작 | 비밀 |
| `DATA_DIR` | 저장 폴더. 기본 `/data` | 아니오 |
| `SCAN_DAILY_LIMIT` | 하루 사진 읽기 횟수. 기본 30 | 아니오 |
| `THUMBNAIL_DAILY_LIMIT` | 하루 신규 썸네일 생성 요청 수. 기본 24. 저장한 사진은 계속 제공 | 아니오 |
| `THUMBNAIL_MODEL` | 썸네일 생성 모델. 기본 `gpt-image-2.6-flare` | 아니오 |
| `SCAN_MODEL` | 사진 읽기 모델 재정의 | 아니오 |

`PORT`는 호스팅이 준다. 암호와 키는 채팅·Git에 남기지 않고 호스팅 화면에 직접 넣는다.

재료·요리 사진과 하루 생성 횟수는 같은 볼륨의 `food-photos.sqlite`에 따로 보관한다. 같은 종류와 이름으로 동시에 요청하면 한 장만 만든다. [OpenAI 이미지 생성 API](https://developers.openai.com/api/docs/guides/image-generation)

## 메뉴 사진 만들기

앱 서버를 띄운 뒤 아래 명령을 실행한다. 내장 사진이나 저장된 사진이 있으면 그 주소를 돌려준다. 처음 보는 메뉴는 기준 사진의 그릇과 바닥색, 촬영 각도를 참고해 한 장을 만들고 저장한다. 추천 화면과 명령줄에서 같은 메뉴를 동시에 요청해도 생성은 한 번만 진행한다.

```sh
npm run photo:dish -- "감자조림" --course 반찬 --appearance "한입 크기의 감자를 간장에 졸인 모습"
npm run photo:dish -- "감자조림" --course 반찬 --brief
```

`--brief`는 기준 사진 경로와 생성 문구만 출력한다. 사진을 직접 검토하거나 다시 만들 때 쓴다. 서버 주소는 로컬의 `PORT`를 따르고 기본값은 4175다. 가족 암호가 설정된 서버에서는 같은 환경의 `FAMILY_PASSCODE`로 로그인한다. [기준 사진을 첨부하는 이미지 편집 API](https://developers.openai.com/api/reference/resources/images/methods/edit)

## Fly.io 운영

설정은 `fly.toml`. 명령은 이 폴더에서 실행한다(`brew install flyctl`, `fly auth login`).

```sh
fly deploy --ha=false                         # 다시 올리기. 서버는 반드시 1대(SQLite 파일 하나)
fly secrets set FAMILY_PASSCODE='새 암호'     # 가족 암호 바꾸기(모든 기기 로그아웃). 채팅·Git에 남기지 않는다
fly logs                                      # 서버 기록 보기
fly volumes snapshots list <볼륨 ID>          # 자동 복사본 목록(하루 1회, 5개 보관)
```

- 안 쓰면 서버가 꺼지고 접속하면 다시 켜진다. 꺼져 있다가 처음 열 때 몇 초 걸린다.
- GitHub에 푸시해도 자동으로 올라가지 않는다. 고친 뒤 `fly deploy --ha=false`를 직접 실행한다.
- 휴대폰: 주소 열기 → 가족 암호 → Safari 공유 → 홈 화면에 추가.
- 다른 호스팅으로 옮기려면 Docker 이미지 + 영구 디스크(`/data`) + HTTPS면 된다.

## 처음 들어올 때 기존 기록

이미 이 주소가 아닌 곳(로컬, 기존 Sites 시안)에서 쌓은 기록은 주소가 달라 자동으로 넘어오지 않는다. 기존 앱의 `내 기록 백업하기`로 파일을 받은 뒤 새 주소에서 가져오면, 그 기기가 다음 동기화 때 가족 공유본에 합친다.

## 로컬에서 공유 시험

```sh
FAMILY_PASSCODE=아무암호8자이상 npm run dev   # 가족 암호 + 공유 켜짐, .data/에 저장
node verify-sync.cjs                          # 두 휴대폰 시나리오 자동 검증(4177 포트, 임시 폴더)
```

그냥 `npm run dev`는 공유가 꺼진 예전 방식(브라우저마다 따로 저장)이다.

## 한계

- 백업은 Fly.io 볼륨 자동 복사본(하루 1회, 5개)에 기대고 있다. 복사본으로 되살리는 것은 해 보지 않았다. 앱의 `내 기록 백업하기`도 쓸 수 있다.
- 사진이 든 레시피가 많아지면 한 번에 주고받는 양이 커진다(섹션당 8MB 제한).
- 암호 하나를 같이 쓰므로 누가 고쳤는지는 기록하지 않는다.
