# 우리집 한끼의 상단 바와 오늘 한 줄

[운영 홈](https://our-table.fly.dev/#home) · [운영 탭별 비교](../reviews/B-24/2026-12-14-fly-v41/headers.png) · [저녁 예시](../reviews/B-24/2026-12-14-fly-v41/home-430.png) · [검수 기록](../reviews/B-24.json)

## 로고

오늘 한끼, 냉장고의 식재료와 양념, 먹은 기록, 우리집 손맛, 우리 가족이 같은 상단 바를 쓴다. 기존 [밥그릇과 노른자](../mobile/assets/moon.svg)에서 ‘우리집’까지, ‘우리집’에서 ‘한끼.’까지 각각 6px이다. 두 글씨는 기준선을 맞췄다.

| 부분 | 글꼴 | 크기와 굵기 | 색 |
| --- | --- | --- | --- |
| 우리집 | 본문과 같은 Wanted Sans | 13px · 600 | #6B6455 |
| 한끼 | [Black Han Sans](https://fonts.google.com/specimen/Black+Han+Sans) | 24px · 400 · 자간 -0.02em | #1A1A1A |
| 마침표 | Black Han Sans | ‘한끼’와 동일 | #E0A800 |

로고는 홈으로 가는 링크를 품은 `h1` 하나다. 링크와 제목의 접근성 이름은 ‘우리집 한끼’다. 마침표는 읽기에서 제외한다. 각 탭 안의 화면 제목에는 `h2`를 쓴다. 냉장고의 검색과 장보기에서 돌아오면 보고 있던 식재료 또는 양념 탭으로 복귀한다.

‘한끼.’에 쓰는 세 글자는 [Google Fonts에서 받은 WOFF2](https://fonts.googleapis.com/css2?family=Black+Han+Sans&text=%ED%95%9C%EB%81%BC.&display=swap)를 앱에 저장했다. 첫 로드 이후 서비스 워커의 오프라인 캐시에서도 읽을 수 있다. [글꼴 사용 조건](../mobile/assets/webfonts/BlackHanSans-OFL.txt)

## 홈 한 줄

월요일 저녁 · **닭다리살** 먼저 써요

- 기기 시각으로 자정부터 아침, 오전 11시부터 점심, 오후 5시부터 저녁이다. 앱을 계속 보거나 다른 화면에서 돌아올 때도 갱신된다.
- ‘먼저 쓸 재료’와 같은 순서다. 냉장고에 입력한 기한 또는 앱에서 계산할 수 있는 예상 기한을 기준으로 오늘까지인 재료부터 남은 일수 순으로 고른다. 남은 일수가 같으면 냉장고의 식품 분류 순서로, 같은 분류에서는 이름순으로 고른다.
- 기한이 지났거나 남은 날을 계산할 수 없는 재료는 제외한다. 해당하는 재료가 없으면 구분점 없이 요일과 끼니만 남긴다.
- 회갈색 14px으로 표시하고 재료 이름만 굵게 한다. 긴 이름은 말줄임표로 줄여 문장 끝이 보이게 한다.

## 다시 확인하기

Fly v41을 다시 검수할 때는 [운영 커밋](../DEPLOY.md)의 `verify-brand.cjs`를 사용한다. `BASE_URL=https://our-table.fly.dev/ node verify-brand.cjs`로 Chromium을, 같은 명령 앞에 `BROWSER=webkit`을 붙여 WebKit을 확인한다. 별도의 브라우저 환경에서 예시 재료를 쓰고 가족 API를 차단한다.

`node prototypes/hankki/preview.mjs`로 예시 데이터가 있는 4185 화면을 연다. 별도의 로컬 개발 앱이 4186에서 실행 중이면 `node verify-brand.cjs`와 `BROWSER=webkit node verify-brand.cjs`로 상단 바 이미지, 글꼴과 간격, 접근성 이름, 시간 전환과 재료 선택을 확인한다. 검증은 새 브라우저 환경에서 예시 재료로 진행한다.
