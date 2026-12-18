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

## 우리집 한끼

- [README](../../cooking/README.md) · [초기 기획](../../cooking/PLAN.md) · [현재 제품 원칙](../../cooking/PRODUCT.md) · [조리 흐름](../../cooking/docs/meal-book.md). 초기 일정형 구상과 지금의 가족용 앱을 구별했다.
- [기록·메뉴·조리 화면](../../cooking/mobile/app.js)의 commit, feedback, render, [가족 설정](../../cooking/mobile/family.js), [추천 규칙](../../cooking/mobile/recommendations.js)의 rank, [지난번 메모](../../cooking/mobile/meal-book.js)의 suggestion, [장보기](../../cooking/mobile/shopping.js)를 확인했다. 메모를 자유롭게 해석해 모든 레시피를 자동 변경하지 않는다.
- [RAG 시험지](../../cooking/docs/rag-questions.md)와 [고도화 계획](../../cooking/SERVICE_GUIDE.md)은 향후 검증용이다. 기록 저장이나 추천 점수를 RAG로 부르지 않는다.
- 12월 18일 [운영 표시](https://our-table.fly.dev/hankki-release.txt)는 a1c5d1b로 [가족용 v46](../../cooking/reviews/D-19.json)과 일치했다. 캡처 당시 로컬 mobile 폴더와 해당 커밋 사이의 차이가 없었다. 앱 이름은 우리집 한끼이며 첫 메뉴는 오늘 한끼다.
- [예시 가족](../../cooking/prototypes/hankki/preview.mjs)에 시안의 [간장 닭다리구이 사진](../../cooking/prototypes/stitch-final/assets/chicken.jpg)이 들어간다. 12월 18일 17시 30분으로 시계를 고정하고 [캡처 코드](../scripts/capture.cjs)로 여섯 화면을 다시 확인했다. 로컬의 공유 설정은 꺼져 있고 외부 요청과 운영 저장은 차단했다. 실제 가족의 추천 메뉴나 기록으로 설명하지 않는다.
- 첫 탭, 발표, 링크 미리보기에는 같은 [앱 홈](../site/assets/meal.png)을 사용한다. 휴대폰 테두리는 표시할 때 붙인다. [실제 조리 코드](../../cooking/mobile/meal-book.js)에서 간장 닭다리구이의 닭다리살 600g과 대파 1대, 양파 1개를 확인했다.

| 비교표 항목 | 확인한 범위와 시연 예시 |
|---|---|
| 메뉴 추천·장보기 | 등록된 레시피를 가족의 제외 재료, 보유량, 기한, 이전 평가로 정렬한다. 간장 닭다리구이에서 부족한 양파 한 개를 담고 다시 열어 [장보기 목록](../site/assets/shopping.png)에 남은 요리 이름을 확인했다. |
| 조리 순서·식사 기록·메모 반영 | [식사 기록](../site/assets/record.png)에서 가족의 반응과 다음 메모를 구분한다. [지난번 메모](../site/assets/memory.png)를 직접 켜고 [두 번째 조리 단계](../site/assets/cook.png)에서 대파 두 배 문장과 4인분 2대를 확인했다. |
| 기록 검색 | [A-5와 D-3](../../cooking/TASKS.md)에서 앱 연결 전임을 확인했다. 질문 30개 중 26개는 근거가 있고 4개는 해당 기록이 없다. 펼쳐 보기의 예시는 시험지 01번과 M02에 근거한다. 실제로 받은 AI 답변은 없다. |

## 12월 17일 기준 기능 공정률

발표자가 설명할 수 있는 동작을 [둘이서 은퇴](../stories/retire.md)와 [우리집 한끼](../stories/meal.md)의 여섯 항목씩으로 나눴다. 확인한 동작 수를 전체로 나누고 소수점 첫째 자리에서 반올림한다. 앱별 수치는 행별 퍼센트의 평균이 아니다. 범위는 이 발표의 개인 기획으로 한정한다. 외부 베타, 사용자 만족도, 작업량과 출시 준비도는 포함하지 않는다.

| 구분 | 근거 |
|---|---|
| 둘이서 은퇴 11/15 | 부부 자산 2/2, 계좌 등록 1/2, 노후 생활비 2/2, 연금 재배분 1/3, 이사 자금 2/2, 관심 단지 3/4. [목표 시점 비교](../../retire-together/tools/property_move.py)의 월별 저축액과 미래 부족액 계산까지 포함했다. |
| 우리집 한끼 9/11 | 메뉴 추천 2/2, 장보기 2/2, 조리 순서 2/2, 식사 기록 2/2, 메모 반영 1/2, 기록 검색 0/1. 기본 6/6과 추가 기획 3/5를 구분했다. 시험지 작성은 앱 기능 수에 더하지 않았다. |

## 발표 자료의 범위

- 1장의 PLUS US 설명과 앱을 다시 열 동기는 개인의 해석이다. 표지는 [가상 자산 대시보드](../site/assets/home.png)와 [예시 가족의 간장 닭다리구이](../site/assets/meal.png)를 함께 보여 준다. 2장의 두 사례는 각각 별도로 만든 앱이다. 지속 사용은 앞으로 살펴볼 질문이다.
- 3장의 기한과 장보기, 4장의 ‘애들이 파부터 다 먹었다.’와 ‘대파 두 배로’는 예시 가족의 재료와 메모다. 기본 레시피와 적용 후의 두 화면을 같은 위치에서 비교한다.
- 5장은 원본 시안의 자동 입력과 가족 공유 부분을 보여 준다. 6장은 관심 단지의 실거래가에서 세전 이사 자금을 뺀 값만 강조하고 원본 표를 따로 연다.
- 7장은 지난 선택을 다시 쓸 때를 비교한다. 8장의 제안은 사용자가 직접 정한다. 9장은 재사용 계기를 묻는 토론이다.
- [부록](../presenter/talk-appendix.md)의 기획 요청은 [요리 기획](../../cooking/PLAN.md)과 [장보기 기준](../../cooking/docs/meal-book.md)에서 재구성한 예시다. 화면 복원은 [당시 비교](../../cooking/reviews/B-50.json), 작업 보드는 [우리집 한끼 필터](http://127.0.0.1:4176/#/board?project=cooking), 하네스는 [모의 실행](../../cooking/reviews/D-17.json), 선반과 로그인은 [가족용 v45 검수](../../cooking/reviews/D-15.json)에서 확인했다. 발표용 빌드에는 포함하지 않는다.
