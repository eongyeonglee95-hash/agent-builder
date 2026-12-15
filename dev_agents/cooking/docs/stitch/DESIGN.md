---
name: 우리집 한끼
description: 냉장고에 있는 재료와 지난 식탁의 기억으로 오늘 저녁을 고르는 한국어 가족 앱
colors:
  paper: "#FFFEFB"
  porcelain: "#F4F1EA"
  ink: "#26251F"
  secondary: "#635F56"
  tomato: "#AD392B"
  tea: "#455E48"
  rule: "#DDD9D0"
  white: "#FFFFFF"
typography:
  dish:
    fontFamily: "Noto Serif KR"
    fontSize: 30px
    fontWeight: 500
    lineHeight: 1.3
  body:
    fontFamily: "Pretendard"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.55
  caption:
    fontFamily: "Pretendard"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
  action:
    fontFamily: "Pretendard"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.4
rounded:
  photo: 12px
  control: 10px
spacing:
  detail: 8px
  related: 12px
  gutter: 20px
  section: 24px
components:
  dinner-choice:
    backgroundColor: "{colors.tomato}"
    textColor: "{colors.white}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    height: 52px
---

# 우리집 한끼

## Overview
저녁 여섯 시, 냉장고 앞에서 한 손으로 펼치는 가족의 요리 수첩. 첫눈에는 먹고 싶은 음식이, 그다음에는 우리 집에서 이걸 다시 해 먹을 이유가 보인다. “대파는 두 배로. 아이들이 파부터 다 먹었다.” 이 한 줄이 브랜드의 목소리다.

## Art Direction
- Our Place에서 식탁의 온기를 가져온다. 창가의 사선 빛, 무광 도자기, 천의 주름, 덜어 낸 한 숟갈처럼 사람이 지나간 흔적을 한 가지 남긴다.
- 오설록에서 계절을 읽는 방식을 가져온다. 제철 재료의 색과 이름으로 달라진 달을 보여 준다. 차분한 잎색은 제철 표기에만 쓴다.
- 설화수에서 한국 공예의 비례를 가져온다. 달항아리의 어깨처럼 살짝 비대칭인 곡선을 작은 그릇 그림 하나에 쓴다. 자개는 냉장고 문에서만 보인다.
- Kinfolk에서 사진과 글의 강약을 가져온다. 한 장의 큰 사진과 작은 날짜, 또렷한 음식 이름이 각자 자리를 갖는다. 사진 위에 제목이나 긴 설명을 얹지 않는다.
- Apple Journal에서 기록의 친밀함을 가져온다. 날짜와 가족이 남긴 짧은 말을 한 쌍으로 둔다. 가족의 말투와 띄어쓰기를 그대로 살린다.

## Colors
백자에 가까운 종이색 바탕과 먹색 글자. 음식이 화면에서 가장 다채롭다. 잘 익은 토마토색은 오늘의 결정 버튼과 작은 브랜드 표시 하나에 집중한다. 기한과 상태는 글자로도 구분한다.

## Typography
메뉴명에만 한글 명조를 쓴다. 본문과 메모는 가벼운 고딕으로 읽는다. Pretendard가 없으면 Noto Sans KR을 쓴다. 굵은 글씨를 연달아 쓰지 않는다. 한글 단어를 중간에서 끊지 않는다. 앱 이름은 ‘우리집 한끼’. 기존의 작은 토마토와 가는 이탤릭 hankki 서명은 한 곳에만 둔다.

## Layout
390 × 844 모바일 화면. 좌우 여백 20px. 한 화면에 한 메뉴를 펼친다. 네 가지 추천을 같은 자리에서 좌우로 넘긴다. 1·2는 냉장고 털기, 3·4는 이달의 제철이다. 현재 분류와 1 / 4 같은 순서를 사진 가까이에 둔다. 사진이 바뀌어도 결정 버튼의 위치는 유지한다.

## Photography
가족이 직접 찍은 해당 요리 사진을 우선한다. 다음은 등록한 요리 사진이다. 가로 8:5를 기본으로, 접시 가장자리와 주재료가 자연스럽게 보이도록 구도를 잡는다. 네 장의 색온도와 명암은 맞추고 그릇과 시점은 바꾼다. 시안의 생성 사진에는 ‘AI 예시’를 작게 표시한다. 사진이 없는 기록에는 날짜와 글을 남긴다.

## Components
- 음식 사진을 누르면 레시피를 연다. 책갈피는 레시피 저장, 좋아요와 오늘은 패스는 취향 표시다. 세 동작은 주 버튼보다 조용하게 둔다.
- 결정 버튼은 ‘이걸로 할게요’ 하나를 강조한다. 메뉴를 골라도 식사 기록은 저절로 남지 않는다.
- 가족 메모에는 작은 날짜와 한두 줄의 본문을 둔다. 메모가 없으면 그 자리를 접는다. 재료 기한이나 장보기 정보는 한 번만 쓴다.
- 하단 탭은 오늘 한끼, 냉장고, 먹은 기록, 우리집 손맛, 우리 가족 순서다. 탭과 작은 아이콘의 터치 영역은 최소 44 × 44px로 둔다.

## Avoid
둥근 카드의 반복, 여러 색의 알약 배지, 과한 그림자, 금박과 한지 무늬, 빈 인사말, 별점과 광고 문구를 덜어낸다. 참고 브랜드의 로고와 패키지를 복제하지 않는다.
