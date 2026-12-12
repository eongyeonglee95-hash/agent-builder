# 우리집 한끼 · 휴대폰 시안

2026년 12월 13일 · B-17 · 로컬 HTML

[글꼴과 색상 바꾸기](http://127.0.0.1:4176/prototypes/hankki/system.html) · [시안 열기](http://127.0.0.1:4176/prototypes/hankki/) · [비교 화면 캡처](../reviews/B-17/2026-12-13-type/guide.png)

## 열어 보기

`dev_agents/cooking`에서 `python3 -m http.server 4176 --bind 127.0.0.1`을 실행하고 위 링크를 연다. 폰트와 음식 사진은 저장소에 들어 있다. 작은 화면에서는 상단의 글꼴 이름을 누르면 선택 목록이 열린다.

**기본 조합**은 베이글 팻 원 로고에 원티드 산스 제목과 본문이다. 로고만 둥글고 두껍게 썼다. 흰 바탕에 음식 사진을 크게 놓고 원래의 노랑은 그릇 로고, 선택한 메뉴, 저장 표시 등에 조금씩 남겼다.

[검은고딕 로고와 LINE Seed KR 제목](http://127.0.0.1:4176/prototypes/hankki/system.html?brand=black&titles=line&font=pretendard&accent=yellow#home)이나 [원티드 산스와 42dot Sans 냉장고](http://127.0.0.1:4176/prototypes/hankki/system.html?brand=wanted&titles=wanted&font=dot&accent=light#pantry)도 같은 사진으로 비교할 수 있다. **링크 복사**는 선택한 글꼴, 강조색, 열어 둔 메뉴를 로컬 주소에 담는다. **처음 조합**은 화면 설정을 기본값으로 되돌린다.

## 디자인 기준

| 요소 | 390px 화면 기준 |
|---|---|
| 로고 | 11종 중 선택. 서체에 따라 21~25px로 크기와 자간을 조정한다. |
| 제목 | 11종 중 선택. 요리명과 페이지 제목 26px, 소제목 20px, 목록 제목 17px. |
| 본문 | 원티드 산스, 프리텐다드, 42dot Sans 중 선택. 본문 16px, 조리 정보 14px, 기한 13px. |
| 색 | 바탕 `#FFFFFF`, 본문 `#171819`, 보조 글자 `#60646A`, 기본 강조색 `#F5C518`. 연노랑, 무채색, 청록도 비교할 수 있다. |
| 간격 | 양쪽 20px, 구역 사이 24px. 기본 버튼 높이 48px, 아이콘을 누르는 영역 44px. |
| 냉장고 | 한 줄에 재료 네 개. 상부칸과 하부칸을 나누고 사진 아래에 날짜를 적는다. 3일 이내에는 갈색 점, 4~7일에는 초록 점을 붙인다. 7일 필터에는 3일 이내도 포함한다. |

[공통 스타일](../prototypes/hankki/system.css) · [서체별 크기와 자간](../prototypes/hankki/ui.js) · [글꼴 11종의 출처와 이용 조건](../prototypes/hankki/webfonts/README.md)

## 다섯 메뉴

- [오늘 한끼](../reviews/B-17/2026-12-13-type/today.png)에서 먼저 쓸 재료를 누르면 관련 요리가 나온다. 레시피에서 부족한 재료를 장볼 목록에 담거나 식사를 기록할 수 있다.
- [냉장고](../reviews/B-17/2026-12-13-type/pantry.png)에서 빈자리를 눌러 재료를 넣고, 사진을 눌러 수량과 기한을 바꾼다. **사진 넣기**는 예시 재료 네 개로 일괄 등록을 체험하는 기능이다. 실제 촬영과 인식은 연결하지 않았다.
- [먹은 기록](../reviews/B-17/2026-12-13-type/notes.png)은 날짜를 누르면 해당 날짜의 식사와 메모만 보여 준다.
- [우리집 손맛](../reviews/B-17/2026-12-13-type/shelf.png)의 **레시피 등록**에서 요리 이름, 재료, 만드는 법을 입력한다. 조리 시간은 생략할 수 있다.
- [우리 가족](../reviews/B-17/2026-12-13-type/family.png)에서 이름, 입맛, 장볼 것을 수정할 수 있다.

가족과 식사 기록은 예시다. 입력한 내용은 해당 브라우저의 `hankki.design-preview.v1`, 비교 화면의 설정은 `hankki.design-choices.v1`에 저장한다. 주소에는 가족이나 식사 데이터가 들어가지 않는다. 운영 계정, 가족 간 동기화, 배포 서비스와 연결하지 않았다.

이전 [냉장고 네 가지 시안](../prototypes/fridge-directions.html#FR-01)과 [색상 비교 기록](color-guide.md)은 별도로 보존했다.
