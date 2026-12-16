# 앱별 구현 근거

2026년 12월 16일, [agent-builder](https://github.com/eongyeonglee95-hash/agent-builder)의 로컬 작업본과 원격 main을 대조했다. 운영판의 공개 버전과 로컬 앱의 구현 범위를 나눠 확인했다.

## 둘이서 은퇴

- [제품 의도](../../retire-together/docs/MASTER_CONTEXT.md) · [화면 변천](../../retire-together/docs/SCREEN_REFERENCE.md) · [미완료 작업](../../retire-together/docs/BACKLOG.md). 이 앱의 시작 문서는 전용 README 대신 위 문서들과 [CLAUDE.md](../../retire-together/CLAUDE.md)다.
- [계좌 등록](../../retire-together/backend/registration.py)의 capture, match_account, commit에서 캡처 분류, 확인, 저장을 구분한다. 모든 연금의 자동 연동이나 주문 체결로 설명하지 않는다.
- [주문표 계산](../../retire-together/tools/rebalance.py), [조정안](../../retire-together/backend/plan.py), [연금 화면](../../retire-together/web/src/retirement/), [이사 자금](../../retire-together/web/src/property-move/PropertyMove.tsx), [후보 비교](../../retire-together/web/src/property-move/Discovery.tsx)와 [PIR](../../retire-together/web/src/property-move/Pir.tsx)을 확인했다. 금융사나 법적 요건에 관한 일반론은 싣지 않았다.
- 최초 기획은 [concept.jpg](../../retire-together/docs/assets/concept.jpg)의 예시 숫자다. 홈·연금·이사 자금은 [가상 서버](../../retire-together/backend/presentation_app.py)를 통해 별도 8811에서 실제 웹 화면을 캡처했다. 부동산 시안은 [독립 데모](../../retire-together/web/public/previews/property-observatory/index.html)다.
- 표지는 [기존 로그인 이미지](../../retire-together/docs/assets/login-hero-generation.md)를 사용했다. 가족 실사진이 아니다.

| 비교표 항목 | 확인한 범위와 시연 예시 |
|---|---|
| 부부 자산·계좌 등록 | [홈](../../retire-together/web/src/home/ClassicHome.tsx)에서 노후 2억 2,000만 원과 현금·주식 1억 8,000만 원을 분리했다. 계좌 등록은 코드로 확인했다. 가상 서버는 실제 계좌 등록을 제공하지 않는다. |
| 노후 생활비·연금 재배분 | [연금 예시](../site/assets/pension.png)에서 350만 원과 146.1만 원의 차이는 월 203.9만 원이다. [주문표 화면 코드](../../retire-together/web/src/workbook/RebalancePlan.tsx)의 전송은 계획 공유다. 매매 실행은 직접 한다. |
| 이사 자금·관심 단지 | [세전 자금](../site/assets/property.png) 11억 5,000만 원과 [가상 단지](../site/assets/watch.png) 15억 원은 3억 5,000만 원 차이다. [단지 표](../../retire-together/web/src/property-move/ResearchBoard.tsx)는 소득 대비 비율과 차액을 따로 보여 준다. [시황](../../retire-together/web/src/property-move/MarketResearch.tsx)은 최근 두 3개월 구간을 비교하고 기록한 호가와 실거래가의 차이를 표시한다. 급매 판정은 직접 한다. |

## 오늘 한끼

- [README](../../cooking/README.md) · [초기 기획](../../cooking/PLAN.md) · [현재 제품 원칙](../../cooking/PRODUCT.md) · [조리 흐름](../../cooking/docs/meal-book.md). 초기 일정형 구상과 지금의 가족용 앱을 구별했다.
- [기록·메뉴·조리 화면](../../cooking/mobile/app.js)의 commit, feedback, render, [가족 설정](../../cooking/mobile/family.js), [추천 규칙](../../cooking/mobile/recommendations.js)의 rank, [지난번 메모](../../cooking/mobile/meal-book.js)의 suggestion, [장보기](../../cooking/mobile/shopping.js)를 확인했다. 메모를 자유롭게 해석해 모든 레시피를 자동 변경하지 않는다.
- [RAG 시험지](../../cooking/docs/rag-questions.md)와 [고도화 계획](../../cooking/SERVICE_GUIDE.md)은 향후 검증용이다. 기록 저장이나 추천 점수를 RAG로 부르지 않는다.
- [가족용 배포 기록](../../cooking/DEPLOY.md)과 [공개 버전](https://our-table.fly.dev/hankki-release.txt)의 v43 원본은 77b7d6f다. [실제 개발 화면](../../cooking/reviews/B-48.json)은 3b6fd67의 재료·양념 구분을 반영했다. [4197 예시 데모](../../cooking/prototypes/hankki/preview.mjs)의 가상 식사 기록을 사용했다. 운영에서는 예시 사진을 기본 제공하지 않는다.
- 대표 사진은 [기존 AI 생성 예시](../../cooking/mobile/assets/home/prompts-v1.json)의 soy-chicken.jpg다. [사진 규약](../../cooking/PHOTO_GUIDE.md)에 따라 조리 화면에는 해당 데모의 사진만 남겼다.

비교표는 개발판 ca681dc의 mobile 폴더가 3b6fd67과 같을 때 확인한 내용이다. 화면을 캡처할 당시 운영판은 77b7d6f였다. 발표 자료를 커밋하기 전에 공개 버전을 다시 확인했을 때는 2fd5311이었다. 이 페이지의 사진은 개발판 기준이다. [캡처 코드](../scripts/capture.cjs)는 예시 가족을 새 브라우저에서 열고 공유 설정을 끈다. 외부 요청과 운영 저장을 차단한다.

| 비교표 항목 | 확인한 범위와 시연 예시 |
|---|---|
| 메뉴 추천·장보기 | 등록된 레시피를 가족의 제외 재료, 보유량, 기한, 이전 평가로 정렬한다. 간장 닭다리구이에서 부족한 양파 한 개를 담고 다시 열어 [장보기 목록](../site/assets/shopping.png)에 남은 요리 이름을 확인했다. |
| 조리 순서·식사 기록·메모 반영 | [식사 기록](../site/assets/record.png)에서 가족의 반응과 다음 메모를 구분한다. [지난번 메모](../site/assets/memory.png)를 직접 켜고 [두 번째 조리 단계](../site/assets/cook.png)에서 대파 두 배 문장과 4인분 2대를 확인했다. |
| 기록 검색 | [A-5와 D-3](../../cooking/TASKS.md)에서 앱 연결 전임을 확인했다. 질문 30개 중 26개는 근거가 있고 4개는 해당 기록이 없다. 펼쳐 보기의 예시는 시험지 01번과 M02에 근거한다. 실제로 받은 AI 답변은 없다. |
