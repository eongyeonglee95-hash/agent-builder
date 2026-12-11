# 장보기 지갑에 무엇을 맡길까

우리집 한끼에 필요한 건 최근 주문에서 상품명과 수량을 읽는 권한이다. 컬리와 SSG가 소비자 본인의 동의를 받아 이 권한만 발급하는지는 아직 확인하지 못했다. 아래는 아이폰에서 쓸 지갑의 설계안이다. [SSG가 공개한 판매자용 API 안내](https://eapi.ssgadm.com/info/notice/noticeInfo.ssg?postngId=1128750463)

## 한 번 연결하고 다시 쓰기

1. 사용자가 지갑에서 쇼핑몰을 고른다. 해당 쇼핑몰이 개인 주문 조회를 지원하면 아이폰의 시스템 인증 창에서 쇼핑몰에 로그인하고 허용할 항목을 확인한다. 쇼핑몰이 OAuth를 제공하는 경우 인증 코드와 PKCE를 쓰고, 응답을 보낸 쇼핑몰과 원래 요청이 일치하는지 확인한다. [네이티브 앱 인증 표준](https://www.rfc-editor.org/rfc/rfc8252) · [OAuth 보안 권고](https://www.rfc-editor.org/rfc/rfc9700)
2. 쇼핑몰이 발급한 조회 권한을 그 아이폰의 키체인에 보관한다. 본인이 인증한 뒤에만 꺼낼 수 있고 새 기기에 복원되지 않도록 설정한다. 키체인 접근 자체에 인증을 걸어야 한다. 휴대폰을 바꾸면 다시 연결한다. [Apple 키체인 접근 제어](https://developer.apple.com/documentation/localauthentication/accessing-keychain-items-with-face-id-or-touch-id) · [이 기기에만 보관하는 항목](https://developer.apple.com/documentation/security/ksecattraccessiblewhenpasscodesetthisdeviceonly)
3. 사용자가 ‘산 재료 가져오기’를 누르면 아이폰에서 주문을 읽는다. 고른 상품명과 수량만 가족 냉장고에 보낸다. 현재 가족 암호는 누가 들어왔는지 구분하지 못한다. 쇼핑몰 지갑은 가족 동기화와 백업 대상에서 제외한다. 비밀번호, 인증번호, 로그인 쿠키, 조회 토큰, 주문 원문도 AI 입력이나 오류 로그에 넣지 않는다. [가족 로그인 코드](../lib/gate.mjs) · [공유 저장 코드](../lib/store.mjs) · [OWASP 로그 지침](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html#data-to-exclude)
4. ‘연결 끊기’를 누르면 해당 쇼핑몰 조회를 즉시 중단하고 지갑에서 연결을 지운다. 쇼핑몰이 발급한 권한도 철회한다. 통신이 끊겨 철회를 확인하지 못했다면 화면에 그 사실과 쇼핑몰에서 직접 해제할 경로를 표시한다. 기기를 잃어버렸을 때도 쓸 수 있는 경로여야 한다. [토큰 철회 표준](https://www.rfc-editor.org/rfc/rfc7009)

## 실제 계정을 연결하기 전 확인할 일

키체인 코드는 [ShoppingWallet](../ios/ShoppingWallet/Sources/ShoppingWallet/ShoppingWallet.swift)에 있다. 컬리와 SSG는 서로 다른 항목을 쓴다. 기기 전용 키체인에 본인 인증 조건을 걸며, ‘본인 인증’에는 기기 암호도 포함된다. 다른 사람과 기기 암호를 공유하면 그 사람도 인증할 수 있다. iOS 앱에 붙일 때 Face ID 사용 목적을 앱 설정에 명시해야 한다. 키체인 코드에는 쇼핑몰 권한을 발급하거나 원격에서 철회하는 기능이 없다. [Apple 본인 인증 안내](https://developer.apple.com/documentation/localauthentication/accessing-keychain-items-with-face-id-or-touch-id)

2026-12-11 맥에서 모의 키체인으로 쇼핑몰별 저장·교체·삭제, 인증 취소와 잠금 오류 처리, 교체 실패 때 기존 값 보존을 검증했다. 실제 아이폰에서 Face ID를 거쳐 주문을 읽는 과정은 아직 검증 전이다.

- 컬리와 SSG 각각에 대해 지원 문서나 제휴 안내에서 개인 주문 조회 범위, 만료 시간, 권한 철회 방법을 확인한다. 일반 쇼핑몰 로그인에는 구매 등 다른 권한도 딸릴 수 있다. 화면에 조회 버튼만 두는 것으로는 권한 범위가 줄지 않는다. [OAuth 권한 제한](https://www.rfc-editor.org/rfc/rfc9700#section-2.3)
- 테스트 계정으로 본인 인증 취소, 기기 잠금, 만료, 연결 해제 뒤 조회가 멈추는지 확인한다. 같은 가족 암호로 들어온 두 번째 기기에서 첫 번째 기기의 지갑을 사용할 수 없어야 한다. 가족 백업, 서버 요청, 오류 로그에는 테스트용 토큰과 원본 주문이 남지 않아야 한다.
- 첫 버전은 본인이 지갑을 열 때 조회하는 방식을 권한다. 키체인을 본인 인증으로 잠그면 휴대폰이 잠긴 동안 매일 정해진 시각에 읽는 기능은 쓸 수 없다. 쇼핑몰에서 개인 주문 조회 권한을 제공하지 않으면 기존 주문 사진 입력을 쓸 수 있다.

## 피클에서 참고할 점

피클 설명에 따르면 아이폰의 키체인에 원본 암호화 키를 두고, 암호화한 계정 토큰은 서버에 저장한다. 아이폰 앱이 실행 코드를 검증한 격리 환경에 기간을 정해 파생 키를 맡긴다. 이 환경은 사용 기록을 남긴 뒤 허용된 서비스에 요청한다. 비밀번호로 로그인하는 경로는 다르다. 자동 입력할 때 작업 프로세스와 원격 브라우저는 평문 비밀번호를 받는다. 지갑 사용 기한이 끝나도 브라우저에 로그인 상태가 남을 수 있다. [피클의 개인정보 보호 설명](https://www.pickle.com/how-your-pickle-protects-your-privacy) · [로그인 보관 안내](https://www.pickle.com/help/connect/save-login)

우리 지갑에서는 사용자가 어느 쇼핑몰을 언제 조회했는지 확인할 수 있게 한다. 기록에는 가게 이름과 시각, 성공 여부만 남긴다. ‘연결 끊기’를 시험할 때는 이미 진행 중인 조회와 예약된 조회도 확인한다. 해제 직전에 시작한 요청이 뒤늦게 끝나도 가족 냉장고에 새 항목이 들어가면 안 된다. 이전에 직접 골라 담은 재료는 냉장고에서 따로 지울 수 있다.
