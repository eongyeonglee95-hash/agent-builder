# 디자인 기준: 하루 한 장

2026-12-09에 사용자가 이전의 종이·세리프 편집 디자인을 거절하고 "A안 — 깔끔한 앱"을 골랐다. 이 문서가 현재 기준이다. `.impeccable/design.json`과 `research/surface-brief.md`·`research/editorial-design.md`는 이전 방향의 기록이며 현재 화면과 맞지 않는다.

## 원칙

- **쓰는 칸이 주인공이다.** 화면에서 가장 큰 글자는 질문이고, 가장 넓은 영역은 입력 칸이다. 로고와 기사 제목은 그보다 작다.
- **PC 기준, 휴대폰은 같은 화면을 쌓는다.** 넓은 화면은 읽기(왼쪽)와 쓰기(오른쪽)를 나란히, 760px 이하는 위아래로 둔다.
- **한 화면에 파란 버튼 하나.** 나머지 동작은 글자 버튼이나 테두리 알약이다.
- **한글과 영어는 같은 글꼴.** 한글 메뉴·버튼은 15px 이상으로 읽히게 둔다.
- 배지, 그라데이션, 설명용 카드, 장식 일러스트를 넣지 않는다. 회색 패널은 "읽는 글·참고 내용", 흰 바탕은 "내가 쓰는 곳"이라는 구분에만 쓴다.

## 색 (`dist/styles.css`의 `:root`)

| 이름 | 값 | 쓰임 |
|---|---|---|
| `--ink` | `#191f28` | 본문, 제목, 선택된 메뉴 |
| `--muted` | `#5f6b7a` | 보조 글씨, 상태, 선택 안 된 메뉴 |
| `--paper` | `#fff` | 바탕, 입력 칸 |
| `--panel` | `#f4f5f7` | 읽을거리, 힌트, 교정, 복습·이어쓰기 줄 |
| `--line` / `--line-strong` | `#e5e8eb` / `#c9cfd6` | 구분선 / 입력 테두리 |
| `--accent` | `#2962ee` | 주 버튼, 링크성 동작, 포커스, 선택 표시 |
| `--accent-soft` | `#eaf1ff` | 내가 다시 쓴 글, 쓴 날, 열린 힌트 |
| `--danger` | `#d92d20` | 오류 문구 (색만으로 전달하지 않는다) |

## 글자

Pretendard 가변 서체 한 파일(`dist/fonts/pretendard.woff2`, OFL)을 자체 제공한다. 서버 CSP가 외부 글꼴을 막으므로 CDN을 쓰지 않는다.

| 역할 | 크기 / 굵기 |
|---|---|
| 질문 | 28px / 700 (추가 질문 22px, 휴대폰 23px) |
| 화면 제목(읽을거리·기록·피드백) | 28px / 700 (휴대폰 24px) |
| 기사 제목(패널 안) | 26px / 700 |
| 쓰는 글 | 18px / 500, 줄간격 1.8 |
| 읽는 글 | 17px / 500, 줄간격 1.75 |
| 메뉴 | 16px / 600 |
| 버튼·본문 | 15–16px, 주 버튼 16px / 700 |
| 보조 정보 | 13–14px |

## 배치

- 머리줄과 본문 최대 1120px, 좌우 32px. 왼쪽부터 이름, 메뉴(오늘·읽을거리·기록), 오른쪽 끝에 날짜.
- 오늘: 위에 `읽고 쓰기 / 자유롭게 쓰기` 전환과 `글 접기`. 그 아래 5:7 두 칸. 버튼은 입력 칸 바로 아래 오른쪽.
- 글을 접거나 자유롭게 쓰기일 때, 그리고 읽을거리·기록·피드백은 가운데 760px 한 칸.
- 모서리: 패널 14–16px, 입력 10–14px, 주 버튼 12px, 알약 999px. 그림자는 선택된 전환 버튼과 대화창에만 쓴다.
- 누르는 영역은 40px 이상, 키보드 포커스는 2px 파란 외곽선(입력 칸은 테두리 색 변화).
- 인쇄는 A4에 제목과 내가 쓴 글만 남긴다.

## 읽을거리 카드

- Maximum width 1056px; row-first masonry with 4 desktop columns, 3 at 761–1259px, 2 below 761px. ResizeObserver measures cards after font, hook and viewport changes. Without it, regular grid rows remain usable.
- Image ratios: 1:1, 4:5 and 2:3, stable per article. Bundled cover ratios match their art direction. Image corners are 16px; the white bookmark button remains visible on touch screens.
- Image → category/source line → Korean hook (18px/800) → original English title (14px/500 with a hook, 16px/700 without). Long English titles clamp to two or three lines; the complete title remains the button's accessible name and tooltip. Source and bookmark are separate targets above the stretched reading button.
- 분야 색(타일 / 글자): 심리 `#e9e4f5`/`#5b4a8a`, 과학 `#dff0e6`/`#2f6b4a`, 기술 `#dfe9f7`/`#2f5488`, 문화 `#f7e1e6`/`#8a3f55`, 연예 `#fbe3d9`/`#9a4a2e`, 여행 `#d9efef`/`#2a6a6a`, 음식 `#f8e6d6`/`#8a5326`, 생활 `#f3ecd9`/`#72612a`.
- 감성은 그림에서만 낸다. 화면의 바탕·글꼴·버튼은 위 기준을 유지한다.

## 바꿀 때 확인

`node scripts/check-ui.cjs`, `check-learning-ui.cjs`, `check-discovery-ui.cjs`, `check-cloud-ui.cjs`(Playwright 모듈 경로 인자)가 320–1440px 넘침과 핵심 흐름을 검사한다. 검사는 `id`와 클래스 이름에 의존하므로 이름을 바꾸면 검사도 함께 고친다.

## 노트 칸과 그림 줄 · 2026-12-10

- 1100px 이상: 상단 바가 272px 왼쪽 칸(`--panel` 배경)이 된다. 위에서부터 이름, 최근 7일 막대(쓴 날 `--ink`), 쓴 글 목록(40px 그림 또는 분야 색 타일 + 날짜 + 첫 줄), 아래에 읽을거리·기록. 그보다 좁으면 기존 상단 바.
- 빈 장 아래 그림 줄: 정사각 그림 4장(좁은 화면 2열), 제목 13px 두 줄, 분야 색 글자. 글을 고르면 줄은 사라지고 읽기 글이 오른쪽 4/11 칸에 붙는다.
- 빈 장의 입력 칸은 220px로 낮춰 그림 줄이 첫 화면에 보이게 한다.

## 카드 띠와 한 줄 소개 · 2026-12-10

The later Pinterest refinement replaces the solid category band with a quiet 12px/700 text line: category color on the left, muted publisher link on the right. The Korean hook remains prominent. Unavailable images become compact category-colored text cards; the writing strip retains a square category tile. Secondary titles on colored fallback cards use `--ink` for contrast.

Three story-specific AI covers ship with the app: a vivid television still life, a cinematic cat portrait and a blue observatory illustration. Future local generation varies photography and illustration by subject rather than applying the same soft-focus treatment everywhere. These are editorial covers, not source photos. See [imagery contract and provenance](research/pinterest-reading.md).

## 하루 한 문장 · 2026-12-10

스타일은 `dist/daily.css`에 따로 둔다. 빈 종이 위에 놓이고 아래 선 하나로 노트와 나눈다. 한국어 문장은 24px/800, 영어 문장은 18px, 설명과 이름은 13~14px 회색. `담기`는 회색 알약, 담은 뒤에는 옅은 파랑. 상자·배지·그림자는 쓰지 않는다. 읽기 글을 붙였거나 지난 날짜를 볼 때는 숨긴다. 가족 로그인은 기존 로그인 화면 틀을 그대로 쓰고 이름은 주 버튼으로 세로로 쌓는다.
