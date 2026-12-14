# 우리집 한끼 · 휴대폰 시안

2026년 12월 13일 · B-17 · 로컬 HTML

[조합 비교](http://127.0.0.1:4176/prototypes/hankki/system.html?mark=moon&brand=brush&titles=paper&font=wanted&accent=light#home) · [시안 열기](http://127.0.0.1:4176/prototypes/hankki/) · [냉장고](http://127.0.0.1:4176/prototypes/hankki/#pantry)

## 열어 보기

GitHub에서는 [달항아리 세 안](../reviews/B-17/2026-12-13-moon/three.png)과 [냉장고 화면](../reviews/B-17/2026-12-13-moon/pantry.png)을 바로 볼 수 있다. 글꼴을 바꾸거나 재료를 입력하려면 로컬에서 시안을 연다.

`dev_agents/cooking`에서 `python3 -m http.server 4176 --bind 127.0.0.1`을 실행하고 위 링크를 연다. 폰트와 음식 사진은 저장소에 들어 있다. 작은 화면에서는 상단의 글꼴 이름을 누르면 선택 목록이 열린다.

**조합**에서 한 줄을 누르면 그림과 글꼴이 함께 바뀐다. **로고**에서 항아리와 밥그릇을 바꾸거나, **제목**에서 원하는 글꼴을 따로 고를 수 있다. **링크 복사**는 선택한 그림과 글꼴, 강조색, 보고 있던 메뉴를 로컬 주소에 담는다. **기본 조합**을 누르면 1안으로 돌아간다.

## 백자 달항아리

[국립중앙박물관의 달항아리 해설](https://www.museum.go.kr/MUSEUM/contents/M0501000000.do?relicRecommendId=140597&schM=view)을 보면 위아래를 따로 빚고 붙이는 과정에서 좌우 모양이 조금씩 달라진다. [로고](../prototypes/hankki/moon.svg)에 그 차이를 남기고, 가운데 이음선을 밥그릇처럼 그렸다. 흰 바탕에 먹색 글씨를 쓰고, 연노랑은 달과 선택한 곳에만 썼다. 재료 사진은 원본을 두고 흰 접시처럼 가장자리를 둘렀다.

![같은 요리로 보는 달항아리 세 가지 조합](../reviews/B-17/2026-12-13-moon/three.png)

| 시안 | 로고와 제목 | 390px에서 보이는 차이 |
|---|---|---|
| [1안 · 기본](http://127.0.0.1:4176/prototypes/hankki/?mark=moon&brand=brush&titles=paper&font=wanted&accent=light#home) | 나눔손글씨 붓 · 페이퍼로지 | 획이 가는 로고 옆에 항아리 선이 자연스럽게 이어진다. 요리 이름은 600·700·800을 비교해 700으로 정했다. |
| [2안](http://127.0.0.1:4176/prototypes/hankki/?mark=moon&brand=yeon&titles=dohyeon&font=wanted&accent=light#home) | 배민 연성 · 도현 | 글자마다 경계가 뚜렷하다. [연성체가 참고한 제주도 호박엿 입간판](https://techblog.woowahan.com/2511/)처럼 가게 이름을 손으로 쓴 느낌이 난다. |
| [3안](http://127.0.0.1:4176/prototypes/hankki/?mark=moon&brand=east&titles=jua&font=wanted&accent=light#home) | 동해독도 · 주아 | 굵은 붓 자국이 눈에 띄고 주아의 둥근 끝이 부드럽다. 로고와 요리 이름이 모두 강하다. |
| [기존 조합](http://127.0.0.1:4176/prototypes/hankki/?mark=bowl&brand=bagel&titles=wanted&font=wanted&accent=yellow#home) | 베이글 팻 원 · 원티드 산스 | 밥그릇 그림과 네모난 재료 사진을 다시 볼 수 있다. [이전 검토 화면](../reviews/B-17/2026-12-13-type/guide.png)도 남겼다. |

‘우리집 한끼’와 ‘간장 닭다리구이’로 나눔손글씨 붓·펜, 연성, 동해독도, 독도, 스타일리시, 하이멜로디, 기랑해랑, KCC임권택, 신영복을 비교했다. 로고의 ‘집’ 받침과 ‘끼’의 두 획이 구분되는지, 요리 이름보다 먼저 눈에 띄는지 살폈다. 작은 글자에는 원티드 산스를 썼다. [구기](https://fontsource.org/fonts/gugi/about)는 로고나 제목의 선택지로 남겼다.

[조합 화면](../reviews/B-17/2026-12-13-moon/studio.png)의 사진은 메트로폴리탄 미술관 소장 [백자 달항아리](https://www.metmuseum.org/art/collection/search/45432)다. 조선 18세기 후반 작품으로 소장번호는 1979.413.1이다. 미술관이 Public Domain으로 제공하는 [DP231900.jpg](https://images.metmuseum.org/CRDImages/as/web-large/DP231900.jpg)를 사용했다.

## 디자인 기준

| 요소 | 390px 화면 기준 |
|---|---|
| 로고 | 밥그릇과 달항아리 두 그림, 글꼴 14종. 획의 높이에 따라 21~36px로 크기를 맞췄다. |
| 제목 | 11종 중 선택. 요리명과 페이지 제목 26px, 소제목 20px, 목록 제목 17px. |
| 본문 | 원티드 산스, 프리텐다드, 42dot Sans 중 선택. 본문 16px, 조리 정보 14px, 기한 13px. |
| 색 | 바탕 `#FFFFFF`, 본문 `#1C2022`, 보조 글자 `#60646A`, 기본 강조색 연노랑 `#F5D64E`. 처음 노랑, 무채색, 청록도 비교할 수 있다. |
| 간격 | 양쪽 20px, 구역 사이 24px. 기본 버튼 높이 48px, 아이콘을 누르는 영역 44px. |
| 냉장고 | 한 줄에 재료 네 개. 사진 아래에 D-1, D-3처럼 남은 일수를 적는다. 당일은 ‘오늘’, 이후에는 ‘기한 지남’으로 표시한다. 3일 이내에는 갈색 점, 4~7일에는 초록 점을 붙인다. 7일 필터에는 3일 이내도 포함한다. 자정에 기기 날짜를 기준으로 다시 계산한다. |

[공통 스타일](../prototypes/hankki/system.css) · [서체별 크기와 자간](../prototypes/hankki/ui.js) · [글꼴 14종의 출처와 이용 조건](../prototypes/hankki/webfonts/README.md)

## 다섯 메뉴

- [오늘 한끼](../reviews/B-17/2026-12-13-moon/brush-paper.png)에서 먼저 쓸 재료를 누르면 [관련 요리](../reviews/B-17/2026-12-13-moon/detail.png)가 나온다. 레시피에서 부족한 재료를 장볼 목록에 담거나 식사를 기록할 수 있다.
- [냉장고](../reviews/B-17/2026-12-13-moon/pantry.png)에서 빈자리를 눌러 재료를 넣고, 사진을 눌러 수량과 정확한 날짜를 확인하거나 고친다. **사진 넣기**는 예시 재료 네 개로 일괄 등록을 체험하는 기능이다. 실제 촬영과 인식은 연결하지 않았다.
- [먹은 기록](../reviews/B-17/2026-12-13-moon/notes.png)은 날짜를 누르면 해당 날짜의 식사와 메모만 보여 준다.
- [우리집 손맛](../reviews/B-17/2026-12-13-moon/shelf.png)의 **레시피 등록**에서 요리 이름, 재료, 만드는 법을 입력한다. 조리 시간은 생략할 수 있다.
- [우리 가족](../reviews/B-17/2026-12-13-moon/family.png)에서 이름, 입맛, 장볼 것을 수정할 수 있다.

가족과 식사 기록은 예시다. 입력한 내용은 해당 브라우저의 `hankki.design-preview.v1`, 비교 화면의 설정은 `hankki.design-choices.v1`에 저장한다. 주소에는 가족이나 식사 데이터가 들어가지 않는다. 운영 계정, 가족 간 동기화, 배포 서비스와 연결하지 않았다.

이전 [냉장고 네 가지 시안](../prototypes/fridge-directions.html#FR-01)과 [색상 비교 기록](color-guide.md)은 별도로 보존했다.
