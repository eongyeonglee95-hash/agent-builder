# 요리 Agent — 우리집 한끼

[프론트엔드 개발 계획](PLAN.md#frontend) · 현재 웹앱으로 한 끼를 고르고 기록하는 흐름을 먼저 완성한다. React 검토 시점과 비교 항목은 D-13에 연결해 뒀다.

PLUS US 요리 Agent 실습 폴더. 집·회사 어디서든 이어서 작업할 수 있게 git에 올린다.
둘이서은퇴(retire-together) 제품과는 관계없는 개인 실습이다.

[우리집 한끼 서비스 고도화 가이드](SERVICE_GUIDE.md)에서 레시피 개인화 원칙과 가족 공유 범위, 개발 순서, 외부 베타 전 점검·복구 방법을 확인한다. 현재 한 가족용 서버는 [배포 가이드](DEPLOY.md)를 따른다.

[개발기에서 식사 기록에 물어보기](http://127.0.0.1:4197/meal-memory)에서는 요리 이름을 잊어도 가족 메모를 찾고, 냉장고 재료로 만들 저장 레시피를 고를 수 있다. [실행 방법과 API](docs/meal-memory.md)를 함께 본다. [가상 기록 30문제의 답](docs/meal-memory-evaluation.md)에서 이번에 확인한 범위를 볼 수 있다.

[오늘 한끼 사진 규약](PHOTO_GUIDE.md)에서 가족 사진을 고르는 순서와 검수 방법을 확인한다.

**[운영 앱](https://our-table.fly.dev/#home)** · [로컬 예시](http://127.0.0.1:4197/#home) · [추천 다섯 화면 비교](reviews/B-51/2026-12-16-fly-v44/stitch-row.png) · [B-51 검수](http://127.0.0.1:4176/#/agent/cooking?tab=tasks&open=B-51)

이 폴더에서 `node prototypes/hankki/preview.mjs --stitch`를 실행하면 예시 가족과 시안 사진으로 로컬에서 확인할 수 있다. 운영 v44에서도 추천 요리를 좌우로 넘기고 마지막 장에서 기한이 가까운 재료와 다른 요리를 본다. 레시피에서 부족한 재료를 장보기에 담거나 [지난번 메모를 적용해 요리를 시작](docs/meal-book.md)할 수 있다. 운영의 메뉴와 사진은 가족 기록과 재고에 따라 달라진다.

**12월 16일 최종 디자인**은 [우리집 한끼 · 백자와 식탁 기록](prototypes/stitch-final/README.md)이다. [Stitch 원본](https://stitch.google.com/projects/747046202736251583)과 [로컬 미리보기](http://127.0.0.1:4196/index.html#home)에서 다섯 탭을 확인한다. 아래 Sites 링크는 이전 시안을 비교할 때 쓴다.

[우리집 한끼 칸반](http://127.0.0.1:4176/#/agent/cooking?tab=tasks)에서 [B-47 검수 기록](http://127.0.0.1:4176/#/agent/cooking?tab=tasks&open=B-47)과 실제 휴대폰에서 확인할 항목을 볼 수 있다. 목업은 예시 데이터로 동작한다.

<details>
<summary>이전 시안과 검수 기록</summary>

칸반의 ‘이전 시안’에는 [대표 메뉴와 지난 기록](http://127.0.0.1:4185/#home), [추천 네 장](docs/four-picks.md), [Stitch 파스텔 식탁과 다꾸 달력](http://127.0.0.1:4176/#/agent/cooking?tab=tasks&open=B-46) 등 당시 화면과 검수 기록을 보관한다.

[오늘 한끼 앱 전용 덱](https://hankki-tonight.eongyeonglee95.chatgpt.site/#home)에서 한 장씩 보거나 [두 요리를 나란히](https://hankki-tonight.eongyeonglee95.chatgpt.site/#compare) 볼 수 있다. [냉장고, 추천, 가족 기록과 사진 교체](docs/tonight.md)는 예시 가족으로 시험한다.

[분홍색 두 시안](https://hankki-tonight.eongyeonglee95.chatgpt.site/looks.html#pastel)에서 ‘오늘 한끼’와 [우리집 식탁](https://hankki-tonight.eongyeonglee95.chatgpt.site/?style=album#home)을 비교한다. 식탁의 날짜 사진을 누르면 지난 메모를 보고 같은 요리를 저녁으로 정할 수 있다. [Stitch용 파스텔 다꾸 자료](docs/stitch-pastel/README.md)는 식탁·한 줄 쓰기·달력을 같은 화면 흐름으로 연결한다.

[가벼운 글씨와 영문 로고](https://hankki-tonight.eongyeonglee95.chatgpt.site/?style=light#home)를 적용한 토마토 식탁에서 [네 가지 색](https://hankki-tonight.eongyeonglee95.chatgpt.site/looks.html#colors)을 비교할 수 있다.

이전 시안은 [토마토 식탁](https://hankki-tonight.eongyeonglee95.chatgpt.site/?style=table#home)을 기준으로 다듬었다. [네 가지 화면](https://hankki-tonight.eongyeonglee95.chatgpt.site/looks.html#looks)과 [글씨체 비교](https://hankki-tonight.eongyeonglee95.chatgpt.site/looks.html#fonts), [가족 메모를 활용한 비교안](docs/table-styles.md)을 따로 볼 수 있다.

[Sites 시안 4종 보관본](sites-source/README.md)에서 원본 커밋과 로컬 실행 방법을 확인한다.

</details>

## 모바일 시안 (2026-12-07)

최신 요청은 **요리 검색 → 레시피 비교 → 조리 → 피드백 → 다음번에 다시 만들기**와 **내 레시피 직접 등록**이다. 이전 가족 일정형 목업과 별도로 [mobile/index.html](mobile/index.html)에 구현했다. 제품 범위는 [PRODUCT.md](PRODUCT.md), 화면 계약은 [.impeccable/surfaces/mobile.md](.impeccable/surfaces/mobile.md)에 있다.

실사용 화면을 바탕으로 메뉴 이동·먹은 기록·가족 공유 표현을 검토하는 별도 [휴대폰형 목업](prototypes/our-table-polish.html)을 둔다. 기존 [prototype.html](prototype.html)은 회사 제안용 A·B·C 시안으로 보존한다. 목업에서 정한 내용을 실제 `mobile/` 앱에 반영할 때는 진행 중인 A-4·B-9의 화면 파일 작업이 끝난 뒤 이어간다.

[TD-01 · 오늘 뭐 먹지?](https://today-table-mobile-hw-1207.eongyeonglee95.chatgpt.site/#TD-01) — GPT Sites 모바일 시안 v9 (2026-12-11). 첫 접시와 두 후보를 한 화면에서 본다. 접근 권한이 있는 ChatGPT 계정으로 연다. Site ID는 `appgprj_6b1639e2aa1481918c86ff895c3ee538`, 배포 소스 커밋은 `f74f4ffbd266e18432fc0ec8e882f520060f1350`이다.

- 휴대폰 우선 정적 웹앱. 검색·비교·인분 조정·레시피 저장·단계별 조리·피드백·재조리·내 레시피 등록/수정·사진 추가.
- 조리 진행, 작성 중인 레시피와 피드백을 브라우저에 저장. JSON 백업 내보내기/가져오기 지원.
- 아이폰 홈 화면 추가용 manifest·아이콘·service worker 포함. 첫 온라인 로딩 이후 기본 화면을 오프라인에서 다시 열 수 있다.
- 같은 요리를 다시 검색하면 지난번 선택을 한 줄로 먼저 표시한다. 아래에는 다른 후보를 최대 5개 표시하고 더보기를 제공한다. 실제 조리를 시작할 때 기억하며 새로고침·백업 복원 후에도 유지한다.
- 4개 출처의 콩나물밥 고정 레시피 9개를 모아 시간·인분·재료·조리법 차이를 비교한다. 목록에서 2~3개를 직접 골라 비교하고 원문으로 이어간다. 그 외 검색은 만개의레시피·YouTube 검색 결과를 열 수 있다.
- 추천별 대표 이미지·시간·주요 재료를 목록에 표시한다. 생성 예시 사진은 ‘AI 예시’로 구분하고, 이미지를 늦게 받거나 실패해도 텍스트와 선택 기능을 유지한다. 검색할 때 이미지를 새로 생성하는 기능은 없다.
- ‘냉장고’에서 지금 있는 재료·남은 양 메모와 기본 조미료를 저장한다. 재료 일괄 추가·목록 안 수량 수정·다 쓴 재료 제거와 되돌리기·사용자 조미료 추가·새로고침 복원·백업을 지원한다. 실제 보유 재료나 조미료를 미리 가정하지 않는다.
- 후보마다 확인된 재료 중 보유한 것과 더 챙길 것을 표시하고 보유 재료 많은 순으로 정렬할 수 있다. 냉장고의 ‘이 재료로 찾기’는 저장된 후보 중 현재 재료가 들어간 것만 보여준다. 전체 재료·필요한 양·제품 적합성은 별도로 확인한다.
- 가족 구성, 7세 아이 입력 초안, 제외 재료, 시간·도구 기준, 함께 먹는 사람 선택, 가족별 한 줄 평을 제공한다. 실제 알레르기는 미입력이며 각 가족을 펼쳐 수정한 뒤 저장한다.
- 알려진 제외 재료가 있는 후보를 분리하고 선택을 막는다. 원문 전체 재료·제품 표시·교차접촉은 확인 필요로 남기며, 안전 판정·질환별 식단·알레르기 대체 추천은 하지 않는다.
- 예시 레시피 3개와 생성 사진을 명확히 표시. 실시간 인기 수집, AI 분석, 회원가입, 다른 기기 동기화, 실제 공개 게시는 미구현. 신규 레시피는 기기에만 저장하며, 이전 공개 범위 선택값은 데이터에서 보존한다.
- 배우자와 볼 `#tour` 둘러보기와 공유 버튼을 제공한다. Sites 열람 권한은 별도로 초대해야 하며, 공유 링크에는 가족 설정이나 요리 기록을 넣지 않는다.

로컬 실행 (이 폴더 안에서):

```sh
python3 -m http.server 4175 --bind 127.0.0.1 --directory mobile
```

`http://127.0.0.1:4175`에서 확인한다. 이 주소는 실행 중인 컴퓨터에서만 열린다. 아이폰 설치는 배포된 HTTPS 주소에서 Safari → 공유 → 홈 화면에 추가로 진행한다. 실제 iOS 기기 검증은 아직 하지 않았다.

검증 스크립트는 [verify-mobile.cjs](verify-mobile.cjs)와 [verify-family.cjs](verify-family.cjs). `PLAYWRIGHT_MODULE`로 설치된 `@playwright/test`의 절대 경로를 지정할 수 있다. 이 작업공간에서는 이미 설치된 도구를 재사용한다. 320/375/390/430px, 가로 844px, 데스크톱 1440px에서 가로 넘침과 핵심 동작을 확인했다. 테스트 데이터는 독립 브라우저 컨텍스트에서만 사용한다.

2026-12-07 가족·공개 레시피 확장 시안을 같은 비공개 주소에 업데이트했다. 사용자 선택에 따라 배우자 초대는 추가하지 않고 본인 휴대폰에서 함께 살펴본다. 실제 레시피 출처와 범위는 [mobile/SOURCES.md](mobile/SOURCES.md), 검증 근거는 [mobile/VERIFICATION.md](mobile/VERIFICATION.md)에 있다.

배포용 독립 체크아웃은 `.site-preview/`에 두며 저장소에서 제외한다. 앱 소스의 원본은 `mobile/`이다. 생성 이미지의 출처와 프롬프트는 [mobile/assets/README.md](mobile/assets/README.md)에 있다.

지난번 선택의 검색별 기억·중복 제외·백업·제외 재료 처리는 `node verify-previous-choice.cjs`로 검증한다.

간결한 화면·재료 일괄 추가·수량 수정·삭제 취소·재료 기반 검색·고정 비교 버튼 검증은 `node verify-usability.cjs`로 실행한다.

냉장고·이미지 로딩 검증은 `node verify-pantry.cjs`, `node verify-pantry-mobile.cjs`로 실행한다. 후자는 이미지를 고의로 지연·실패시키면서도 결과가 표시되는지 확인한다. 로컬 측정값은 실서비스의 외부 검색 속도를 뜻하지 않는다.

## 가족용 실사용 전환 (2026-12-09~)

시안에서 우리 가족이 매일 쓰는 앱으로 방향을 바꿨다. 결정: 배우자와 같이 쓴다(계정·동기화 필요) · 첫 킥은 사진으로 냉장고 채우기 · AI 사용 · 검색/비교는 뒤로 숨긴다.

- [x] 1단계 사진으로 냉장고 채우기 — 냉장고 화면의 '사진으로 한 번에 넣기'. 영수증·장 본 사진을 서버가 AI로 읽어 재료·양 목록을 돌려주고, 확인 화면에서 고치거나 빼고 저장한다. 사진은 저장하지 않는다.
- [x] 이름·말투 정리(2026-12-09) — 앱 이름은 '우리집 한끼' 유지. 오늘 뭐 먹지? / 이걸로 뚝딱 / 찰칵, 한 번에 넣기 / 냉털하기 / 우리집 손맛 / 먹은 기록 / 우리 식구 / 또 해요·그럭저럭·다신 안 해요. 홈은 추천 1개를 크게, 나머지는 3개 한 줄. 시안: https://claude.ai/artifact/UzXMfA7h6ePPmcqTe4jLwk (소유자만 열람)
- [x] 2단계 배우자와 같이 쓰기(코드) — 가족 암호 로그인 + 서버 공유 저장 + 두 기기 자동 맞춤. `node verify-sync.cjs`로 검증. 이메일 계정 대신 가족 암호 하나를 쓴다(더 쉬워서).
- [x] 2단계 실제 배포 — Fly.io 도쿄, https://our-table.fly.dev (2026-12-09). 운영 방법은 [DEPLOY.md](DEPLOY.md). 실제 휴대폰 두 대 확인은 남았다.
- [ ] 3단계 첫 화면 정리 — 오늘 저녁·냉장고·우리 집 레시피 중심, 검색·비교는 안쪽으로
- [ ] 이후 후보 — 오늘 저녁 한 개 추천, 링크·캡처로 레시피 저장, 요리 끝나면 재료 차감

사진 읽기는 `server.mjs`로 열어야 동작한다(정적 서버·기존 Sites 배포 주소에서는 직접 추가만 가능).

```sh
npm run dev   # http://127.0.0.1:4175
```

AI 키는 `../.env.local`의 `OPENAI_API_KEY`를 쓴다(english-daily와 공유). [사진 읽기](lib/scan.mjs)와 [새 썸네일 생성](lib/thumbnails.mjs)에서 API를 호출한다. `SCAN_MODEL`로 인식 모델을, `SCAN_DAILY_LIMIT`(기본 30)과 `THUMBNAIL_DAILY_LIMIT`(기본 24)으로 각각의 하루 횟수를 바꾼다. [메인 사진 점검](PHOTO_GUIDE.md#photo-audit)은 `npm run photo:audit`로 실행하며 API를 호출하지 않는다. 같은 와이파이의 휴대폰에서 보려면 `HOST=0.0.0.0`으로 연다.

알려진 문제: `verify-pantry-mobile.cjs`는 가족 화면이 접힌 목록으로 바뀐(v6) 뒤로 `#member-allergy-2` 단계에서 멈춘다. 사진 기능과 무관하다.

## 원본 기획 (노션)

- [PLUS US — 요리 Agent](https://app.notion.com/p/PLUS-US-Agent-4062d2f5eb908181a4aacc62b9b97f8a) — 상위 페이지. 요리 전문가 풀 20명 조사, 주간 팔로우업, A·B·C 시안 고민
- [오늘의 식탁 — 가족일정형 요리 서비스 상세 기획 v0.1](https://app.notion.com/p/v0-1-4072d2f5eb90813b8a4df2d3c000ff23) — C안(가족 일정형) 상세 기획. 2026-10-28 초안
- [전문가 마스터 DB](https://app.notion.com/p/a2e511f957f94c85be482550b612a09e) — 한 행 = 전문가 1명. 채널·도서·협의 창구·분류 태그

기획 요약은 [PLAN.md](PLAN.md). 노션이 원본이고, PLAN.md는 작업할 때 빨리 보려는 정리본이다. 둘이 다르면 노션을 따른다.

## 폴더 구성

| 경로 | 내용 |
| --- | --- |
| `PLAN.md` | 상세 기획 v0.1 정리 (시나리오, 화면, 판단표, MVP 범위, 검증 가설) |
| `prototype.html` | A·B·C 시안 이미지를 보고 만든 첫 체험용 목업. 브라우저로 바로 연다 |
| `sample-images/` | A(전문가와 함께)·B(취향으로 찾는)·C(가족 일정에 맞춘) 시안 이미지 |

## 진행 상황 (2026-10-28)

- [x] 시안 이미지 3장 기반 목업 (`prototype.html`)
- [x] 상세 기획 v0.1 정리 (`PLAN.md`)
- [ ] 목업을 C안 기준으로 고도화 — 과업 T1~T5가 실제로 진행되는 모바일 웹 프로토타입
- [ ] 수리 판단 규칙(5장)을 코드로 분리하고, LLM은 설명 문장·질문 응답에만 사용
- [ ] Claude API 키 등록 후 대화 부분 연결
- [ ] 오픈베타플랫폼 v2(`~/lifeCanvasLab/open-beta-platform-v2`) 등록 방식 확인 — 1단계 아이디어 트랙(A·B·C 투표), 2단계 디지털 프로덕트 트랙(C안 MVP)

## 관련 위치

- 처음 작업한 곳: `~/lifeCanvasLab/agent-canvas/workspace/cooking-agent/` (회사 PC에만 있음, 이 폴더가 최신)
- 오픈베타플랫폼 v2: `~/lifeCanvasLab/open-beta-platform-v2/`

2026-12-08 등록 간결화: 가족은 요약 목록에서 한 명씩 펼쳐 수정하며 삭제 되돌리기를 지원한다. 레시피는 이름·재료·순서만 필수이고 사진·시간·인분·소개·링크는 선택 영역에 둔다. 두 등록 화면은 저장 버튼 하나에 집중한다. 검증은 `node verify-registration.cjs`.

여러 출처·미표기/범위·비교·지난선택·새레시피 제외조건은 `node verify-sources.cjs`로 검증한다. YouTube 항목은 검색 색인의 공식 영상 설명을 확인했으며 실제 영상 재생은 확인하지 못했다.

2026-12-09 홈 추천 고도화(v8): ‘우리집 한끼’ 이름과 메뉴4종 사진 목록, 주요 재료·시간·지난 평가·최근 조리를 반영하는 로컬 추천. `node verify-recommendations.cjs`로 순위·중복·제외·날짜·저장·모바일 흐름을 검증한다. 콩나물밥 외3종은 실제 원문 각1개다. 외부 수집과 운영 라이선스는 미연결이며 [PRODUCT.md](PRODUCT.md)의 운영 설계와 [mobile/SOURCES.md](mobile/SOURCES.md)의 확인 범위를 참고한다.

v8 배포: version `appgprj_6b1639e2aa1481918c86ff895c3ee538~appgver_d01d3c153fa48191896e780fbd9ffc1e`, deployment `appgdep_6b189348fd7c81918f5920a6f19766f5`. 저장·배포 호출 중 transport가 닫혀 최신 저장 버전의 SHA와 배포 ID를 조회했고, 해당 배포가 succeeded임을 native status로 확인했다. 배포를 중복 생성하지 않았다. 소유자 전용 기존 권한을 유지했다. 디자인 finish verdict: ship.
