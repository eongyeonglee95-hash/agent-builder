# 우리집 한끼 할 일

공통 진행 규칙: [CLAUDE.md](CLAUDE.md). 맡은 카드의 단계가 끝나면 다음 실행 가능한 단계로 이어간다.

Claude와 Codex(GPT)가 같이 보는 목록이다. 일을 시작할 때 "담당"에 이름을 적고, 끝나면 "완료"로 옮긴다. 진행 중인 일은 "상태"(기획 · 만드는 중 · 테스트 · 확인해 주세요)와 "단계"를 적는다. 단계는 →로 나누고 끝난 단계 앞에 ✓를 붙인다. "확인해 주세요"는 사람이 휴대폰으로 보고 완료로 옮긴다.
둘이 같은 파일을 한꺼번에 고치지 않게, 시작 전에 메모 칸의 파일을 확인해요. 남이 맡은 파일은 고치지 말고 여기에 메모만 남겨요.

## 진행 중

| # | 할 일 | 담당 | 상태 | 건드리는 파일 | 단계 |
|---|---|---|---|---|---|
| B-44 | Stitch · 오늘 한끼 첫 화면 세 가지 방향 | Codex | 확인해 주세요 | docs/stitch/DESIGN.md · docs/stitch/additional-instructions.txt · docs/stitch/references.md | ✓ 사진·한국 공예·가족 기록을 중심으로 세 가지 구성 작성 → ✓ [Stitch](https://stitch.google.com/)의 두 입력칸에 초안 대조 → ✓ 앱 2장과 브랜드 5장 첨부 및 파일명 7개 확인 → Continue 누르기 전 · 시안 생성 대기 |
| B-40 | 집밥 만들기 캘린더에 연속 기록 보여 주기 | Codex | 확인해 주세요 | mobile/{app.js,meal-book.js,identity.css,sw.js} 식사 기록 · prototypes/hankki/preview.mjs · verify-meal-streak.cjs · docs/{meal-book,team-guide}.md · reviews/B-40* | ✓ Day One에서 착안한 [집밥 달력](docs/meal-book.md#집밥-만들기-캘린더)을 B-28에 연결 → ✓ [가상 가족 예시](http://127.0.0.1:4195/#notes?example=streak)에서 직접 기록·조리 후 저장·중복·수정·삭제·월말·연말 확인 → ✓ Chromium·WebKit [검수 6장](reviews/B-40.json) → 실제 휴대폰 확인. 운영·Sites 미배포 |
| B-38 | 오늘 한끼 · 냉장고 2끼와 제철 2끼 | Codex | 확인해 주세요 | v42 mobile/app.js · recommendations.js · identity.css · sw.js · verify-seasonal-home.cjs · verify-recommendations.cjs | ✓ 사진 복원과 제철 장보기 통합 · B-36, B-37 → ✓ 추천과 취향 저장, 상세 복귀 검수 · d16c14a → [네 장 넘겨 보기](http://127.0.0.1:4189/?view=four#home) · 휴대폰 확인 전, 미배포 |
| B-4 | 예시 레시피 세 개를 계속 보여 줄지 결정 | Codex | 확인해 주세요 | mobile/data.js · mobile/app.js · verify-mobile.cjs · soy-light, soy-glossy, soy-garlic | ✓ 신규 가족의 예시 정보는 기본으로 만들지 않음 → ✓ 간장닭조림 세 버전의 검색·비교·조리 단계 확인 → 지난 기록은 유지하고 목록에서 숨길지, 예시 표시와 함께 둘지 선택 |
| B-28 | 4185 비교안 · 레시피북과 식사 기록, 가족 메모 연결 | Codex | 확인해 주세요 | mobile/{app.js,index.html,meal-book.js,recommendations.js,identity.css,sw.js,assets/}, verify-{meal-book,recommendations}.cjs, docs/{meal-book,hankki-design}.md, reviews/B-28* | ✓ [달항아리 v1](https://hankki-dalhangari.eongyeonglee95.chatgpt.site) 및 12종 비교 자료와 B-26·B-27 비교 → ✓ [앱 미리보기](http://127.0.0.1:4185/#home)에 추천 넘기기, 레시피북 네 탭, 달력에서 기록·수정과 [솥밥 조리법 선택](docs/meal-book.md) 연결 → ✓ 두 브라우저에서 저장과 기록 구분, 메모 변경·삭제, 조리와 다시 하기, 320~1440px 확인 · [검수 13장](reviews/B-28.json) → 휴대폰 사용감 확인. B-28 운영 배포와 Sites 변경은 하지 않음 |
| B-27 | 운영 v42 · 조리 시간과 추천 이유, 재료 기한 확인 | Codex | 확인해 주세요 | mobile/{app.js,recommendations.js,identity.css,sw.js}의 홈 추천, verify-home-reasons.cjs, verify-recommendations.cjs의 해당 라벨 검사, docs/home-reasons.md, reviews/B-27* | ✓ [끼니·아이콘 라벨](docs/home-reasons.md) → ✓ [운영 v42](https://our-table.fly.dev/#home)에 기한·장보기·추천 이유와 상세 연결 → ✓ 두 브라우저에서 21시 전환과 장보기 [운영 검수 6장](reviews/B-27.json) → 실제 휴대폰에서 가독성·기한 의미 확인 |
| B-26 | 운영 v42 · 오늘 저녁 고르기와 최근 메뉴 다시 하기 | Codex | 확인해 주세요 | mobile/{app.js,recommendations.js,food-photos.js,identity.css,sw.js}, prototypes/hankki/preview.mjs, verify-{recommendations,home-photo,brand,mobile,usability}.cjs, docs/{brand,hankki-design}.md, reviews/B-26* | ✓ [홈 개편](https://github.com/eongyeonglee95-hash/agent-builder/commit/daecafce791dcfb863dfe2ab368ebc5cef1c6d26) → ✓ [운영 v42](https://our-table.fly.dev/#home)에 대표 추천·대안·기한·최근 식탁 반영 → ✓ 두 브라우저의 [운영 검수 5장](reviews/B-26.json) → 실제 기기에서 메뉴 선택과 다시 하기 확인 |
| B-25 | 빈 양념 찬장에도 기본 양념을 진열하고 바로 담기 | Codex | 확인해 주세요 | mobile/moon-spice.*, mobile/app.js, mobile/sw.js, verify-{spice,cabinet,pantry-mobile,sync}.cjs, docs/moon-spice.md, DEPLOY.md, reviews/B-25* | ✓ 기본 양념 6개와 안쪽 3개, 개별·일괄 담기, 되돌리기와 가족 공유 검증 → ✓ [GitHub 반영](https://github.com/eongyeonglee95-hash/agent-builder/commit/403ff87a8bdadcdc20779cf35051e393a11c8ac0) → ✓ [Fly v41](https://our-table.fly.dev/#spice)에서 두 브라우저로 빈 찬장과 40개까지의 재고, 장보기 확인 · [운영 화면 12장](reviews/B-25.json) → 실제 휴대폰에서 보유·추가 표시와 터치 확인 |
| B-24 | 우리집 한끼 상단 로고와 홈 한 줄 | Codex | 확인해 주세요 | mobile/index.html, mobile/app.js, mobile/identity.css, mobile/moon-spice.*, mobile/sync.js, mobile/sw.js, mobile/assets/webfonts/BlackHanSans*, verify-brand.cjs, verify-{recommendations,cabinet}.cjs, docs/{brand,hankki-design}.md, DEPLOY.md, reviews/B-24* | ✓ [공통 로고](reviews/B-24/2026-12-14-fly-v41/headers.png)와 홈 한 줄 구현 → ✓ [GitHub 반영](https://github.com/eongyeonglee95-hash/agent-builder/commit/403ff87a8bdadcdc20779cf35051e393a11c8ac0) → ✓ [Fly v41](https://our-table.fly.dev/#home)에서 두 브라우저로 상단 바 일치, 접근성 이름, 시간대와 기한 변경 확인 · [운영 화면 12장](reviews/B-24.json) → 실제 아이폰 가독성과 VoiceOver 확인 |
| B-23 | 식재료를 자개 찬장 안에서 한 번에 보고 고치기 | Codex | 확인해 주세요 | mobile/, prototypes/hankki/preview.mjs, verify-*.cjs, docs/hankki-design.md, DEPLOY.md, reviews/B-23* | ✓ [미리보기](http://127.0.0.1:4185/#cabinet)에 선반·기한·편집 연결 → ✓ [GitHub 반영](https://github.com/eongyeonglee95-hash/agent-builder/commit/60e5ef41b0dffb77772623399fa915be80ed6ed2) → ✓ [Fly v40](https://our-table.fly.dev/#cabinet) 배포 및 [운영 화면 검수](reviews/B-23.json) → 실제 아이폰에서 문 열림과 진열 확인 |
| B-22 | 달항아리 양념 찬장을 개발기와 운영 앱에 연결 | Codex | 확인해 주세요 | mobile/, prototypes/hankki/preview.mjs, verify-*.cjs, docs/moon-spice.md, docs/hankki-design.md, docs/moon-pantry-site.md, DEPLOY.md, reviews/B-22* | ✓ [시안](https://hankki-moon-pantry.eongyeonglee95.chatgpt.site/#spice)에서 [개발기](http://127.0.0.1:4185/#spice)로 자개문과 먹글씨 항아리 이식 → ✓ 재고·진열 순서·장보기·요리 찾기와 로컬 가족 공유 확인 → ✓ [운영 v39](https://our-table.fly.dev/#spice) 배포 및 Chromium·WebKit 320~1440px [검수](reviews/B-22.json) → 실제 휴대폰에서 글씨와 조작감 확인 |
| A-12 | 컬리·SSG 연결 지갑. 각 쇼핑몰에 한 번 로그인하면 다음에 주문을 볼 때 그 연결을 다시 써요. | Codex | 테스트 | ios/ShoppingWallet, docs/shopping-wallet.md, docs/wallet-research.md, TASKS.md | ✓ 지갑에 보관할 내용 확인 → ✓ [개인 지갑 보안 설계안](docs/shopping-wallet.md) 작성 → ✓ 쇼핑몰별 아이폰 키체인 저장·읽기·삭제 코드 작성 → ✓ 모의 키체인 검증 3개 통과. 아이폰 실기기는 미검증 → ✓ 12/11 지갑 사례 조사. [피클](https://www.pickle.com/how-your-pickle-protects-your-privacy)은 지갑 사용 기한이 끝나도 브라우저 로그인이 남을 수 있어요. [1Password](https://developer.1password.com/docs/ssh/agent/security/)는 어떤 프로그램이 키를 쓰는지 보여주고 승인을 받아요. [Stripe](https://stripe.com/blog/introducing-our-agentic-commerce-solutions)는 가맹점·금액·사용 기한을 제한해요. [Apple](https://developer.apple.com/documentation/localauthentication/accessing-keychain-items-with-face-id-or-touch-id)은 본인 인증 뒤에만 키체인 항목을 읽게 해요. → ✓ 이 맥에 매일 오전 9시 조사 예약. 첫 자동 조사와 카드 갱신 확인 → 컬리·SSG 각각 개인 주문 조회 권한과 철회 방법 확인 → 쇼핑몰별 연결·만료·해제 검증 → 휴대폰 확인. 현재 웹앱에서 두 쇼핑몰의 개인 주문을 읽을 권한을 받는 방법은 아직 확인하지 못했어요. 컬리 주문 읽기는 A-6에서 이어가요. [피클의 로그인 보관 방식](https://www.pickle.com/help/connect/save-login) · [SSG 판매자 API 안내](https://eapi.ssgadm.com/info/notice/noticeInfo.ssg?postngId=1128750463) → ✓ 최근 보안 조사 · 2026-12-11 · 피클 공식 도움말에 따르면 사용자가 사이트 연결을 직접 해제하면 Vault에 저장된 로그인 정보가 삭제되고 피클 브라우저도 해당 사이트에서 로그아웃된다. 오늘 컬리 판매자 매뉴얼·SSG 판매자 API·양사 구매자 주문 안내를 재확인했으나 구매자가 조회만 허용하고 직접 철회하는 공식 연동은 미확인 상태이므로, 우리집 한끼에서는 연결 해제 후 브라우저 세션으로 주문을 다시 조회할 수 있는지 확인한다. [피클](https://www.pickle.com/help/connect/disconnect) |
| B-1 | 휴대폰으로 재료 입력부터 요리 기록까지 확인 | Codex | 확인해 주세요 | mobile/pantry.js, mobile/app.js, mobile/market.css, mobile/VERIFICATION.md | ✓ 모바일 화면 3종에서 장 본 재료로 된장국을 골라 요리 기록까지 저장 → ✓ 평가만 남겨도 재료가 사라짐(A-7), 냉털에서 뒤로 가면 홈이 열림, 작은 화면에서 다음 단계가 안 보임 기록 → ✓ 재료 사진 위에 남은 기한 표시·같은 종류끼리 정렬 → ✓ 운영 주소에서 320·390·430px로 날짜 고치기·칸 옮기기·다음 날 표시 확인 → 실제 폰에서 빈 냉장고 안내·한 번에 여러 재료 입력·기한 글씨 크기·재료 순서·사진 찍기·수량 고치기·조리 단계 넘기기 확인 |
| A-3 | 냉털 결과를 "지금 바로 돼요 / 이것만 사면 돼요"로 나누기 | Codex | 확인해 주세요 | mobile/pantry.js(sortOut), mobile/app.js(냉털 결과 화면), mobile/styles.css, verify-split.cjs, verify-use-up.cjs | ✓ 나누는 기준: 없는 재료 0개=지금 바로, 1~2개=이것만 사면, 소금·간장 같은 기본 양념은 "양념 확인"으로 따로 → ✓ 기준 코드와 테스트 → ✓ 냉털 결과 화면을 세 묶음으로, 묶음마다 5개씩·더 보기, 나머지는 접기 → ✓ 테스트하고 올리기 (v24) → 휴대폰으로 냉장고 → "이 재료로 뭐 해 먹지" 눌러 보고 괜찮으면 완료로 옮기기 |
| A-11 | 유효기간 체크 (남편 요청): 식품안전나라 공공 API로 제품별 소비기한 찾아 보기 | Codex | 기획 | lib/foodsafety.mjs, server.mjs, mobile/pantry.js | 공공 API에서 제품 소비기한 정보가 나오는지 확인 → 화면 초안 → 만들기 → 테스트 → 올리기 → 휴대폰 확인 |
| A-7 | 요리하고 나면 쓴 재료를 냉장고에서 빼기 (B-1에서 찾은 뒤로 가기·작은 화면 다음 단계도 같이) | Codex | 확인해 주세요 | mobile/app.js(요리 끝 화면·뒤로 가기), mobile/styles.css(조리 단계 버튼), verify-use-up.cjs | ✓ 처음엔 아무것도 안 골라 둔 채로 시작 → ✓ "다 썼어요" 누른 재료만 빼고 나머지는 양까지 그대로 → ✓ 냉장고에서 "뭐 해 먹지"로 갔다가 뒤로 가면 냉장고로 → ✓ 작은 폰에서도 다음 단계 버튼이 화면 아래에 붙어 보이게 → ✓ 테스트하고 올리기 (v22) → 휴대폰으로 요리 하나 끝내 보고 괜찮으면 완료로 옮기기 |
| A-2 | 기한 다가온 재료를 첫 화면 추천에 먼저 올리기 + 냉장고를 넣어 둔 곳으로 | Codex | 확인해 주세요 | mobile/app.js(냉장고 pantryLists·첫 화면 menuCard), mobile/identity.css, mobile/market.css, mobile/sw.js, verify-shelf-dates.cjs 외 테스트 4개 | ✓ 기한 하루 이틀 남은 재료 고르기 → ✓ 그 재료가 들어간 요리를 첫 화면 위로 → ✓ 테스트하고 올리기 (v21) → ✓ 휴대폰 확인 (12/11): "추천이 떠도 티가 안 난다" → ✓ [시안](prototypes/fridge-shelves/index.html) A(넣어 둔 곳)·B(남은 날짜) 중 사용자가 A 고름 (12/11) → ✓ 냉장고: 냉동실·냉장실 한 몸통, 실온은 아래 찬장 선반, 기한 가까운 재료는 자기 칸 맨 앞·토마토색 날짜. B-10의 D-3·D-7 띠는 사용자 결정으로 뺌 → ✓ 첫 화면: 기한 재료 쓰는 카드마다 요리 이름 위 "냉장실 두부, 내일까지" 토마토색 → ✓ 테스트: shelf-dates·pantry-mobile·use-up·usability·sync·multi-photo·mobile·split 통과, 커밋 d48e1ae (sw table-identity-v2). verify-recommendations "Same square crop for every vessel"은 그릇 사진(B-7) 쪽이라 이번 변경과 무관 → ✓ 올리기 (12/11, table-identity-v2 확인) → 휴대폰 확인 |
| A-6 | 우리 사이트에서 컬리 연결하기. 로그인은 직접 하고, 주문은 하루 한 번이나 누를 때 가져와요. 비밀번호는 저장하지 않아요. 컬리에서는 읽기만 하고 주문·취소·설정은 안 건드려요. | Codex | 기획 | lib/kurly.mjs(새 파일), server.mjs, mobile/app.js(냉장고) | ✓ 컬리 로그인 화면 살펴보기 (로봇 확인이 있어서 대신 로그인은 안 됨) → ✓ 사용자 요청으로 Codex 인계 (12/11, 로그인 완료 알림) → ✓ 맥 Chrome 로그인·주문 목록·상세의 상품명/수량 읽기 확인 (12/11) → ✓ 12/14 B-18 로컬 HTML에서 연동 버튼·예시 주문 선택·수량 수정·추가만 검수 → 실제 계정 연결 만들기 → 하루 한 번·누를 때 주문 가져오기 → 냉장고에 넣기 전에 확인 화면 → 로그인 만료 감지·재로그인 안내 검증 (유지 기간은 사용 중 관찰, 선행 대기 없음) |
| B-9 | 냉장고 분류 색과 레시피 재료 표시 확인 | Codex | 확인해 주세요 | mobile/identity.css(새 파일, market.css 뒤에 읽음), mobile/app.js(냉장고·첫 화면·레시피 마크업), mobile/index.html, mobile/sw.js | ✓ 시안 design/identity-draft.html 사용자 승인(12/11) → ✓ 공통: 따뜻한 흰 바탕·먹색 버튼·토마토는 요리 시작만·요리 이름 명조 (identity.css, 테스트 7개 통과) → ✓ 냉장고 종류별 색: 칸 제목 아래 종류 알약(채소 3 · 정육 2…)과 재료 칸을 종류 색으로, 기한 가까운 재료가 든 종류가 앞 (테스트 7개 통과, 커밋 e9774b0) → ✓ 레시피(Mela): 휴대폰에서 사진 꽉 차게, 명조 제목, 시간·인분 한 줄, 분량 토마토색, 재료마다 있어요(초록 체크)/없어요(점선)와 "8개 중 4개 있어요". 원문 링크 레시피는 비교 상자 그대로 (테스트 13개 통과, 커밋 79d8bf0) → ✓ 첫 화면 추천은 Codex TD-01(5b1aede)로 대신함 → ✓ 올리기 (Codex 배포 table-home-td01-v1에 같이 들어감, 실제 주소 identity.css에서 종류 색·재료 표시 확인 12/11) → 휴대폰에서 냉장고 종류별 색과 레시피 재료 표시 확인 |
| A-4 | 장보기 · 가족끼리 목록이 함께 바뀌는지 확인 | Codex | 테스트 | mobile/app.js, mobile/market.css, mobile/identity.css, mobile/shopping.js, mobile/sw.js, TASKS.md | ✓ 재고와 중복을 빼고 장보기 목록에 담기, 구매 후 냉장고로 옮기기 구현 · 84f1c9b → ✓ B-22 양념 찬장과 장보기 연결 · B-38 제철 재료 담기 검수 → 운영 버전에서 가족 간 목록 동기화 확인 → 두 휴대폰에서 구매한 재료가 냉장고에 보이는지 확인 |
| B-12 | 양념 보관 위치와 남은 양, 장보기 연결 | Codex | 만드는 중 | mobile/seasoning.js, mobile/pantry.js(staples), mobile/app.js(양념 화면·냉장고), mobile/shopping.js, mobile/identity.css | ✓ 사용자 요청(12/11): "우리 조미료도" → 다듬기(B) 고름, "실물 느낌 나는 병이 좋으려나" → [디자인 노트 챌린지](https://claude.ai/artifact/N8wh4xCk2ieYPr75XbWFso#challenges) c005에 과정별로 적음 → ✓ 12/12 C안 선택 · FR-05 도자기 양념 24종과 빈 화면 적용 · 320/390px 로컬 캡처(reviews/B-12.json) → ✓ 12/13 직접 넣은 양념 도자기 12종 추가 · 이름별 연결과 선반 개수 확인 → ✓ 12/13 B안에 A안 색연필 질감 반영 · 양념 36종과 냉장고 양념 버튼 교체 · 로컬 320/390px 검수(pencil-v1) → ✓ 손짓과 효과선 제거 · 윤곽과 색 대비 강화 · 320/390px 검수(clear-v1) → ✓ 밥알 한 톨을 붙인 도자기 양념 36종 · 로컬 320/390px 검수(rice-v1) → ✓ 올리브유 병 변경 · 운영 배포(48d9ffb, Fly v36) · 320/390px 검수(fly-rice-v2) → ✓ 12/14 [초기 도자기](reviews/B-12/ceramic-v1/shelf.png)·[직접 추가](reviews/B-12/ceramic-v2/custom390.png)·[색연필](reviews/B-12/pencil-v1/shelf.png)·[그래픽](reviews/B-12/clear-v1/shelf.png) 비교 기록과 설명서 원본 갱신 → 디자인 노트 올려 주세요 · 휴대폰 확인 → 둘 곳 나누기 → 남은 양 세 단계 → 다 쓰면 장볼 것에(A-4와 같이) → 추천에 "간장만 사면 돼요" → 테스트·올리기 → 휴대폰 확인 |
| D-5 | 사용설명서·개발 과정 PDF 계속 다듬기 (완료 처리 없음) | Codex | 계속 관리 | docs/team-guide.md(원본), docs/team-guide/(캡처), scripts/build-team-guide.py → docs/team-guide.html, docs/team-guide-날짜.pdf | ✓ 초판(12/11): 두부 한 모 장면으로 냉장고 → 메뉴 → 장볼 목록(시안) → 먹고 난 반응 → 다음 추천, 배포 앱 캡처, 단계마다 지금 사용 가능/시안/예정, 기획 고민 2개 → ✓ [HTML 아티팩트](https://claude.ai/artifact/SUCkPzB4hvCASnPDeJ1wnq) · A4 PDF 7쪽(docs/team-guide-2026-12-11.pdf), 사진과 설명이 같은 쪽인지 확인 → ✓ 12/15 [설명서 원본](docs/team-guide.md)에 B-40 집밥 달력 예시와 캡처 링크 추가. PDF는 12/11판 유지 → 팀원 피드백 반영 → 기능이 바뀔 때 캡처·설명 갱신 → 기획·디자인 결정과 Claude·Codex 개발·검증 과정 기록 → DB·RAG를 실제 사례로 설명 |

> Claude 메모 (12/11): 사용자가 아이폰에서 A-10 확인함 — 사진 5장 중 5장 읽고 18개 넣기 성공(스크린샷). B-5로 냉장고 목록이 칩으로 바뀌어서 verify-multi-photo.cjs의 `.pantry-list li`는 `.fridge-chip`으로 바꿔야 해요. (갱신) Codex 커밋 01b78f8·배포로 B-5도 실제 주소에 올라갔어요. 고마워요.

> **기준 (12/11 확정): PRODUCT.md 맨 위 "사상"을 Claude·Codex 모두 따른다.** 한 줄: 가족이 같이 보는 냉장고에서 오늘 저녁을 정한다. 원칙: 냉장고에서 시작 · 왜 권하는지 한 줄 · 가족이 같이 · 팔지 않음 · 쌓일수록 우리 집 맛.

> Claude 메모 (12/11, Codex에게): 사용자가 정체성 시안(design/identity-draft.html, 디자인 노트 챌린지 "우리 사이트 정체성")을 승인했어요. 색·글꼴은 market.css를 고치지 않고 mobile/identity.css를 market.css 뒤에 읽어서 덮어요. 첫 화면(B-7) 손볼 때 바탕 #fbf8f3, 포인트 토마토 #d9573b 하나, 요리 이름만 명조(고운바탕)로 맞춰 주세요. 첫 화면 마크업은 B-7이 끝나면 제가 이어받을게요.

> Claude 메모 (12/11 14:50, Codex에게): 제 문구 수정 스크립트 실수로 mobile/app.js 작업본이 잠깐 비었어요. Codex 세션 기록(05:40Z exec)의 B-10 바꾸기 4개를 HEAD에 다시 적용해 그대로 되살렸어요(+6 −5, 전과 같음). 커밋하기 전에 B-10 부분이 의도대로인지 한 번 봐 주세요. 제 변경(7748a51)은 따로 커밋했어요. verify-shelf-dates.cjs는 B-10 때문에 실패해요(카드의 다음 단계).

> Claude 메모 (12/11, 사용자 요청 "야채/정육 재료별로 다른 색으로 정리해야 눈에 딱 들어온다"): 냉장고 칸 안을 종류별로 묶고 색을 달아요. 분류는 pantry.js FOOD_TYPES 순서 그대로. 색(글자/바탕): 채소 #5b8a4e/#eaf2e4 · 정육 #9c4a3c/#f6e4de · 수산 #3f7d86/#e3f0f1 · 달걀·유제품·두부 #a07c22/#f8f0d8 · 과일 #c9702f/#fbeadb · 쌀·면·빵 #8a7458/#f1ebe1 · 양념·소스 #6b4a3a/#efe5df · 그 밖 #7a7268/#f0ede8. 쓰는 곳: 묶음 작은 제목 + 재료 줄 왼쪽 얇은 띠만, 카드 전체를 칠하지 않음(사진·토마토 기한 표시 우선). Codex 냉장고 다시 짜기(냉동실·냉장실·실온) 커밋 뒤 Claude가 넣어요(B-9 냉장고 단계).

> Claude 메모 (12/11, Codex에게): 사용자가 냉장고를 "넣어 둔 곳으로"(A) 나누기로 골랐어요. B-10의 D-3·D-7 띠는 d48e1ae에서 뺐고, 기한 가까운 재료는 자기 칸 맨 앞에 토마토색 날짜로 보여요. 냉장고 감싸는 요소가 `.fridge`에서 `.fridge-unit`으로 바뀌었어요(실온 선반이 냉장고 몸통 밖이라서). B-10 카드는 정리 부탁해요.

## 할 일

### 레시피 조사와 외부 베타 준비

[조사 출처와 추천 시험 방법](docs/recipe-quality.md) · 기존 D-4는 아래에 함께 정리했다. 첫 두 카드의 수치는 B-38 미리보기 코드로 먼저 확인한 값이다.

| # | 할 일 | 담당 | 메모 | 건드리는 파일 | 단계 |
|---|---|---|---|---|---|
| A-13 | 기본 레시피 전수 대조와 빠진 집밥 찾기 | Codex 추천 | B-38에서 예시를 뺀 425건을 조사한다. 가족 개인 기록은 제외한다. | docs/recipe-quality.md · 조사 결과표 | ✓ 식약처 400건·외부 12건·자체 13건 구분 → [식품안전나라 원본](https://www.foodsafetykorea.go.kr/api/newDatasetDetail.do?svc_no=COOKRCP01)과 일련번호별 대조 → 외부 원문과 자체 레시피의 재료·분량·단계·중복 확인 → [다빈도 음식](https://www.khidi.or.kr/kps/dhraStat/result15?menuId=MENU01669)과 비교해 기본형·변형 구분 → 425건의 판정표와 보완 순위 작성 |
| A-14 | 냉장고·제철 추천 품질 자동 검증 | Codex 추천 | 냉장고 추천이 나온 비율과 실제로 더 살 재료가 없는 후보 비율을 분리한다. | docs/recipe-quality.md · 추천 검증 스크립트와 결과표 | ✓ B-38 재료 2개 330건·6개 924건 예비 실행 → 날짜·재고·기대 결과를 고정해 한 명령으로 재실행 → 중복·제외 재료·기한·장보기 표시 오류와 빈 추천 분리 → 변경 전후 비교표와 실패 입력 저장 |
| A-15 | 가상 10가구로 취향 반영과 기록 분리 확인 | Codex 추천 | 같은 냉장고에서 한 조건씩 바꾼다. D-3의 AI 답변 시험과 구분한다. | 가상 가족 자료 · 추천 검증 스크립트 | 5쌍의 입력과 기대 결과 작성 → 좋아요·패스·최근 식사·제외 재료·비공개 메모 차이 비교 → 10가구별 결과표 작성 → 계정 분리 구현 후 다른 집과 같은 집 비공개 기록 노출 0건 확인 |
| D-4 | 서버 DB 백업을 별도 테스트 환경에서 복원해 보기 | Codex 추천 | 기존 SQLite를 유지한다. 운영 데이터는 건드리지 않는다. 실제 휴대폰 확인은 C-2로 구분한다. | 임시 SQLite · 백업 복원 시험과 결과표 | 가상 냉장고·레시피·식사 기록 넣기 → 백업을 별도 폴더에 복원 → 재시작 후 일곱 저장 항목의 내용과 버전 대조 → 복구 시간과 불일치 기록 |
| D-7 | 가구 수별 AI 사용료와 월 운영비 추정 | Codex 추천 | 100·1,000·10,000 활성 가구를 비교한다. | 사용량 가정과 비용 계산표 | 사진 읽기·이미지 생성·향후 AI 검색을 구분 → 가구별 호출량과 재시도·캐시 가정 기록 → 단가 출처와 기준일을 붙여 서버·DB·저장비 포함 월 총액과 가구당 비용 산출 |
| D-8 | 20가구 4주 베타 설계와 재사용 측정 | Codex 추천 | B-2의 메뉴 선택 시간과 연결한다. 이 카드는 시험 준비까지이며 모집·초대는 별도다. | SERVICE_GUIDE.md · 베타 진행표와 집계표 | 상세 열기·메뉴 결정·실제 식사 분리 → 10초 안에 결정한 비율과 22~28일 중 이틀 이상 결정한 가구 수 정의 → 가상 자료로 같은 집 중복 집계 확인 → D-4 복원과 가구 분리 확인 항목을 포함한 진행표 작성 |

### A. 기능
| # | 할 일 | 담당 | 메모 |
|---|---|---|---|
| A-5 | "뭐 해 먹지?" 물으면 레시피·냉장고·지난 요리 기록에서 찾아 근거와 같이 답하기 (RAG) | Codex 추천 | B-38의 좋아요·패스는 이 브라우저 안에서만 추천에 반영한다. RAG는 아직 연결하지 않았다. 기존 SQLite로 시작하고 D-3의 시험 문제로 검증한다. 직접 쓴 기록·이용 가능한 레시피만 검색하고 출처·메모 날짜를 표시한다. 등록한 제외 재료는 규칙으로 먼저 거르고, 재료 정보가 부족하면 확인 필요로 남긴다. 근거가 없으면 추측하지 않는다. 수정·삭제한 기록은 검색에도 반영한다 |

### B. 디자인·사용성
| # | 할 일 | 담당 | 메모 |
|---|---|---|---|
| B-2 | 오늘 한끼에서 메뉴를 고르는 시간과 동선 확인 | | B-38 네 장에서 첫 메뉴와 제철 요리를 고를 때 걸린 시간, 넘긴 횟수, 상세에서 돌아오는 흐름을 확인한다. B-7의 디자인 노트에는 최종 선택한 화면을 반영한다. 앞선 조사와 원안은 design/visual-assets-plan.md에 있다. |
| B-3 | 사진 없는 레시피 카드 다듬기 (주말 레시피 13개) | | |
| B-11 | 무·양배추·버섯의 채소 분류와 배경색 통일 | | 사용자 요청(12/11). 세 재료를 앱의 채소 그룹으로 묶고 다른 채소와 같은 배경색으로 보이게 한다. 사진 자체 배경·카드 배경·분류 색 중 차이가 나는 원인 확인 → B-9 색상 규칙에 맞춰 수정 → 모바일 캡처 검수 → 카드 아래 검수 사항에 캡처·사용자 확인 체크 첨부. B-9의 분류 색과 대조한다. |

### C. 사람이 직접 할 일
| # | 할 일 |
|---|---|
| C-1 | 장 보고 컬리 주문 화면이나 이마트 영수증을 찍어서 넣어 보고 틀린 품목 알려 주기 |
| C-2 | 내 폰에서 저장·복원 확인, 남편 폰과 동기화 확인 |
| C-3 | 일주일 써 보고 남편 반응 듣기 |
| C-4 | 깃허브에 올리기 ("올려 줘"라고 하면 돼요) |

### D. 정리·나중에
| # | 할 일 | 메모 |
|---|---|---|
| D-6 | 컬리·SSG 주문 캡처와 이마트 영수증을 더 정확하게 읽기 (옛 A-9) | 12/11 사용자: 지금도 잘 읽어요(A-10 확인 때 사진 5장에서 18개). 나중에 검증할 때 C-1과 같이 틀린 품목을 모아 고쳐요. |
| D-2 | 앱스토어 앱을 만들면 비밀번호를 휴대폰에만 두는 컬리 연결 다시 보기 | 지금 웹 앱은 서버를 거쳐야 해서 미뤄 뒀어요. |
| D-3 | RAG가 지난 요리 기록을 제대로 반영하는지 비교하기 | Codex · ✓ [시험 문제 30개와 채점 방법](docs/rag-questions.md) 작성 → ✓ 가상 자료와 문항별 근거 대조(근거 있음 26개, 해당 기록 없음 4개) → A-5 구현 후 기존 DB와 RAG의 검색·답변 정확도, 응답 시간, 호출 비용 비교. 실제 성능은 아직 측정하지 않았다 |

## 순서
B-2 → A-13 → A-14 → A-15 → A-5 → B-3 → B-11 → D-6 → D-2 → D-3 → D-4 → D-7 → D-8

## 결정
- 2026-12-15 [현재 미리보기](http://127.0.0.1:4189/?view=four#home)는 B-38이다. 4185는 레시피북·식사 기록 비교안, Fly v42는 운영 화면이다. 이전 시안의 사진과 검수 기록은 프로젝트 보드에서 따로 열 수 있다.
- 2026-12-11 Codex 이어가기: A-10은 사용자 확인까지 완료. 다음은 A-6 컬리 연결. 로그인 유지 기간 때문에 기다리지 않는다. 맥 Chrome에서 주문 목록·상품명·수량 읽기는 확인했지만 서버의 자동 수집은 아직 미검증이다. B-6 사진 디자인·썸네일 작업이 app.js와 server.mjs를 수정 중이므로, 해당 작업과 겹치는 수정·일괄 커밋·배포 전에 최신 상태를 다시 확인한다.
- 2026-12-11 D-5는 완료로 옮기지 않는 계속 관리 항목이다. 기획자인 팀원들이 읽을 짧은 사용설명서와 개발 과정을 쌓는다. 실제 화면과 구체적인 사례를 쓰고 과장된 AI 문구는 뺀다. PDF 한 버전을 공유해도 작업은 유지한다. 자동 실행 예약은 없으며 관련 개발·문서 작업 때 함께 갱신한다.
- 2026-12-11 컬리는 우리 사이트에서 연결하고 하루 한 번이나 누를 때 주문을 가져와요. 컬리 로그인에 로봇 확인이 있어서 서버가 비밀번호로 대신 로그인하지는 않아요. 로그인은 직접 하고 로그인 상태만 넘겨받아요.
- 2026-12-11 AI는 GPT로 해요. 사진 읽기도 이미 GPT를 써요.

## 이전 시안

새 화면으로 바뀌거나 적용을 보류한 작업이다. 당시의 단계와 확인 기록을 보존하며 완료 건수에는 넣지 않는다.

| # | 할 일 | 담당 | 당시 상태 | 건드리는 파일 | 단계 | 메모 |
|---|---|---|---|---|---|---|
| B-37 | 냉장고 추천 두 가지와 이달의 제철 한끼 | Codex | 확인해 주세요 | v42 mobile/app.js · recommendations.js · family.js · identity.css · sw.js | ✓ [추천과 장보기](docs/seasonal-home.md) 연결 → ✓ [사진과 동작 검수](reviews/B-37.json) → [미리보기](http://127.0.0.1:4189/?view=season#home)에서 실제 휴대폰 확인 | 제철 요리와 장보기는 B-38의 세 번째와 네 번째 사진에 합쳤다. |
| B-36 | 오늘 한끼 사진과 수정 전 화면 복원 | Codex | 확인해 주세요 | mobile/ · docs/v42-kitchen.md | ✓ B-31~35 변경 보류 → ✓ [v42 사진 검수](reviews/B-36.json) → [미리보기](http://127.0.0.1:4189/#home) 확인 | 사진을 복구한 v42를 바탕으로 B-37, B-38을 만들었다. 현재 화면은 B-38에서 확인한다. |
| B-35 | 다섯 메뉴 이름과 누적 기한 통일 | Codex | 확인해 주세요 | v42 별도 브랜치 mobile/app.js · index.html · CSS | ✓ 메뉴 이름·경로와 누적 기한 통일 → ✓ [로컬 검수](reviews/B-35.json) → [미리보기](http://127.0.0.1:4189/#cabinet)에서 실제 기기 확인 후 [설명서](docs/v42-kitchen.md) 참고 | B-36에서 적용을 보류했다. 당시 코드와 검수 결과는 0df0f06에 남아 있다. |
| B-34 | 추천 사진과 자개 그림 표기 정리 | Codex | 확인해 주세요 | v42 별도 브랜치 mobile/cabinet-art.js · index.html · app.js · CSS · sw.js | ✓ 추천 썸네일의 배지와 자개 문 캡션을 숨기고 그림 경로를 한곳에 모았다. → ✓ [로컬 검수](reviews/B-34.json) → [미리보기](http://127.0.0.1:4189/#home)에서 실제 기기 확인 후 [설명서](docs/v42-kitchen.md) 참고 | B-36에서 적용을 보류했다. 당시 코드와 검수 결과는 0df0f06에 남아 있다. |
| B-33 | 냉장고 문 상태 기억과 기한 요약 | Codex | 확인해 주세요 | v42 별도 브랜치 mobile/app.js · identity.css | ✓ 냉장고는 처음에 열리고 사용자가 닫으면 선택을 기억한다. → ✓ [로컬 검수](reviews/B-33.json) → [미리보기](http://127.0.0.1:4189/#cabinet)에서 실제 기기 확인 후 [설명서](docs/v42-kitchen.md) 참고 | B-36에서 적용을 보류했다. 당시 코드와 검수 결과는 0df0f06에 남아 있다. |
| B-32 | 기한 지난 재료 정리와 수량 입력 | Codex | 확인해 주세요 | v42 별도 브랜치 mobile/pantry.js · app.js · identity.css | ✓ 기한 정리와 선택한 식사 기록 연결, 이름 경고, 남은 양 입력을 추가했다. → ✓ [로컬 검수](reviews/B-32.json) → [미리보기](http://127.0.0.1:4189/#cabinet)에서 실제 기기 확인 후 [설명서](docs/v42-kitchen.md) 참고 | B-36에서 적용을 보류했다. 당시 코드와 검수 결과는 0df0f06에 남아 있다. |
| B-31 | 오늘 한끼 추천과 장보기 분리 | Codex | 확인해 주세요 | v42 별도 브랜치 mobile/recommendations.js · app.js | ✓ 추천에서 주재료와 부족 개수를 확인하고 장보기 후보를 분리했다. → ✓ [로컬 검수](reviews/B-31.json) → [미리보기](http://127.0.0.1:4189/#home)에서 실제 기기 확인 후 [설명서](docs/v42-kitchen.md) 참고 | B-36에서 적용을 보류했다. 당시 코드와 검수 결과는 0df0f06에 남아 있다. |
| B-29 | 오늘 한끼 대표 사진 규약과 추천 네 장 | Codex | 확인해 주세요 | PHOTO_GUIDE.md, AGENTS.md, CLAUDE.md, DESIGN.md, README.md, package.json, scripts/home-photo.mjs, mobile/{food-photos.js,app.js,identity.css,sw.js,assets/}, verify-home-photo.cjs, reviews/B-29* | ✓ [기존 네 장 비교](mobile/assets/README.md#오늘-한끼-대표-사진-비교) → ✓ [Codex·Claude 공용 규약](PHOTO_GUIDE.md)에서 photo:home이 기준 사진과 문구를 읽도록 연결 → ✓ [미리보기](http://127.0.0.1:4185/#home)에 닭다리구이·배추 된장국·달걀볶음밥 적용, 두 브라우저 양방향 전환과 [검수 6장](reviews/B-29.json) → 휴대폰에서 색과 구도 확인. 운영 배포 없음 | 4185에서 비교한 네 장이다. 첫 화면의 사진과 순서는 4189의 B-38에서 확인한다. |
| B-21 | 간장 닭다리구이 메인 사진을 두 미리보기에서 8:5로 표시 | Codex | 확인해 주세요 | mobile/identity.css, sites/hankki-moon-pantry/dist/kitchen.css, verify-home-photo.cjs, docs/hankki-design.md, reviews/B-21* | ✓ [앱 미리보기](http://127.0.0.1:4185/#home)와 [비공개 시안](https://hankki-moon-pantry.eongyeonglee95.chatgpt.site/#home)에서 원본 비율 적용 → ✓ Sites bf99610 비공개 배포, 파일 48개 대조 → ✓ Chromium·WebKit 320~1440px, 추천 전환 확인 → ✓ 간장 닭다리구이 예시와 표시 규칙을 함께 넣어 Git에 기록할 파일만으로 재검사 → 실기기에서 사진 높이 확인 | 닭다리구이 사진을 비교한 시안이다. B-38에서 네 장 모두 같은 비율을 적용했다. |
| B-20 | 우리집 한끼 · 달항아리 양념 찬장 시안 | Codex | 확인해 주세요 | sites/hankki-moon-pantry/ (별도 Sites 저장소), verify-moon-pantry.cjs, docs/moon-pantry-site.md, reviews/B-20* | ✓ [비공개 시안](https://hankki-moon-pantry.eongyeonglee95.chatgpt.site)에 오늘 한끼·식재료·양념 연결 → ✓ 두 자개문과 소금·설탕 먹글씨, 양념 24개 담기, 장보기와 글씨 비교 → ✓ Chromium·WebKit 320~1440px, 배포 묶음 일치 확인 → ✓ [Sites 시안 3종 보관본](sites-source/README.md) 원본 파일 134개 대조 → [세 화면](docs/moon-pantry-site.md)과 실기기 글자 크기 사용자 확인. Fly에는 이 시안을 반영하지 않음 | 양념 찬장 시안은 B-22와 B-25에서 앱에 반영했다. |
| B-19 | 달항아리 네 시안과 D 자개 찬장 | Codex | 확인해 주세요 | prototypes/moon-table/, docs/moon-table.md, docs/hankki-design.md, DEPLOY.md, mobile/, server.mjs, verify-cabinet.cjs, verify-seasoning.cjs, verify-pantry-mobile.cjs, reviews/B-19* | ✓ [네 시안](docs/moon-table.md) 중 D 선택 → ✓ [달밤의 학](https://our-table.fly.dev/#cabinet)과 [모란](https://our-table.fly.dev/#cabinet?tab=spices) v37 배포 → ✓ 가까이 가면 저장한 재료·양념이 제자리에서 보이는 v38 배포 (caed2f8, main f861e5b) → ✓ 320·390·430px 첫 화면 닫힘, 쓸어 열기, 선반 넘기기, 재진입, 관리 화면 확인 → 휴대폰에서 문 열리는 시점과 내용물 확인. B-18 홈과 도자기 재료 담기는 별도 진행 | 네 시안 중 선택한 자개 찬장의 문과 선반은 B-23에서 확인한다. |
| B-18 | 달항아리 03번을 가족용 앱에 적용 | Codex | 확인해 주세요 | mobile/, server.mjs(글꼴 응답), prototypes/hankki/preview.mjs, verify-*.cjs, docs/hankki-design.md, reviews/B-18.json, reviews/B-18/ | ✓ 12/14 실제 앱 HTML에 동해독도·주아와 기한 필터 적용 → ✓ 320px 날짜 입력, 로컬 공유·오프라인 확인 → ✓ 첫 추천 3개·재료 한 줄씩 넘기기, 다섯 메뉴 로고 고정 → ✓ 냉장고 위 양념 찬장, 24개 담기·되돌리기, 마켓컬리·SSG 예시 주문 검수 → ✓ 4176 시안의 가로 사진 적용, 요리명 19~20px·중간 제목 17px, 30분 이내 목록과 저장 버튼 추가. Chromium·WebKit 검수, 로컬 검사 18개 통과 → [HTML 미리보기](http://127.0.0.1:4185/#home) 사용자 검토 중 · 실제 기기 미확인. 12/14 사용자 요청으로 Fly 배포 보류, 운영 v36 유지 | 초기 달항아리 앱 시안이다. 로고는 B-24, 자개 찬장은 B-23, 현재 추천은 B-38에서 확인한다. |
| B-17 | 우리집 한끼 디자인 시스템과 휴대폰 목업 | Codex | 확인해 주세요 | prototypes/hankki/, docs/hankki-design.md, reviews/B-17.json, reviews/B-17/ | ✓ [세 가지 조합](reviews/B-17/2026-12-13-moon/three.png) 비교 → ✓ 12/14 사용자 선택 [03 동해독도 · 주아](docs/hankki-design.md)를 다섯 메뉴와 기본 조합에 적용 → ✓ Chromium·WebKit에서 글꼴, 조합 복원, 기한 필터, HTML 파일 직접 열기 확인 → [휴대폰 시안](http://127.0.0.1:4176/prototypes/hankki/) 실제 기기 가독성 확인 | 세 가지 조합을 비교한 시안이다. 선택한 조합을 B-18에서 적용한 뒤 B-24에서 로고를 다듬었다. |
| B-16 | 오늘 한끼·냉장고 색상 비교 | Codex | 확인해 주세요 | prototypes/palette/, docs/color-guide.md, reviews/B-16.json, reviews/B-16/ | ✓ 기존 디자인 기록·해외 서비스 4곳과 현재 색상 확인 → ✓ [색상표와 명암비](docs/color-guide.md) 작성 → ✓ 같은 사진과 배치로 기존·청록·파랑·자주 비교 → ✓ Chromium 320·390·1260px 검수 → [로컬 목업](http://127.0.0.1:4176/prototypes/palette/?view=fridge&tone=teal)에서 배경과 강조색 선택 | 초기 색상 비교 시안이다. 이후 사용한 색과 글꼴은 B-17과 B-24에 남아 있다. |
| B-15 | FR-01 · 사진과 기한으로 보는 냉장고 | Codex | 확인해 주세요 | prototypes/fridge-directions.html, prototypes/fridge.css, prototypes/fridge.js, reviews/B-15.json, reviews/B-15/ | ✓ 네 가지 시안 중 1번 선택 → ✓ 선반과 3번 일괄 등록 연결(예시 재료·직접 입력) → ✓ 운영 화면과 비교 후 사진 축소·빨간 배지 제거·선반 아래 날짜 표시 → ✓ 빈자리에 재료 추가 연결 → ✓ Chromium 320·375·390·430px에서 예시 14개·21개 화면 검수 → [로컬 목업](http://127.0.0.1:4176/prototypes/fridge-directions.html#FR-01)에서 사진 크기와 기한 구분 확인 | B-19의 자개 찬장을 거쳐 B-23에서 재료 진열과 편집을 연결했다. |
| B-14 | 실사용 화면을 휴대폰형 HTML 목업으로 다듬고 최종 앱에 반영 | Codex | 확인해 주세요 | prototypes/our-table-polish.html → mobile/ 화면 파일(A-4·B-9 완료 후) | ✓ 기존 `prototype.html` 회사 제안용 백업 유지 → ✓ 오늘 한끼·냉장고·먹은 기록·우리집 손맛·우리 가족 목업 → ✓ 사용자 요청(12/12): Loop처럼 가족이 함께 먹은 날만 보이는 월간 식사 캘린더 추가, 날짜별 메뉴 확인·기록 흐름 목업 → 사용자가 화면 확인·수정 방향 반영 → A-4·B-9 파일 작업이 끝난 뒤 목업을 실제 앱에 옮기고 모바일 검토 | 다섯 탭과 식사 달력의 초기 목업이다. 레시피북과 식사 기록은 B-28에서 확인한다. |
| B-13 | 냉장고 외형 3안 비교 시안 (FR-01-A/B/C) | Codex | 비교안 | prototypes/fridge-designs-source/ | ✓ [Sites 비교 시안](https://hankki-fridge-designs.eongyeonglee95.chatgpt.site) 게시 · 크림 레트로/세이지 분리형/우드 팬트리. 닫힘·열림·예시 재료·선택 저장 구현. 로컬 320/390/430/1280px 테스트 및 별도 시각 검수 ship. 게시 상태 succeeded, 실제 아이폰 미확인. reviews/B-13.json → ✓ 사용자 선택: B 세이지 분리형 외관 + C 우드 내부 → 조합안 제작·실제 앱 적용은 후속. GitHub 소스 보관본 prototypes/fridge-designs-source/. | 세이지 외관과 나무 내부를 골랐던 비교안이다. 조합안 적용은 보류했고 이후 B-19에서 자개 찬장을 선택했다. |
| B-7 | 첫 화면을 사진 중심으로: 분류 제목 없이 썸네일 안에서 국·반찬·한끼 표시 | Codex | 확인해 주세요 | mobile/app.js(홈 추천), mobile/market.css, mobile/sw.js, mobile/assets/tableware, lib/thumbnails.mjs | ✓ 사진 목록·작은 분류 표시 → ✓ 보라색 강조 제거 → ✓ 모바일 검증·검토 ship → ✓ 커밋·푸시·배포 (5e87d91, 파일 일치·상태 확인) → ✓ [같은 그릇에 담은 메뉴 9종 비교](https://our-table.fly.dev/assets/tableware/collection.jpg)·냄비·찬기·밥공기 아이콘 → ✓ 두 열·사진 오류·오프라인 조회·운영 배포 확인 (b693a08) → ✓ 같은 그릇 아래에 살구·세이지·하늘색 바닥 적용 → ✓ 운영 320·390·430px, 메뉴 9종·사진 오류 시 빈 그릇 확인 (d1d0e35) → ✓ 원본 사진을 잘라 붙이던 처리 제거 → ✓ 표고버섯쇠고기찜·콩나물부추볶음 사진 교체, 운영 추천·검색과 오프라인 저장 확인 (a10a385) → ✓ 기준 사진을 쓰는 생성기·명령줄 배포 (14245f4) → ✓ 운영에서 소갈비찜 신규 생성·재요청 시 같은 사진 재사용 확인 → ✓ 첫 화면 320/390/430px·레시피 목록 캡처 4장 및 검수 첨부 (reviews/B-7.json) → ✓ 첫 화면 ‘추천 기준’·‘이용 안내’ 삭제 및 운영 320/390/430px 검수 (902d386) → ✓ 첫 추천을 정사각 사진 왼쪽·정보 오른쪽으로 변경, 아래 두 열 유지 (b18dc9a, 320/390/430px·긴 제목·클릭 검증) → ✓ 운영 배포·320/390/430px 캡처 검수 갱신 (reviews/B-7.json) → ✓ [TD-01 GPT Sites 시안](https://today-table-mobile-hw-1207.eongyeonglee95.chatgpt.site/#TD-01) v9 배포. 320·390·430px에서 첫 접시·두 열·마지막 단독 메뉴와 검색·레시피 이동 확인 → ✓ [TD-01 운영 메인](https://our-table.fly.dev/#TD-01) 적용 (5b1aede), 검색·기한·레시피 이동 및 320/390/430px 검수 → 디자인 노트 올려 주세요 (Claude, TD-01 운영 캡처) → 휴대폰에서 사진 크기·글 읽기 확인 | 두 열 사진 목록은 B-26에서 교체했다. 새 추천은 B-38, 디자인 노트 후속 작업은 B-2에 남겼다. |
| B-5 | 냉장고 화면을 진짜 냉장고처럼: 칸(선반)마다 재료가 여러 줄로 딱 보이게, 미니멀하게 | Codex | 확인해 주세요 | mobile/app.js(냉장고 목록), mobile/styles.css, mobile/pantry.js(보관 장소) | ✓ 화면 초안 (보관 장소로 나누기 골라 주심) → ✓ 만들기: 얼른 먹어요·냉장·냉동·실온 칸, 이름 칩, 누르면 양·날짜·칸 옮기기·다 썼어요 → ✓ 테스트 (커밋함) → ✓ 올리기 (Codex 배포 table-market-photos-v1에 같이 들어감, 12/11 확인) → 휴대폰 확인: 냉장고 탭에서 칸 나뉨·칩 누르기·다 썼어요 | 선반과 칩을 확인한 초기 냉장고다. 현재 진열과 편집은 B-23, 재료 소진은 A-7에서 확인한다. |
| B-0 | 냉장고 화면 다시 짜기 (빈 냉장고 안내, 찍기·적기 버튼, 쉼표로 여러 개 넣기, 양념은 링크로) | Codex | 확인해 주세요 | mobile/app.js, mobile/styles.css | ✓ 화면 초안 → ✓ 만들기 → ✓ 테스트 → ✓ 실제 주소에 올리기 (v20) → 휴대폰으로 냉장고 화면 열어 보고 괜찮으면 완료로 옮기기 | 초기 냉장고 화면이다. 입력과 수량 확인은 B-1, 자개 찬장 검수는 B-23에서 이어간다. |

## 완료
- D-1 냉장고·가족 화면 테스트 멈춤 해결 (Codex, 2026-12-11) — 당시 verify-pantry-mobile, verify-family, verify-mobile 재실행 통과 기록에 따라 정리했다.
- R-3 [우리집 한끼 서비스 고도화 가이드](SERVICE_GUIDE.md) (Codex, 2026-12-15) — 개인화와 선택 공유, 가구별 저장·이전 순서, 외부 베타 전 권한 시험과 복구 절차를 정리했다. README·가족용 배포 가이드·R-2에서 연결했다. 4177번이 사용 중이어서 임시 사본의 포트만 바꿔 기존 한 가족 동기화 검사 통과. 여러 가구 기능 구현·데이터 이전·배포·실기기 검증은 하지 않았다.
- R-2 [가구별 데이터와 개인 메모 분리 설계안](docs/household-access.md) (Codex, 2026-12-15) — 한 가족용 저장·동기화 구조를 확인하고 기본 레시피, 가족 공유, 개인 기록의 범위와 다가구 베타 전 확인 사항을 제안했다. 설계안만 작성했고 권한 변경·DB 이전·배포는 하지 않았다.
- R-1 국내외 유사 앱과 우리집 한끼의 출시 후 사용 전망 (Codex, 2026-12-15) — [조사 보고서](output/pdf/launch-demand.pdf) · [인쇄용 원본](docs/launch-demand.html). 기존 국내 12종 비교를 참고해 국내외 8종의 공개 지표와 호주 부모의 4주 사용 연구를 대조했다. 8cfba6f 기준 첫 추천 330건을 모의 시험했다. 4주 차 예상치는 가정이며 사용자 모집·실사용 측정·공개 배포는 하지 않았다.
- B-10 냉장고 재료를 D-3·D-7 띠 아래 모아 보기
- A-8 뜯은 날짜 적기 — 12/11 사용자 결정으로 안 하기로 함. 보관 장소는 B-5에서 끝남.
- B-8 양념 캐릭터 기본 양념 화면 (Codex 시안 → Claude 인계, 선반·한 번에 다 담기·되돌리기) — 사용자 휴대폰 확인 완료(2026-12-11)
- B-6 컬리 주문 목록처럼 사진으로 보는 우리집 한끼
- A-10 사진 넣기에서 여러 장 선택 — 사용자 아이폰 확인 완료(2026-12-11). 버튼은 “사진 넣기” 유지.
- C-5 맥 크롬에서 kurly.com에 로그인해 두기
- 할 일 보드: 모든 에이전트용으로 옮김 → `node tools/taskboard/server.mjs` (http://127.0.0.1:4176/)
- 조리시간 표시 (뚝딱 / 30분쯤 / 1시간 넘게), 평일엔 1시간 넘는 요리 빼기, 주말·공휴일엔 넣기
- 주말 레시피 13개 (mobile/weekend-recipes.js)
- 앱 문구 다듬기 ("우리 집 레시피", "양념은" 등)
- A-1 유통기한: 포장 날짜 입력, 보통 며칠로 "○월 ○일쯤까지", 피클·김치는 길게 (v19)
- 원래 있던 기능: 가족 암호로 들어가기, 두 휴대폰에서 같이 보기, 사진으로 재료 넣기
