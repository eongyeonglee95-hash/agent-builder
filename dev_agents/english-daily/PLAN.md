# 작업 계획

1. 완료: 한 주제와 질문 네 개, 자동저장, 날짜·주제별 초안, 모아 보기와 A4 인쇄.
2. 완료: Agents API 평가, 평가 전 원문과 힌트 보존, 이전 작문과 읽기 본문 RAG.
3. 완료: 검토한 읽기 8편과 기존 일상 주제 7개 보존.
4. 완료: 무료 RSS 7개 수집·중복 제거·갱신 캐시·출처별 실패 상태.
5. 완료: 취향 설정, 제목 10개 선택, 관심/난도/보관 피드백, 관심과 탐색을 섞은 추천.
6. 완료: 선택한 실제 본문을 학습 글로 재구성, 출처 검증·캐시·버전 보존·읽기 RAG 등록.
7. 완료: 짧게 읽기 + 질문 하나로 즉시 시작, 후속 질문 순차 추가, 분량 목표 없이 시작, 무점수 짧은 피드백, 별도 수정본과 이전 날짜 복습.
8. 완료: 뉴욕 매거진 참고 편집 디자인, 중복 버튼 제거와 한 번의 피드백 요청. 얇은 글씨에 대한 사용자 피드백을 반영해 Lora 700/600/500과 더 진한 보조색으로 가독성을 보완했다.
9. 구현·로컬 검증: 힌트 아이콘과 조건부 추가 질문, 초대 계정 로그인, PostgreSQL RLS, 클라우드 초안·복습 저장, 충돌 비교, 계정별 AI 요청 제한, JSON 내보내기.
10. 구현·로컬 검증: 해외 서비스 조사 기반의 미완성 글 복귀, 날짜 간격을 둔 개인 복습, 저장된 원문/수정본 비교, 최근 7일치 노트와 AI 제안 표현 열람.
11. 준비: Supabase·Railway 계정 연결, 허용할 이메일 설정, 실제 마이그레이션·배포·운영 확인.
12. 조사 완료·설계 제안: [영어 작문 학습 연구](research/writing-learning.md). Swain·Schmidt·Hyland·Ellis 등의 연구와 교정 메타분석을 검토하고 두 가지 모드의 학습 목표를 정리했다.
13. 문서 완료: [학습 목표와 기본 원칙](LEARNING.md), [학습 RAG 기준](research/learning-rag.md), 개발 시 참조할 `AGENTS.md`. 고정 정책과 검색 자료, 연구 근거와 제품 가정, 원문·수정·독립 사용 증거를 구분했다. 새 정책의 런타임 연결과 교수 지식 색인은 아직 하지 않았다.
14. 다음: 자유일기·읽고 쓰기 모드 분리와 모드별 코칭, 고정 학습 정책 연결·버전 기록, 읽기 시작·종료와 읽기·쓰기 소요 시간 저장.
15. 다음: 검토된 교수 지식 카드와 개인 학습 관찰을 연결하고, 비슷한 조건의 새 과제에서 배운 표현의 독립 사용과 평가 일관성을 검증한다. 실제 사용 기록을 바탕으로 난도와 분량을 조정한다.
16. 구현·로컬 검증: 관심 설정을 분야·난도 중심의 별도 창으로 정리하고 세부 항목을 접었다. 읽을거리는 제목으로 여는 짧은 목록, 북마크, 필요할 때 여는 검색으로 간소화했다. 기존 관심사와 학습 글을 보존한다. 단위 검사 29개, 기존 UI·계정 검사 각 12그룹, 새 읽을거리 검사 10그룹을 통과했다. 독립 리뷰의 취향 선택 포커스 지적은 수정 후 해결 판정을 받았다.
17. 구현·로컬 검증(2026-12-09): 사용자가 종이·세리프 편집 디자인을 거절해 흰 바탕·Pretendard·파란 주 버튼의 앱 화면으로 교체했다. PC 기준으로 읽기(왼쪽 패널)와 쓰기(오른쪽)를 나란히 두고 휴대폰에서는 위아래로 쌓는다. 메뉴를 오늘·읽을거리·기록으로 키우고 이름을 `하루 한 장`으로 표시한다. 14번 중 화면의 `읽고 쓰기 / 자유롭게 쓰기` 전환과 빈 자유일기(`free-diary`)를 넣었다. 모드별 코칭, 고정 학습 정책 연결, 시간 기록은 아직이다. 단위 검사 29개와 UI 검사 4묶음(12·8·10·12그룹)을 통과했다.
19. 구현·로컬 검증(2026-12-09): 읽을거리를 핀터레스트식 카드 모음으로 바꾸고, 분야별 색 타일과 AI 썸네일(로컬 디스크 보관, 하루 40장 제한)을 넣었다. 준비한 학습 글에도 같은 그림을 위에 보여 준다. 실제 그림 3장 생성을 확인했다. 온라인 모드의 그림 저장(DB 또는 스토리지, 마이그레이션)은 아직이다. 단위 검사 32개, UI 검사 4묶음 통과.
18. 다음 제안(미착수): 모르는 말을 한글로 섞어 써도 코치가 표현을 알려 주기, 배운 표현의 독립 재사용을 `혼자 썼어요`로 기록, 기록 화면을 내 문장·내 표현 노트 중심으로 정리.

## 사용자 요청과 구현 판단

- 단순히 A4를 채우는 것보다 영어 학습 효율과 글쓰기에 집중하는 화면을 원한다. 화면은 나란한 읽기·쓰기와 본문 접기, A4는 인쇄에 유지한다.
- 흥미 있는 다양한 기사를 스스로 선택할 수 있어야 한다. 취향을 저장하고 추천 근거를 표시한다.
- 군더더기 안내와 반복적인 주제 변경 알림을 표시하지 않는다.
- 원문·수정본·힌트 사용을 구분하고 AI 점수를 공식 능력 평가로 표현하지 않는다.
- 공통 키 재사용은 이미 승인되어 있다. 서버 환경에서만 로드한다.

## 현재 경계

로컬 모드를 유지하며 초대 계정용 온라인 구성을 준비했다. 실제 운영 배포는 계정 연결 후 확인해야 한다. 공개 가입, 비밀번호 재설정 UI, 자동 백업, 서버가 꺼져 있는 동안의 RSS 예약 수집, 고쳐 쓴 문장의 자동 재평가, 검증된 영어 능력 측정은 구현하지 않았다. 글 생성과 코치 평가에는 API 비용이 발생한다.
20. 구현·로컬 검증(2026-12-10): 읽을거리에 `연예·방송` 분야와 매체 11개(미국·영국 연예 8, 한국 Soompi, BBC Culture, Mental Floss)를 더했다. 피드와 본문 추출을 실제로 확인했고 수집 결과는 635편이다. Reddit·National Geographic·Reader's Digest는 차단돼 제외했다. 단위 검사 32개와 화면 검사 네 묶음 통과. 배포 안 함.
21. 구현·로컬 검증(2026-12-10): 사용자가 시안 2(그림)·3(노트)을 고르고 "바로 쓰는 게 먼저, 그림은 두 번째 영역"으로 정했다. 새 날은 빈 장으로 열고 아래에 그림 네 장을 둔다. 넓은 화면에서 상단 바를 왼쪽 노트 칸(최근 7일, 쓴 글 목록)으로 바꿨고 읽기 글은 오른쪽으로 옮겼다. 모드 전환 버튼 제거. 화면 검사 네 묶음 통과, 실제 화면에서 그림 선택→학습 글 준비 1회 확인. 시안의 한 화면 피드백(틀린 곳 표시·내 표현 담기)과 지난번 표현 다시 쓰기 표시는 아직 안 넣었다.
22. 구현·로컬 검증(2026-12-10): 카드에 분야 색 띠(분야·출처)와 한국어 한 줄 소개를 넣었다. 실제 화면에서 추천 3편과 그림 줄 4편의 소개 생성을 확인했다. 단위 검사 35개, 화면 검사 네 묶음 통과. 온라인 모드에는 `hook_ko` 열과 사용량 종류가 없어 꺼져 있다.

23. Implemented locally (2026-12-10): Pinterest reading refinement. Added three bundled story-specific generated covers and embedded prompt provenance; varied future thumbnail art direction by category; kept existing cache and API limits. Expanded recommendations to at most 12 while retaining the first three picks, exclusions and disliked-story filtering. Replaced columns with measured masonry, simplified source/category metadata, and added compact missing-image cards. Existing writing-first notebook remains. Unit suite: all 36 tests passed in the isolated imagery branch. Core, learning, discovery, cloud and editorial browser suites passed with no paid API calls. Fresh visual review requested two writing-strip fixes (observatory focal crop and top alignment); both were resolved and received a bounded ship verdict. Concurrent feature edits are excluded from the imagery commit. No external deployment.
