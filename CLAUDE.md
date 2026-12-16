# dev_agents 작업공간

여러 에이전트를 각자 폴더에서 개발하는 저장소다. 폴더끼리 규칙·문서·데이터를 섞지 않는다.

| 폴더 | 내용 | 먼저 읽을 것 |
|---|---|---|
| `dev_agents/app-stories/` | 우리 집 앱 노트 — 둘이서 은퇴·오늘 한끼 발표 페이지 | `AGENTS.md`·`README.md`·`PLAN.md` |
| `dev_agents/retire-together/` | 둘이서은퇴 — 부부 연금·현금 리밸런싱 가계 노트 (제품) | 그 폴더의 `CLAUDE.md` |
| `dev_agents/cooking/` | 요리 실습 에이전트 | `README.md`·`PLAN.md` |
| `dev_agents/saju/` | 신년운세(사주) 리서치·시안 | `README.md`·`CODEX_HANDOFF.md` |
| `dev_agents/tarot/` | 타로 리서치 | `README.md` |
| `dev_agents/english-daily/` | 하루 한 장 — 영어 작문 노트·코치 시안 | `README.md`·`PLAN.md` |
| `dev_agents/swallow-stories/` | 제비 이야기 — 육아 경험 만화 쇼츠와 제작 현황판 | `AGENTS.md`·`README.md`·`PLAN.md` |

- 명령(pytest·uv·npm·scripts)은 해당 에이전트 폴더 안에서 실행한다. 예: `cd dev_agents/retire-together && uv run pytest`
- 새 에이전트는 `dev_agents/<이름>/`에 README·PLAN·research/ 패턴으로 만든다.
- `.claude/`(스킬·서브에이전트)와 `.agents/`(Codex 스킬)는 저장소 루트에 둔다. 둘이서은퇴용 스킬(`wiki-research`, `wiki-updater`)의 경로는 `dev_agents/retire-together/` 기준이다.

## 화면·문서의 한글 문구

- 사용자가 읽는 한글(앱 화면 문구, 안내문, 공유용 문서)을 새로 쓰거나 고칠 때는 `humanize-korean` 스킬(사용자 범위 플러그인 `humanize-korean@im-not-ai`)의 규칙으로 AI 티·번역투를 점검한다. 여러 문구를 한꺼번에 바꿀 때는 바꾸기 전에 고친 안을 먼저 보여 준다.
- 버튼·라벨처럼 짧은 문구는 스킬의 긴 글 절차 대신 규칙만 적용한다: 한자어 명사 나열보다 동사, "~을 위해/~에 대해/~할 수 있어요" 남발 금지, 뜻이 같은 말은 한 가지로 통일.

## 칸반 화면 검수
화면 캡처 검수·칸반 검수 사항은 `.agents/skills/kanban-visual-review/SKILL.md`를 따른다. Claude와 Codex가 같은 원본을 사용한다. 캡처를 카드 아래에 첨부하고 사용자 확인 체크와 AI 검증을 구분한다.

## 공통 디자인 기준
UI 설계·수정·검수는 루트 `DESIGN_PRINCIPLES.md`를 따른다. Claude와 Codex 모두 불필요한 여백·상투적인 문구·과한 장식을 줄이고 이미지 비율과 정보 배치를 실제 캡처로 확인한다. 관련 디자인 스킬은 해당 문서의 기준으로 선택한다.
