# 하루 한 장 · 영어 노트

짧은 글을 읽고, 질문 하나에 답하고, AI 피드백으로 문장을 고치는 영어 학습 앱. 로컬 모드와 초대 계정용 온라인 모드를 지원한다.

학습 목표와 코치의 기본 원칙은 [LEARNING.md](LEARNING.md), 연구·예시·개인 기억을 쌓을 기준은 [학습 RAG 설계](research/learning-rag.md)에 있다. 새 원칙 문서의 런타임 연결과 교수 지식 색인은 다음 작업이며 현재 파일을 자동으로 읽지는 않는다.

## 실행

Node.js 26 이상에서 이 폴더 안에서 실행한다.

```sh
npm install
npm run dev
```

로컬 주소: `http://127.0.0.1:4180`. 온라인 설정이 없으면 로컬 주소에만 바인딩한다. `PORT`로 포트를 바꿀 수 있다.

서버는 공통 `../.env.local`의 `OPENAI_API_KEY`를 읽는다. 실행 환경 > 이 폴더 `.env.local` > 이 폴더 `.env` > 공통 파일 순서로 우선한다. `.env.example`은 선택 설정 예시이며 실제 키는 Git에 넣지 않는다. `COACH_MODEL` 기본값은 `gpt-6-astra`, `READING_MODEL` 기본값은 `gpt-6.2-astra`다.

## 사용 흐름

- 처음 열면 왼쪽에 짧은 기사, 오른쪽에 질문 하나와 쓰는 칸이 보인다. PC에서는 커서가 쓰는 칸에 놓인 채 열린다. `글 접기`로 입력에 집중하고 `글 보기`로 다시 확인한다. 이미 쓴 글은 다시 열 때 읽기를 접어 입력부터 보여 준다.
- 자유 작문은 `My day`로 시작한다. 질문 위에서 `Food`, `Places` 등 여덟 가지 주제 중 하나를 누르면 그날의 질문과 해당 주제의 초안이 열린다. Reading에서는 분야를 눌러 전체 기사나 저장한 글을 좁혀볼 수 있다. 자주 추천받을 분야는 `Preferences`에서 고른다.
- 질문 옆의 힌트 아이콘으로 질문 뜻과 첫 문장 예시를 연다. 현재 질문에 글을 쓴 뒤에만 `질문 추가`가 나타나며 연결 질문을 최대 세 개 더 연다.
- 입력은 자동저장된다. `피드백 받기` 한 번으로 원문을 보존하고 AI 평가를 요청한다. 5단어부터 가능하며, 30단어 미만은 점수를 남기지 않는다.
- 좋은 점 하나와 핵심 교정 최대 두 개를 보고 별도로 다시 쓴다. 평가 근거와 긴 글의 점수는 접어 둔다.
- `읽을거리`에서 추천·검색·기사 저장·관심 설정을, `기록`에서 지난 글·날짜 선택·학습 변화를 확인한다. 이전 날짜의 피드백이 있으면 지난 표현 복습을 제공한다.

기존 초안·네 답변·첫 완료 원문·평가 원문·힌트 사용·수정본을 보존한다. 평가가 이미 있으면 새 API 요청 없이 기존 결과를 연다. 점수는 문법·어휘·문장 다양성·내용 연결의 비공식 1–5 학습 기록이다. 주제·분량·힌트 조건이 다른 점수만으로 실력 향상을 판정하지 않는다. 5/30단어 기준은 제품 가정이며 검증된 능력 판정 기준이 아니다.

미리보기 탭, 중복 날짜 이동, 분량 목표, 별도 완료/평가 버튼, 상시 인쇄·다운로드 버튼과 기사별 관심/난도 버튼을 제거했다. A4 출력은 브라우저 인쇄(Ctrl/Cmd+P)로 제공한다. 긴 글은 여러 장으로 이어질 수 있다. 브라우저 저장에 실패하면 오류와 긴급 내려받기를 표시한다. 제거한 UI의 기존 데이터는 지우지 않는다.

## 읽을거리와 취향

무료 RSS 18개에서 제목·요약·출처를 모은다: Smithsonian, ScienceDaily Psychology/Offbeat, Guardian Travel/Food, NASA, Ars Technica, 그리고 2026-12-10에 더한 연예·방송(Variety, NPR TV/Movies, BBC Entertainment, Guardian TV/Film/Music, The A.V. Club, Soompi)과 읽을거리(BBC Culture, Mental Floss). 같은 날 수집은 635편, 그중 연예·방송이 241편이었다. Reddit, National Geographic, Reader's Digest는 자동 접근을 막고 있어 넣지 않았다. 2026-12-07 첫 수집은 중복 제거 후 209편이었다. 앱을 열었을 때 마지막 확인이 6시간 이상 지났으면 갱신하고 실패하면 기존 목록을 유지한다. 서버가 꺼진 동안의 예약 수집은 없다.

관심 설정 창에는 관심 분야와 읽기 난도를 먼저 보여 준다. 키워드·제외 키워드·매체·제목으로 취향 고르기는 `세부 설정`에서 연다. 기본 항목만 바꿔도 접힌 세부 설정을 보존하며 저장에 실패하면 입력을 유지한다. 닫기나 Escape는 저장하지 않은 폼 변경을 취소한다. 제목으로 취향을 고르는 동작은 즉시 반영된다. 관심에 가까운 글 두 편과 다른 분야 한 편을 목표로 추천하되 후보가 부족하면 가능한 글을 사용한다. 규칙 기반 추천이며 학습된 개인화 모델은 아니다. 이전 관심/어려움 피드백은 그대로 추천에 반영한다.

앱을 열면 빈 장(`What happened today?`)이 먼저 나오고, 그 아래 `그림을 보고 쓰고 싶다면` 줄에 추천 글 그림 네 장이 있다. 그림을 누르면 그 글을 학습 글로 준비해 오른쪽에 붙인다. 넓은 화면(1100px 이상)에서는 상단 바가 왼쪽 노트 칸이 되어 최근 7일 표시와 지금까지 쓴 글 목록을 보여 준다. `읽고 쓰기/자유롭게 쓰기` 전환은 없앴고, 글을 고른 뒤에는 `그림 없이 쓰기`로 돌아간다.

카드는 그림 아래에 분야 색 띠(왼쪽 분야, 오른쪽 출처 매체)를 두고, 그 밑에 한국어 한 줄 소개와 영어 원제목을 보여 준다. 한 줄 소개는 `POST /api/hooks`가 제목·요약만으로 한 번에 최대 12편씩 만들어 `article_candidates.hook_ko`에 저장한다(하루 30회 한도 `DAILY_HOOK_LIMIT`, 로컬 모드만). 없으면 영어 제목만 보인다. 그림이 AI가 그린 것임을 목록 아래에 적는다.

읽을거리는 그림 카드 모음이다. 카드에는 그림, 제목, 분야·매체만 두고 요약은 보이지 않는다. 그림이 없을 때는 분야별 색 타일이 보인다. 로컬 모드에서는 화면에 보인 카드의 그림을 `gpt-image-2.6-flare`(변경: `IMAGE_MODEL`)로 한 번만 만들어 `.data/thumbnails/`에 보관하고, 하루 새 그림은 기본 40장(`DAILY_THUMBNAIL_LIMIT`)까지다. 그림 생성에는 API 비용이 발생한다. 온라인(Supabase) 모드에는 그림 저장소가 아직 없어 색 타일만 보인다. 카드를 누르면 허용된 출처의 실제 본문에서 짧은 영어 글, 질문 네 개, 표현 세 개를 만든다. 북마크로 저장하고 매체명을 눌러 원문을 연다. 검색은 돋보기에서 열고 Escape로 지우며 닫는다. 본문이 없으면 오류를 표시하며 제목만으로 내용을 만들지 않는다. 쉬운 난도는 약 120단어, 표준은 약 160단어다. 같은 기사·난도는 저장한 결과를 재사용한다. 검토한 읽기 8편과 일상 작문 7세트는 `준비된 학습 글`에서 계속 선택할 수 있다.

## Agent와 RAG

OpenAI SDK의 Agents API 코치는 `search_past_writing`, `get_learning_history`, `search_reading_articles`를 호출한 뒤 구조화된 피드백을 만든다. `text-embedding-3-small` 512차원 임베딩과 코사인 유사도로 이전 날짜의 평가된 원문을 검색한다. 현재·미래 날짜나 다른 프로젝트의 데이터는 검색하지 않는다.

읽기 RAG에는 본문·카테고리·태그·출처·질문을 버전별로 저장한다. 선택한 읽기의 정확한 버전과 관련 자료를 최대 세 편 반환하며 검색 결과에 있는 근거만 인용한다. RSS 후보는 별도 `article_candidates`, 준비한 읽기는 `reading_articles`에 저장한다. `npm run index:readings` 또는 다음 평가가 누락된 임베딩만 생성한다. 자료 수정 시 `version`을 올려 이전 평가 근거를 보존한다.

로컬 모드에서는 평가 원문·임베딩·결과·수정본을 `.data/writing.sqlite`, 일반 초안과 복습 답변을 현재 브라우저에 저장한다. 온라인 모드에서는 초대된 Supabase 계정으로 로그인하고 초안·복습·평가·취향·읽기를 PostgreSQL에 사용자별로 저장한다. 브라우저 사본도 계정별로 분리한다. 다른 기기와 저장이 충돌하면 양쪽 글과 수정본을 확인해 선택한다. Agents 원격 세션은 결과를 저장한 뒤 정리한다. 공개 회원가입과 수정본 자동 재평가는 없다. 키와 데이터베이스는 정적 파일 허용 목록 및 Git에서 제외한다. 기사 생성과 평가에는 API 비용이 발생한다.

## 디자인과 검증

흰 바탕에 Pretendard 가변 서체 하나를 한글·영어 공통으로 쓰고 로컬에서 제공한다. 읽을거리는 옅은 회색 패널, 쓰는 칸은 테두리가 있는 흰 입력 영역, 주요 동작은 파란 버튼 하나다. 폰트와 OFL 라이선스는 `dist/fonts/`에 있다. 2026-12-09에 사용자가 이전 종이·세리프 편집 디자인을 거절해 교체했다. 이전에 참고한 편집 디자인은 [research/editorial-design.md](research/editorial-design.md), 현재 구현 기준은 [DESIGN.md](DESIGN.md), 학습 연구의 근거와 한계는 [research/architecture.md](research/architecture.md)에 정리했다.

`npm test`는 원문 불변성·검색·짧은 피드백·입력·출처·RSS·취향·읽기 버전·DB 마이그레이션을 검사한다. `node scripts/check-ui.cjs`는 Playwright Test로 새 핵심 흐름과 반응형 화면을 검증한다. `@playwright/test`를 별도로 설치하거나 스크립트 첫 인자에 설치된 모듈의 절대 경로를 전달한다. 모든 브라우저 AI 응답은 명확히 표시한 fixture이며 실제 유료 API를 호출하지 않는다. 이전의 다섯 UI 검증 파일은 이 통합 검사로 대체했다.

`npm run check:api`는 키를 출력하지 않고 접근을 확인한다. `node scripts/check-agent.mjs`는 메모리 DB에서 실제 두 평가와 RAG를 확인하고, `--short`는 짧은 피드백 한 번을 확인한다. `node scripts/check-discovery-live.mjs`는 실제 기사 생성·검색을 확인한다. 이 세 종류의 AI 생성 검증에는 비용이 발생하며 사용자 기록에 테스트 글을 넣지 않는다.

## 온라인 배포

Supabase Auth·PostgreSQL + Railway 구성과 환경변수는 [DEPLOY.md](DEPLOY.md)에 있다. `npm run build`로 인증용 브라우저 라이브러리를 만들고, `npm run db:migrate`로 준비한 DB 스키마를 적용한다. Dockerfile은 Node 26에서 앱을 실행하며, 운영 설정이 빠지면 로컬 모드로 조용히 전환하지 않고 시작을 거절한다. 실제 서비스 계정과 운영 URL은 아직 연결되지 않았다.

계정별 일일 기본 제한은 새 평가 10회·학습 글 생성 5회(UTC)다. 캐시된 결과는 다시 차감하지 않는다. `기록 → 계정`에서 로그아웃하거나 서버 기록과 미전송 기기 초안을 함께 내려받는다. 기존 로컬 기록은 자동으로 온라인 계정에 가져오지 않는다.

`node scripts/check-cloud-ui.cjs`는 동일한 Playwright 모듈 인자를 지원하며 모의 로그인, 두 사용자 분리, 두 기기 복원, 수정본 충돌, 미전송 초안 복구·내보내기, 연결 재시도와 계정 전환 중 이전 글의 저장 차단을 검사한다. DB 격리는 PostgreSQL 엔진 PGlite로 RLS를 직접 실행해 검증하며 실제 Supabase 접속을 검증했다는 의미는 아니다.

`node scripts/check-package.mjs`는 별도의 임시 폴더에 운영 의존성만 설치하고 실제 HTTP 요청·자산·임시 기록 저장·불완전한 운영 설정의 시작 거절을 확인한다. 먼저 `npm run build`가 필요하다. 실제 키나 사용자 기록을 사용하지 않으며 검사 후 임시 폴더를 지운다.


## 다시 쓰러 오는 흐름

해외 서비스 조사와 구현 판단은 [research/returning-writer.md](research/returning-writer.md)에 정리했다. 가장 최근의 이전 글이 미완성이면 바로 이어 쓰고, 그렇지 않으면 지난 피드백의 연습 질문을 간격을 두고 다시 꺼낸다. 오늘 입력한 복습은 새로고침해도 바뀌지 않는다. 참고 문장은 닫아 두고 AI 제안임을 표시한다.

수정본 저장 후에는 평가 원문과 직접 고친 글을 비교한다. 기록에는 최근 7일치 노트, 최신 수정본 비교, 피드백에서 모은 표현이 나온다. 날짜는 노트/복습에 지정한 학습 날짜이며 접속·작성 시간을 측정한 활동 로그가 아니다. 수정 횟수나 작성 일수로 영어 실력 향상을 단정하지 않는다. 표현은 최근 평가 30개에서 중복을 제거해 최대 12개를 표시하며 이전 피드백도 각 글에서 열 수 있다.

`node scripts/check-learning-ui.cjs`는 기존 검사와 같은 Playwright 모듈 인자를 받아, 이어쓰기·개인 복습·수정본 증거·노트 집계·320–1440px 화면을 합성 데이터로 검증한다. 새 추천이나 복습을 위해 유료 AI를 추가 호출하지 않는다.

`node scripts/check-discovery-ui.cjs`는 같은 모듈 인자를 받아 관심 설정의 저장·취소·실패·접힌 항목 보존, 제목 취향·북마크의 키보드 포커스, 검색·갱신 복구, 320–1440px 목록과 설정 창을 모의 데이터로 검사한다. 실제 개인 취향을 바꾸거나 유료 API를 호출하지 않는다.

## Reading imagery update · 2026-12-10

The Pinterest refinement replaces the earlier blank-tile fallback with compact text cards and expands recommendations to at most 12. Three exact-story covers are bundled for both local and cloud mode; other cloud covers still need storage/generation support. Existing local thumbnails remain cached, and future local generation uses varied subject-specific photography or illustration. See [imagery contract, prompts and runtime limits](research/pinterest-reading.md). Run `node scripts/check-editorial-ui.cjs <Playwright module path>` for the focused browser checks.

## 하루 한 문장과 가족 모드 · 2026-12-10

- **하루 한 문장**: 첫 화면 맨 위에 한국어 한 문장이 매일 하나 나온다(한국 시간 자정에 바뀜, `lib/sentences.mjs`의 100문장을 차례로). 영어 한 줄을 쓰고 `Check`나 Enter를 누르면 내 문장 피드백과 뜻 전달률(AI 추정)이 나온다. 상대가 쓴 문장도 볼 수 있다. 예문 세 개는 `다른 표현 보기`에서 펼친다. 마음에 드는 문장은 `담기`로 모으고 `기록 → 하루 한 문장 모음`에서 다시 본다. 처음 쓴 문장은 고칠 수 없다. AI 호출은 한 사람이 하루 한 번이고 `DAILY_SENTENCE_LIMIT`(기본 5)로 막는다.
- **가족 모드**: `FAMILY_PASSCODE`(8자 이상)와 `FAMILY_MEMBERS`(쉼표로 나눈 이름)를 주면 켜진다. 암호 하나로 들어와 이름을 고르고, 기기는 180일 동안 다시 묻지 않는다. 노트는 사람마다 따로 저장하고(`DATA_DIR/m1.sqlite`, `m2.sqlite` …) 하루 한 문장만 같이 본다(`DATA_DIR/daily.sqlite`). 암호를 10번 틀리면 15분 잠긴다. 암호를 바꾸면 모두 로그아웃된다.
- **홈 화면에 추가**: `app.webmanifest`와 아이콘이 있어 휴대폰 홈 화면에 앱처럼 올릴 수 있다. 오프라인 동작은 없다.
- 로컬에서 가족 모드로 보기: `FAMILY_PASSCODE=시험용암호 FAMILY_MEMBERS=이름1,이름2 DATA_DIR=.data/family npm run dev`
- 검사: `node scripts/check-family-ui.cjs <Playwright 모듈 경로>`는 임시 폴더와 4193 포트로 서버를 직접 띄워 두 사람 흐름을 확인한다. AI 키를 비워 두므로 비용이 들지 않는다.
- Fly.io 배포 절차는 [DEPLOY.md](DEPLOY.md)의 `가족 모드로 Fly.io에 올리기`를 본다. **아직 올리지 않았다.**
