# 우리집 한끼 — 가족용 온라인 배포

> 이 문서는 한 가족이 함께 쓰는 서버의 운영 절차다. 다른 가구를 초대하기 전에는 [서비스 고도화 가이드](SERVICE_GUIDE.md)에서 계정과 가구별 데이터 분리, 복구 시험 항목을 확인한다.

## 요청할 때만 배포하기

2026년 12월 16일부터 두 명령을 구분한다. GitHub에 푸시하거나 병합해도 서버는 그대로다. 4197번 포트의 앱은 이 맥에서만 보는 미리보기다.

| Codex에 할 말 | GitHub 브랜치 | Fly 앱 | 데이터 볼륨 |
|---|---|---|---|
| 개발배포해줘 | `dev-qa` | `our-table-dev-qa` | `hankki_qa_data` |
| 운영배포해줘 | 검수한 버전까지만 `main`에 반영 | `our-table` | `hankki_data` |

[개발 배포 스킬](../../.agents/skills/hankki-deploy-dev/SKILL.md)과 [운영 배포 스킬](../../.agents/skills/hankki-deploy-prod/SKILL.md)은 각 요청에서 푸시와 Fly 반영을 함께 처리한다. 이미 푸시한 커밋은 다시 만들지 않는다. 별도로 GitHub Actions를 켜거나 GitHub에 배포 키를 등록하지 않는다.

### 첫 개발 배포

- 첫 **개발 배포 요청** 때만 만든다. 개발용 앱이나 볼륨이 이미 있으면 소유 조직과 용도를 먼저 확인한다. 권한 오류나 연결 실패를 리소스가 없다는 뜻으로 해석하지 않는다.
- `flyctl` 또는 `fly`로 로그인 상태를 확인한다. CLI가 없으면 [Fly 설치 안내](https://fly.io/docs/flyctl/install/)에 따라 준비한다. 아래 명령에서 `fly`는 실제 설치된 실행 파일로 바꿔 쓴다.
- 운영 앱의 조직을 확인해 `org`에 넣는다. 준비된 자원은 건너뛴다. [앱 만들기](https://docs.fly.io/flyctl/cmd/fly_apps_create)와 [볼륨 만들기](https://docs.fly.io/flyctl/cmd/fly_volumes_create)는 새 개발 앱만 대상으로 한다.

```sh
fly apps create our-table-dev-qa --org "$org"
fly volumes create hankki_qa_data --app our-table-dev-qa --region nrt --size 1
```

- `FAMILY_PASSCODE`는 개발용으로 따로 정해 비밀번호 관리 도구에 보관한다. 안전한 입력 경로가 없으면 사용자가 Fly에서 직접 설정하도록 안내한다. [표준 입력으로 등록](https://docs.fly.io/flyctl/cmd/fly_secrets_import)할 때는 `fly secrets import --stage --app our-table-dev-qa`에 비밀번호 관리 도구의 출력을 바로 연결한다. 비밀값을 채팅이나 Git, 명령줄 인자에 넣지 않는다.
- 새 DB와 가상 가족 자료만 쓴다. 운영 암호, 가족 기록, 스냅샷, AI 키를 복사하지 않는다. 앱 이름을 이미 다른 조직이 사용하면 소유권을 확인하고 다른 이름을 정한 뒤 도구와 문서를 함께 바꾼다.

### 배포 전후 확인

배포 도구는 **dev-qa 작업 폴더의 `dev_agents/cooking`**에서 실행한다. 예전 스크립트는 실행과 동시에 운영에 올릴 수 있으니 쓰지 않는다. `plan`은 로컬 커밋에서 실행 파일만 추출해 설정을 검사한다. 서버에는 접속하지 않는다.

1. 대상 앱을 위 표대로 `app`에 지정한다. `fly status --app "$app"`, `fly volumes list --app "$app"`, `fly secrets list --app "$app"`에서 소유 조직, 도쿄의 해당 볼륨 한 개, 가족 암호 등록 여부를 직접 확인한다. 첫 개발 배포 전에는 머신이 없을 수 있다. 운영은 기존 머신 한 대와 볼륨을 유지하고 직전 릴리스와 복구할 이미지도 확인한다.
2. `sha`는 대상 브랜치에 반영할 전체 커밋이다. 운영의 `qa`는 개발 앱에서 실제 검수한 커밋이다. 아래에서 요청받은 환경만 골라 실행한다. 계획 확인 후 해당 브랜치에 푸시하고 배포한다. 도구가 자동으로 푸시하지는 않는다.

```sh
# 개발
bash scripts/deploy.sh plan dev-qa "$sha"
bash scripts/deploy.sh deploy dev-qa "$sha"

# 운영
bash scripts/deploy.sh plan main "$sha" "$qa"
bash scripts/deploy.sh deploy main "$sha" "$qa"
```

3. 운영 후보는 개발 검수본과 Dockerfile, Fly 설정, 패키지, 서버, lib, mobile, scripts/dish-photo.mjs가 같아야 한다. 개발 배포에서는 임시 사본의 앱과 볼륨 이름만 바꾼다. 양쪽 모두 [Fly 배포](https://docs.fly.io/flyctl/cmd/fly_deploy) 직전에 원격 브랜치의 커밋을 확인한다.
4. 배포 도구는 `/hankki-release.txt`의 브랜치와 SHA, `/healthz`, 로그인 필요 여부와 공개 파일 세 개를 검사한다. 최초 도입 전 운영 버전에는 이 파일이 없다. 그 버전은 Fly 릴리스와 공개 파일을 비교한다. 배포 후 머신이 한 대인지 확인한다. 검증만 다시 할 때는 `bash scripts/deploy.sh verify dev-qa "$sha"` 또는 `bash scripts/deploy.sh verify main "$sha"`를 쓴다.
5. 화면 변경은 칸반 검수 절차에 따라 실제 배포 주소에서 확인한다. 테스트에 운영 가족 데이터를 쓰지 않는다. 직접 기기 확인과 AI 검증을 구분한다. 실패한 경우 배포와 검증 중 어느 단계에서 멈췄는지 기록한다.

## 개발기 배포 기록

### 2026년 12월 16일 · Fly 개발기 v2 · B-48 레시피 팝업

[오늘 한끼](https://our-table-dev-qa.fly.dev/#home) · [간장 닭다리구이](https://our-table-dev-qa.fly.dev/#recipe?id=house-grilled-chicken&from=home) · [배포 버전](https://our-table-dev-qa.fly.dev/hankki-release.txt) · [검수 화면 9장](reviews/B-48.json)

- 개발기에서 실행 중인 커밋은 [dev-qa `849ee1e42bd726067c980f364aea886d75170b40`](https://github.com/eongyeonglee95-hash/agent-builder/commit/849ee1e42bd726067c980f364aea886d75170b40)다. 후속 커밋은 배포 기록과 검수 자료만 갱신했다. 운영 앱과 원격 main은 변경하지 않았다.
- 개발용 가족 암호는 이 Mac의 키체인 접근에서 ‘우리집 한끼 개발기’를 검색해 확인한다. 운영 암호와 가족 기록, AI 키를 복사하지 않았다. 개발기는 빈 가족 기록으로 시작하므로 집밥 표시와 사진은 기록을 추가한 뒤 보인다.
- v1은 Fly 체험 계정의 머신 3대 한도로 실행되지 않았다. 사용자 승인 후 중지된 예전 빌드용 머신 한 대만 삭제하고 50GB 빌드 볼륨은 보존했다. v2는 개발 앱과 암호, 도쿄의 암호화 볼륨 `hankki_qa_data` 1GB를 재사용했다. 도쿄 머신 한 대와 상태 검사, DNS, 버전 표시를 확인했다. 이미지 태그는 `deployment-01M9YAZKEKV2D6Q4EX4PRA6ZN4`다.
- 개발 주소에서 로그인 전후 버전 조회가 401에서 200으로 바뀌고 새로고침해도 로그인이 유지됐다. 공개 파일 106개가 배포 커밋과 일치하고 비공개 JSON 3개는 404를 반환했다.
- Chromium과 WebKit에서 320~1440px로 레시피 화면을 확인했다. 브라우저 안에만 예시 가족을 넣고 장보기 분량, 지난번 기록, 집밥 표시, 조리 재개, 제외 재료를 확인했다. 실제 휴대폰과 기기 간 동기화는 개발기에서 확인하지 않았다. 동기화 검사는 로컬 임시 DB에서 통과했다.

## 2026년 12월 9일 · 첫 운영 배포

 **Fly.io에 올렸다.** 주소 https://our-table.fly.dev , 앱 이름 `our-table`, 도쿄(nrt), shared-cpu-1x 256MB 1대, 볼륨 `hankki_data` 1GB(`/data`). 올린 직후 확인한 것: 첫 화면, `/healthz`, 암호 없이는 401, 틀린 암호 401, 맞는 암호 로그인과 Secure 쿠키, 저장 버전 조회. 실제 휴대폰 두 대 공유와 사진 읽기는 아직 확인하지 않았다.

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
fly logs                                      # 서버 기록 보기
fly volumes snapshots list <볼륨 ID>          # 자동 복사본 목록(하루 1회, 5개 보관)
```

- 안 쓰면 서버가 꺼지고 접속하면 다시 켜진다. 꺼져 있다가 처음 열 때 몇 초 걸린다.
- 배포는 위의 [요청할 때만 배포하기](#요청할-때만-배포하기)를 따른다. 가족 암호를 바꾸면 모든 기기에서 다시 로그인해야 한다.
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
