---
name: 오늘의 식탁
description: 기존 흰색·검정·노랑 정체성을 확장한 모바일 요리 시안의 시각 시스템
colors:
  paper: "#fff"
  ink: "#1c1d1b"
  muted: "#62645e"
  subtle: "#f4f5f1"
  line: "#e6e8e0"
  accent: "#f5d64e"
  accent-soft: "#fff7d4"
  green: "#355d3d"
  green-soft: "#edf4ea"
  error: "#a63127"
  outer: "#eceee9"
  field-line: "#b3b7ac"
  accent-text: "#62551c"
  selected-line: "#a58e32"
typography:
  display:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'
    fontSize: "30px"
    fontWeight: 750
    lineHeight: 1.35
    letterSpacing: "-0.035em"
  headline:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'
    fontSize: "21px"
    fontWeight: 720
    lineHeight: 1.4
    letterSpacing: "-0.025em"
  title:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'
    fontSize: "18px"
    lineHeight: 1.45
    letterSpacing: "-0.02em"
  body:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'
    fontSize: "16px"
    lineHeight: 1.6
  label:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'
    fontSize: "15px"
    fontWeight: 650
    lineHeight: 1.6
  button:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.6
rounded:
  input: "10px"
  control: "12px"
  search: "14px"
  radius: "16px"
  chip: "24px"
spacing:
  gap-sm: "8px"
  gap-md: "12px"
  inset-sm: "16px"
  inset-md: "20px"
  gutter: "24px"
  section: "32px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "13px 18px"
    width: "100%"
  button-yellow:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "13px 18px"
    width: "100%"
  button-secondary:
    backgroundColor: "{colors.subtle}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "13px 18px"
    width: "100%"
  button-outline:
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "13px 18px"
    width: "100%"
  input-field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.input}"
    padding: "14px"
    width: "100%"
  navigation:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.muted}"
    padding: "8px 8px calc(8px + env(safe-area-inset-bottom))"
    width: "100%"
  chip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.chip}"
    padding: "8px 14px"
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.chip}"
    padding: "8px 14px"
  notice:
    backgroundColor: "{colors.subtle}"
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    padding: "16px"
  result-row:
    textColor: "{colors.ink}"
    padding: "22px 0"
    width: "100%"
---

# Design System: 오늘의 식탁

## Overview

**Creative North Star: "흰 바탕, 검정 글씨, 노랑 선택 강조"**

기존 [prototype.html](prototype.html)의 흰 바탕·검정 글씨·노랑 선택 강조를 [모바일 시안](mobile/index.html)으로 확장한다. 위 문구는 이미 정해진 방향을 요약한 것이며 별도의 브랜드 은유나 새로운 정체성을 추가하지 않는다. 모바일 구현의 실제 값은 이 문서의 frontmatter와 [styles.css](mobile/styles.css)가 근거다. 기존 시안의 색상값과 모바일 색상값은 같지 않으므로 두 구현을 하나의 토큰으로 덮어쓰지 않는다.

본문과 조작부는 시스템 한국어 글꼴, 명확한 명암, 충분한 여백으로 구성한다. 음식 이미지를 제외한 대부분의 면은 단색이며, 목록은 구분선으로 나누고 설명과 기억할 내용에는 옅은 배경을 사용한다. 문서화 범위는 현재 구현에서 확인되는 시각 시스템이다. 코드로 구현한 모바일 Operate 화면의 구체적인 흐름과 첫 화면 구성은 [surface brief](.impeccable/surfaces/mobile.md)에 둔다.

**Key Characteristics:**

- 흰 종이색 화면, 검정 계열 본문과 주요 버튼, 노랑 선택 표시.
- 한국어 시스템 글꼴과 넉넉한 조작 영역.
- 단일 열 본문, 구분선 목록, 고정된 세 개의 하단 메뉴.
- 조용한 색상·투명도 전환과 모션 감소 설정 지원.

## Colors

무채색 중심의 화면에서 노랑이 선택과 주요 완료 행동을 강조한다. 녹색과 오류색은 현재 구현의 상태·안내 역할에 한정되어 있다.

### Primary

- **선택 노랑** (`accent`): 브랜드 심벌, 현재 하단 메뉴의 아이콘 배경, 노랑 버튼, 완료 표시.
- **옅은 노랑** (`accent-soft`): 비교의 선택된 열, 평가·공개 범위 선택, 기억할 메모와 시안 안내.
- **노랑 위의 짙은 글씨** (`accent-text`)와 **선택 테두리** (`selected-line`): 노랑 계열 안내와 선택형 컨트롤의 구분.

### Secondary

- **짙은 잎색** (`green`): 키보드 초점, 입력 커서, 출처 링크, 이전 기록 안내.
- **옅은 잎색** (`green-soft`): 이전 기록 안내 배경.
- **오류 빨강** (`error`): 필드 오류, 유효하지 않은 입력 테두리, 저장 경고.

### Neutral

- **종이색** (`paper`): 앱과 입력부의 기본 면.
- **먹색** (`ink`): 본문, 제목, 검정 버튼, 선택된 칩, 조리 진행 표시.
- **보조 글씨** (`muted`): 설명, 날짜, 메타데이터, 비활성 메뉴.
- **옅은 면** (`subtle`): 보조 버튼, 안내 상자, 레시피 심벌, 예시 기록.
- **구분선** (`line`): 목록·표·메뉴 경계.
- **바깥 배경** (`outer`): 앱 최대 폭 밖의 공간.
- **입력 테두리** (`field-line`): 일반 입력 필드.

**The Selection Rule.** 노랑은 현재 메뉴·선택된 내용·주요 완료 행동을 드러낸다. 칩의 선택 상태는 기존 구현대로 먹색 면과 종이색 글씨로 구분한다.

## Typography

**Display Font / Body Font:** frontmatter의 동일한 시스템 글꼴 스택. 모바일에는 별도 웹폰트 로딩이나 LIFEPLUS 의존성이 없다.

**Character:** 한국어 제목은 단어 단위 줄바꿈과 균형 잡힌 줄 길이를 사용한다. 본문은 기기 글꼴을 그대로 사용하며 입력 요소와 버튼도 이를 상속한다.

### Hierarchy

- **Display**: 화면의 주요 질문과 제목. 좁은 화면과 레시피·조리 제목에서는 별도 크기(27px)를 사용한다.
- **Headline**: 섹션 제목.
- **Title**: 레시피 목록과 소제목. 추천 한 접시 제목에는 별도 크기(23px)가 있다.
- **Body**: 기본 본문과 입력. 조리 단계 설명은 더 크게(19px), 더 넓은 행간(1.8)으로 표시한다.
- **Label**: 입력 제목. 보조 설명은 주로 작은 크기(13–15px), 하단 메뉴는 작은 크기(12px)다.
- **Button**: 주요 행동의 글씨. 모두 한국어 본래 표기를 유지하며 대문자 변환을 하지 않는다.

## Layout

앱은 단일 열이며 최대 폭(480px)까지 넓어진다. 기본 좌우 여백은 `gutter`, 섹션 간격은 `section`이다. 앱의 최소 높이는 작은 뷰포트 높이(100svh)를 따른다. 위쪽 안전 영역은 앱 셸에서, 아래쪽 안전 영역은 메뉴·본문·고정 행동 영역에서 반영한다. [index.html](mobile/index.html)의 viewport는 `viewport-fit=cover`를 포함한다.

하단 메뉴는 세 개의 같은 폭 열이며 화면 아래에 고정된다. 기본 최소 높이(76px)에 아래 안전 영역 여백이 더해지고, 본문은 메뉴 높이·안전 영역·추가 여백(32px)을 합친 아래 패딩을 확보한다. 목록의 행동 영역은 필요할 때 하단 메뉴 위에 sticky로 배치한다. 주요 버튼은 최소 높이(54px), 아이콘 버튼·칩·텍스트 행동은 최소 높이(44px), 하단 메뉴의 링크는 최소 높이(59px)다. 이 수치는 해당 컴포넌트의 관찰값이며 모든 요소에 대한 전역 최소 크기 규칙으로 구현되어 있지는 않다.

아주 좁은 화면(359px 이하)에서는 좌우 여백(18px), 제목과 비교 표의 크기·패딩을 줄인다. 데스크톱(900px 이상)에서는 앱을 오른쪽에 두고 왼쪽에 설명을 표시한다. 앱 내부는 같은 모바일 단일 열을 유지한다. 평가 항목은 세 열, 짝을 이루는 입력은 두 열, 조리 단계 버튼은 1:2 너비의 그리드다. 별도 가로 방향 전용 breakpoint는 없다.

**The Reach Rule.** 기존 주요 조작부의 44px 이상 터치 영역과 하단 안전 영역 보정을 유지한다.

## Elevation & Depth

모바일 내부는 그림자 없이 배경색·구분선·레이어 순서로 깊이를 표현한다. 사진은 둥근 모서리 안에 잘리고, 작은 라벨을 사진 위에 겹친다. 하단 메뉴와 sticky 행동 영역은 흰색 면으로 본문과 분리된다. 그림자는 데스크톱의 앱 셸에만 있다.

### Shadow Vocabulary

- **Desktop shell** (`0 20px 60px #1c1d1b0b`): 데스크톱 바깥 배경에서 앱 셸을 구분한다.

동작은 버튼과 링크의 짧은 색상·투명도 전환(0.18초), 메뉴 아이콘의 배경 전환(0.22초), 토스트의 투명도(0.2초)와 이동(0.3초)으로 제한되어 있다. 토스트 이동은 실제 `--ease` 곡선을 사용한다. 모션 감소 설정에서는 모든 전환·애니메이션을 끄고 부드러운 스크롤도 해제한다.

## Shapes

둥근 모서리는 역할별로 구분한다. 일반 입력은 `input`, 주요 버튼과 안내 상자는 `control`, 검색창은 `search`, 이미지와 강조 메모는 `radius`, 칩은 `chip` 값을 사용한다. 작은 상태 태그에는 더 작은 모서리(5px)가 있다. 브랜드 심벌·아이콘 버튼·인분 조작·단계 번호는 원형이다.

목록은 별도 외곽 카드보다 아래 구분선으로 나뉜다. 기본 구분선은 얇게(1px), 검색창의 먹색 테두리는 조금 더 진하게(1.5px), 활성 내부 탭의 밑줄은 두껍게(2px) 표시한다. 아이콘은 인라인 SVG 선형 도형이며 기본 크기(24px), 선 두께(1.7), 둥근 선 끝과 연결부를 사용한다.

## Components

### Buttons

명확한 면과 충분한 높이를 갖춘 전체 폭 행동이다. 검정 기본형, 노랑 강조형, 옅은 보조형, 구분선 외곽형이 구현되어 있다. 마우스를 올리면 밝기(0.96)가 낮아지고 누르는 동안 투명도(0.7)가 적용된다. 비활성 버튼은 낮은 투명도(0.42)와 금지 커서를 사용한다. 키보드 초점은 녹색 외곽선(3px)과 간격(4px)으로 표시한다.

### Chips

빠른 검색과 맛 피드백에 쓰는 둥근 조작부다. 기본은 종이색 면과 구분선, 선택 시 먹색 면과 종이색 글씨다. `aria-pressed`가 실제 선택을 전달한다. 칩은 줄바꿈 가능한 flex 배치다. 작은 정보용 태그는 칩과 다른 비조작 요소다.

### Cards / Containers

검색 결과와 요리 노트는 흰 바탕 위 구분선 목록이다. 안내 상자는 옅은 면, 이전 기록 안내는 옅은 잎색, 다음 조리 메모는 옅은 노랑을 쓴다. 목록 항목의 내용은 텍스트와 메타데이터 중심이고 레시피 행은 이미지 또는 선형 심벌을 사용한다.

오늘 한끼(TD-01)는 한 메뉴의 이름과 가족이 남긴 말을 먼저 보여 준다. 추천에 가족 사진이 있으면 원본 비율을 살리고, 없으면 사진 자리를 생략한다. 대안은 제목과 조리 시간에 무게를 둔다. [오늘 한끼 사진 규약](PHOTO_GUIDE.md)을 따른다. 검색과 상세 등에서 생성 사진을 쓰면 ‘AI 예시’를 표시한다.

### Inputs / Fields

일반 입력은 전체 폭, 최소 높이(50px), 선명한 테두리다. 여러 줄 입력은 최소 높이(108px)부터 세로 크기를 조절할 수 있다. 검색창은 더 높은 최소 높이(60px)와 내부 검색 버튼(44px)을 사용한다. placeholder는 보조 글씨, 커서는 녹색이다. 오류는 빨간 테두리와 필드 옆 안내로 표시한다. 녹색 키보드 초점은 다른 조작부와 공통이다.

### Navigation

하단의 **요리 찾기 / 요리 노트 / 내 레시피** 세 항목은 아이콘 위·글씨 아래 구성이다. 현재 메뉴는 `aria-current="page"`, 짙은 글씨, 굵은 무게(800), 아이콘 뒤 노랑 면으로 표시한다. 비활성 메뉴는 보조 글씨와 가벼운 무게(550)다. 내부의 내 레시피 탭은 별도로 먹색 밑줄과 `aria-selected`를 사용한다.

### Cooking Progress

조리 화면은 현재 단계 수와 가느다란 진행 막대(4px)를 먼저 표시한다. 지나온 단계와 현재 단계는 먹색으로 채우고 남은 단계는 구분선색으로 둔다. 설명을 크게 읽고, 아래 이전·다음 버튼으로 이동한다. 첫 단계의 이전 버튼은 비활성화되며 마지막 단계에서는 노랑 완료 행동을 표시한다.

## Do's and Don'ts

### Do:

- **Do** 기존 흰 바탕·검정 글씨·노랑 선택 강조를 유지하고 모바일의 실제 토큰값을 사용한다.
- **Do** 시스템 한국어 글꼴과 조리 설명의 넓은 행간을 유지한다.
- **Do** 주요 조작부의 44px 이상 영역, 키보드 초점, safe-area 여백을 유지한다.
- **Do** 현재 선택을 색상과 함께 의미 있는 ARIA 상태로 전달한다.
- **Do** 모션 감소 설정과 예시 사진의 생성 이미지 표시를 유지한다.

### Don't:

- **Don't** 모바일 토큰을 기존 prototype.html의 서로 다른 값으로 묵시적으로 교체한다.
- **Don't** 고정 메뉴나 sticky 행동 영역으로 본문 마지막 조작부를 가린다.
- **Don't** 예시 이미지·예시 분석을 실제 레시피 원작자의 사진이나 실제 분석 결과로 표시한다.
