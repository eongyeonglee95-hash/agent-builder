# 가족용 온라인 배포

## 가족 모드로 Fly.io에 올리기 · 2026-12-10

상태: **설정만 준비했고 아직 올리지 않았다.** 부부 둘이 쓰는 용도라 아래 Supabase·Railway 구성 대신 요리 앱과 같은 방식(Fly.io 서버 1대 + 볼륨의 SQLite + 가족 암호)을 쓴다. 아래 Supabase 구성은 공개 가입이 필요해질 때를 위해 남겨 둔다.

- 설정 파일은 `fly.toml`(앱 이름 `haru-hanjang`, 도쿄, shared-cpu-1x 512MB, 볼륨 `haru_data` → `/data`). 서버는 반드시 1대다.
- 저장: `/data/m1.sqlite`, `/data/m2.sqlite`(사람별 노트·읽을거리·사용량), `/data/daily.sqlite`(하루 한 문장), `/data/thumbnails/`(그림). 볼륨이 없으면 다시 올릴 때 기록이 사라진다.
- `FAMILY_PASSCODE`가 있으면 `NODE_ENV=production`이어도 Supabase 설정을 요구하지 않는다.
- 컨테이너는 볼륨에 쓰기 위해 root로 실행한다.

| 환경변수 | 용도 | 비밀 |
| --- | --- | --- |
| `FAMILY_PASSCODE` | 가족 암호, 8자 이상 | 비밀 |
| `FAMILY_MEMBERS` | 고를 이름, 쉼표로 구분(최대 6명, 12자 이내). **순서가 저장 파일을 정하므로 나중에 순서를 바꾸지 않는다.** 사람을 더할 때는 끝에 붙인다 | 비공개 설정 |
| `OPENAI_API_KEY` | 첨삭·읽기 글·그림·문장 비교 | 비밀 |
| `APP_URL` | 앱 주소. `fly.toml`에 있음 | 아니오 |
| `DATA_DIR` | 저장 폴더. `fly.toml`에 `/data` | 아니오 |

```sh
fly apps create haru-hanjang                       # 처음 한 번
fly volumes create haru_data -r nrt -s 1 -a haru-hanjang
fly secrets set -a haru-hanjang --stage FAMILY_PASSCODE='…' FAMILY_MEMBERS='이름1,이름2' OPENAI_API_KEY='…'   # 값은 채팅·Git에 남기지 않는다
fly deploy --ha=false                              # 올리기, 다시 올리기
fly logs -a haru-hanjang
```

- 안 쓰면 서버가 꺼지고 접속하면 다시 켜진다. 처음 열 때 몇 초 걸린다.
- GitHub에 푸시해도 자동으로 올라가지 않는다.
- 휴대폰: 주소 열기 → 암호 → 이름 → 공유 → 홈 화면에 추가.
- 이 컴퓨터에 있던 기존 글(`.data/writing.sqlite`, 브라우저 저장분)은 자동으로 옮겨지지 않는다.
- 올린 뒤 확인할 것: 암호 없이는 401, 두 기기에서 각자 로그인, 하루 한 문장 주고받기, 다시 올린 뒤 기록 유지, AI 비교 한 번.

현재 코드는 Supabase Auth·PostgreSQL과 Railway 배포를 준비한 상태다. 실제 프로젝트 생성, 계정 등록, 비밀 환경변수 설정, 온라인 배포는 서비스 계정 연결 후 진행한다. 아직 운영 URL은 없다. 초기 대상은 초대한 계정이며 공개 회원가입·결제는 포함하지 않는다.

## 배포 구성

- Railway: Node 26 앱 한 인스턴스. `Dockerfile`로 브라우저 인증 라이브러리를 빌드하고 서버를 실행한다.
- Supabase: 이메일·비밀번호 로그인과 PostgreSQL. 각 데이터 테이블의 `user_id`와 RLS가 기록·취향·읽기·RAG 검색을 분리한다.
- OpenAI: 기존 키를 서버 환경변수로 재사용한다. 브라우저에는 Supabase의 공개용 키만 전달한다.
- 초안·복습도 DB에 기록별로 저장한다. 브라우저에는 계정별 임시 사본과 미전송 변경을 보관한다. 다른 기기의 최신 글과 충돌하면 양쪽 글과 수정본을 보여 주고 사용자가 선택한다.

Supabase의 `english_daily` 스키마를 Data API의 공개 스키마로 추가하지 않는다. 서버의 DB 연결은 매 트랜잭션마다 `authenticated` 역할과 검증된 사용자 ID를 설정하므로, DB 연결 계정의 기본 권한으로 사용자 데이터를 조회하지 않는다.

## 최초 설정 순서

1. Supabase와 Railway 계정 및 프로젝트 접근을 연결한다. DB와 앱 서버는 가까운 리전을 고른다.
2. Supabase 프로젝트를 만든다. Auth에서 공개 가입을 끄고, 사용할 두 계정을 관리자 화면에서 등록한다. 이메일 확인 상태와 로그인 비밀번호를 설정한다. 비밀번호와 연결 문자열은 채팅이나 Git에 남기지 않는다. 이메일 초대·비밀번호 찾기를 운영할 때는 별도의 SMTP 설정과 해당 사용자 요청이 필요하다.
3. Supabase의 프로젝트 URL, publishable key, PostgreSQL **Session pooler** 연결 문자열을 확인한다. DB 연결에는 TLS 인증서 검증을 적용한다. 인증서가 별도로 필요한 연결은 `DATABASE_CA`를 설정한다.
4. Railway에서 이 GitHub 저장소를 연결하고 서비스 루트 디렉터리를 `/dev_agents/english-daily`로 설정한다. 해당 폴더의 Dockerfile을 사용한다.
5. 공개 도메인을 생성하고 아래 환경변수를 등록한다. 초기 배포는 초대 계정만 통과하며, 로그인하지 않은 API 요청은 거절한다.
6. 배포 전 명령을 `npm run db:migrate`, 시작 명령을 `node server.mjs`, 상태 검사 경로를 `/healthz`로 지정한다. **Replica는 1개**로 유지한다. 마이그레이션은 적용한 파일의 해시를 확인하며 이미 적용한 SQL을 임의로 바꾸지 않는다.
7. 배포 후 두 실제 계정에서 로그인, 동일 날짜·주제의 글 분리, 기기 간 복원, 재배포 후 데이터 유지, AI 피드백 한 번과 기록 내려받기를 확인한다. 실제 AI 확인은 API 사용료가 발생한다.

2026-12-08 Railway 문서에서는 신규 서비스의 `railway.json`/`railway.toml` 사용을 막고 있다. 이 앱은 Dockerfile과 서비스 설정으로 배포하며, 오래된 config-as-code 파일을 만들지 않는다. [Railway 문서](https://docs.railway.com/config-as-code)

| 환경변수 | 용도 | 비밀 여부 |
| --- | --- | --- |
| `NODE_ENV` | `production` | 아니오 |
| `APP_URL` | 생성한 HTTPS 앱 주소 | 아니오 |
| `SUPABASE_URL` | Supabase 프로젝트 주소 | 아니오 |
| `SUPABASE_PUBLISHABLE_KEY` | 브라우저 인증용 공개 키 | 공개용 |
| `DATABASE_URL` | Supabase Session pooler 연결 문자열 | 비밀 |
| `OPENAI_API_KEY` | 기존 AI 키 | 비밀 |
| `APP_ALLOWED_EMAILS` | 접속을 허용할 이메일, 쉼표로 구분 | 비공개 설정 |
| `COACH_MODEL`, `READING_MODEL` | 현재 모델 설정을 필요할 때 재정의 | 아니오 |
| `DAILY_REVIEW_LIMIT` | 계정당 하루 새 평가 요청, 기본 10 | 아니오 |
| `DAILY_READING_LIMIT` | 계정당 하루 새 학습 글 생성 요청, 기본 5 | 아니오 |

`PORT`는 Railway가 제공한다. 브라우저 환경변수나 정적 파일에 OpenAI 키·DB 비밀번호를 넣지 않는다. 준비된 마이그레이션은 `supabase/migrations/001_english_daily.sql`이다. 일일 제한은 UTC 기준 요청 횟수이며 금액 상한이 아니다. 생성 시도 후 실패한 요청도 횟수에 포함될 수 있다.

## 비용과 기록 보관

Supabase Free는 DB 500MB를 제공하고 1주일 비활성 상태에서 일시 중지될 수 있다. 자동 일일 백업 7일 보관은 Pro 항목이므로 Free에 있다고 가정하지 않는다. 처음 두 사람이 사용할 때는 Free로 검증하고, 중요한 기록의 정기 백업이나 공개 운영은 별도로 구성한다. [Supabase 가격](https://supabase.com/pricing)

Railway Hobby는 월 최소 사용액 $5이며 $5의 사용 크레딧을 포함하고 초과 리소스 사용은 추가 과금된다. OpenAI 사용료는 별도다. 실제 사용량과 서비스의 최신 요금을 확인한다. [Railway 가격](https://railway.com/pricing)

`기록 → 계정 → 내 기록 내려받기`는 서버 기록과 해당 기기의 아직 전송되지 않은 초안을 함께 JSON으로 내려받는다. 서버에 연결되지 않으면 이 기기의 사본만 내려받았음을 명시한다. 이는 수동 데이터 사본이며 DB 전체의 자동 백업이나 자동 복원 기능은 아니다.

기존 로컬 `.data/writing.sqlite`와 브라우저 저장 데이터는 그대로 보존한다. 새 온라인 계정에 자동으로 귀속하거나 업로드하지 않는다. 기존 데이터를 옮길 때에는 대상 계정과 범위를 확인한 별도 가져오기 작업이 필요하다.

## 검증 범위와 다음 단계

로컬 SQLite 회귀 검사, PostgreSQL 엔진(PGlite)의 실제 RLS·트랜잭션·충돌·사용량 제한 검사, 모의 인증 브라우저의 두 사용자/두 기기/오프라인/내보내기를 검증한다. 실제 Supabase·Railway 연결 및 Docker 이미지 실행은 계정 연결 후 별도로 확인해야 한다. 현재 개발 환경에는 Docker 실행기가 없다.

공개 가입 전에 필요한 항목은 가입·이메일 확인·비밀번호 재설정, 계정 삭제, 운영 백업 및 복원 연습, 운영 로그·알림과 전체 AI 지출 관리다. 여러 서버 인스턴스로 늘리기 전에는 AI 작업의 중복 실행 방지를 DB/작업 큐 수준으로 확장한다. 초기 허용 이메일 목록은 공개 가입을 여는 스위치로 사용하지 않는다.

학습 화면은 읽기 → 작문 → 피드백 → 다시 쓰기로 유지한다. 가족 사용 기록을 먼저 쌓아 실제 작성·수정 지속 여부와 비슷한 조건의 작문 변화를 본 뒤 기능을 추가한다.
