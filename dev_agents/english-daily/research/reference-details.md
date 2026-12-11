# 참고 서비스에서 본 디테일과 우리 첫 화면의 빈 곳

2026-12-11. 사용자 지적: "자료 조사가 빈약하다. 사이트에 들어갔을 때 디테일이 전혀 없다." 하루 한 문장과 가족 모드를 만들 때 참고 서비스를 보지 않고 추론만으로 정했다. 이 문서는 그 빈 곳을 메우려는 첫 조사다.

## 조사 방법과 한계

- 본 것: 각 서비스의 공개 첫 화면을 1280px로 캡처해 직접 봤다(스픽, 케이크, 말해보카, 듀오링고, Day One, Stoic, Journaly, Readwise). 여기에 공개된 분석 글과 리뷰를 검색해 읽었다.
- **못 본 것: 앱 안쪽 화면.** 설치하거나 로그인해서 써 보지 않았다. 학습 완료 화면, 연속 기록 연출, 부부 앱의 답 공개 순간은 남이 쓴 글로만 확인했다. 이 부분은 사용자가 앱을 직접 열어 캡처해 주면 가장 정확하다.
- 접근이 막힌 곳(LangCorrect 403, 750words 403)은 우회하지 않았다.
- 분석 글에 나오는 수치(재방문율 몇 % 상승 등)는 출처가 불분명해 근거로 쓰지 않는다.

## 서비스별로 확인한 것

| 서비스 | 확인한 디테일 | 출처 |
|---|---|---|
| 케이크 | 오늘의 표현을 **상황 제목**("포기하고 싶을 때") + 한국어 한마디("좀만 버텨!") + **빈칸 문장**(`____ in there!`) + 버튼 둘(영상 재생, 퀴즈)로 한 장에 담는다. 표현만 던지지 않고 언제 쓰는 말인지부터 보여 준다. | [mycake.me](https://mycake.me/) 첫 화면 캡처, [App Store 소개](https://apps.apple.com/KR/app/id1350420987) |
| 스픽 | 첫 화면 문구가 크고 단정적이다("트일 때까지 끌어준다"). 성과를 **구체적인 숫자**로 말한다("첫 일주일에 1,110문장 이상"). 수업 모듈은 이름·아이콘·걸리는 시간·완료 체크만 둔다. 끊긴 연속 기록은 특정 요일에 수업 2개를 들으면 되살릴 수 있다. | [speak.com/ko](https://www.speak.com/ko) 캡처, [레퍼런스 분석 8. 스픽](https://one.jinote23.com/entry/%EB%A0%88%ED%8D%BC%EB%9F%B0%EC%8A%A4-%EB%B6%84%EC%84%9D-8-%EC%8A%A4%ED%94%BD), [Weekly UX/UI Challenge 스픽](https://weeklyuxuichallenge.oopy.io/a0295c98-7b98-4882-bf35-19455d755193) |
| 말해보카 | 영역(어휘·문법·표현·리스닝·회화)마다 **고유 색과 아이콘**을 준다. 20문제쯤 풀면 수준을 잡아 맞는 문제를 준다고 소개한다. | [epop.ai](https://epop.ai/) 캡처, [App Store 소개](https://apps.apple.com/KR/app/id1460766549) |
| 듀오링고 | 가입 전에 첫 수업부터 하게 한다. 온보딩 끝에 연속 기록 목표를 스스로 정하게 하고 1일 차를 바로 보여 준다. 빈 화면에는 그림과 안내를 둔다. 연속 기록이 끊기면 사용자를 잃기 때문에 "프리즈"라는 안전장치를 둔다. | [Duolingo 블로그: streak](https://blog.duolingo.com/how-duolingo-streak-builds-habit), [Appcues 분석](https://goodux.appcues.com/blog/duolingo-user-onboarding), [UserGuiding 분석](https://userguiding.com/blog/duolingo-onboarding-ux) |
| Day One | 목록 한 줄이 **요일+날짜 블록(SAT 31) · 첫 문장 굵게 · 본문 발췌 · 사진 썸네일**로 이루어진다. 왼쪽에 "On This Day"(과거의 오늘)가 항목으로 있다. 글 아래에 저널 이름과 단어 수가 작게 붙는다. | [dayoneapp.com](https://dayoneapp.com/) 첫 화면 속 제품 화면 캡처 |
| Stoic | 연필이 놓인 종이 사진 한 장과 넉넉한 여백으로 차분한 분위기를 만든다. 색을 거의 쓰지 않는다. | [getstoic.com](https://www.getstoic.com/) 캡처 |
| Paired, Agapé (부부 앱) | 하루 질문 하나. **둘 다 답해야 서로의 답이 열린다.** 상대가 답했다는 알림이 내 답을 재촉한다. 주의할 점으로, 지난 답이 의도치 않게 남에게 보인 사례가 리뷰에 있다. | [Flamme 비교](https://flamme.app/best/daily-question-apps-for-couples), [HelpDating 리뷰](https://helpdating.com/article/paired-app-review-2026-standout-features-daily-questions-and-why-it-helps-couples-stay-close) (제3자 리뷰) |
| Wordle | 하루 한 문제, 모두 같은 문제, 몇 분이면 끝, 결과를 복사해 공유. 만든 사람은 하루 한 번 제한이 핵심이었다고 말한다. 유행이 지난 뒤 이용이 크게 줄었다는 점도 같이 기록한다. | [Northeastern 분석](https://news.northeastern.edu/2022/01/21/what-makes-wordle-so-g-r-e-a-t/), [MoEngage](https://www.moengage.com/blog/wordle-viral-growth-story/) |
| HiNative, LangCorrect | HiNative는 "이렇게 말하면 자연스러운가"를 원어민에게 묻는 질문 중심. LangCorrect는 서로 고쳐 주는 품앗이 구조로, 원어민이 **문장 단위로** 고친다. | [HiNative App Store](https://apps.apple.com/us/app/hinative-learn-foreign-languages/id923920480), [All Language Resources](https://www.alllanguageresources.com/langcorrect/) |
| 연속 기록 설계 일반 | 회고·일기 앱에서는 끊기면 벌주는 연속 기록이 목적과 충돌한다. 압박을 없애고 조용히 인정해 주는 쪽을 택한 사례가 있다. 빈 화면은 지시 대신 첫걸음을 권하는 문장으로 채운다("3일 더 쓰면 첫 통계가 열려요"). | [Smashing Magazine 2026-02](https://smashingmagazine.com/2026/02/designing-streak-system-ux-psychology/), [Better Choice 사례](https://flowingcity777.github.io/better-choice-case-study//), [Journaling onboarding examples](https://screensdesign.com/articles/journaling-app-onboarding-examples/) |

## 우리 첫 화면에 없는 것 (2026-12-11 로컬 화면 기준)

1. **누가, 오늘, 어떤 상태인지가 없다.** 이름도 인사도 없고, 상대가 썼는지도 한 줄 글씨로만 나온다. 부부 앱은 "상대가 답했어요"를 가장 앞에 둔다.
2. **문장이 맥락 없이 던져진다.** "우리 그냥 집에서 시켜 먹자"만 있다. 케이크는 언제 쓰는 말인지(상황 제목)와 빈칸 힌트를 같이 준다.
3. **쌓인 것이 숫자로 보이지 않는다.** 지금까지 쓴 문장 수, 담은 표현 수, 둘이 같이 쓴 날이 어디에도 없다. 스픽은 숫자로 말한다.
4. **기록 목록에 내용이 없다.** 왼쪽 칸은 "오늘 · 아직 안 썼어요" 한 줄이다. Day One은 날짜 블록, 첫 문장, 발췌, 썸네일을 준다.
5. **과거가 돌아오지 않는다.** "일주일 전 오늘 쓴 문장" 같은 장치가 없다(Day One의 On This Day).
6. **쓰고 난 순간이 밋밋하다.** 답이 그냥 목록으로 바뀐다. 두 사람 답이 나란히 열리는 순간이 이 기능의 핵심인데 연출이 없다.
7. **그림 자리가 빈 색 상자다.** 그림이 없을 때 깨진 것처럼 보인다. 빈 상태 문구도 없다.
8. **말이 섞여 있다.** `Check`, `My day`, `Habits` 같은 영어 라벨과 한국어 라벨이 한 화면에 있다. 버튼 이름이 무엇을 하는지 말해 주지 않는다.
9. **처음 온 사람에게 한 줄 설명이 없다.** 남편이 처음 들어오면 무엇을 하는 곳인지 알 수 없다.
10. **분위기를 만드는 요소가 없다.** 회색 배경과 선뿐이다. Stoic은 사진 한 장, 말해보카는 영역별 색으로 성격을 만든다.

## 제안하는 순서 (아직 구현하지 않음)

효과가 크고 작은 것부터.

1. 문장마다 **상황 한 줄**(예: "배달 시킬까 말까 할 때")을 붙이고, 막히면 여는 **첫 단어 힌트**를 둔다. `lib/sentences.mjs`에 상황을 같이 적는다.
2. 카드 맨 위에 **이름과 상대 상태**: "지은 님, 민호가 먼저 썼어요" / "오늘은 내가 먼저예요".
3. **둘의 답을 나란히** 보여 주는 공개 화면. 왼쪽 나, 오른쪽 상대. 벌점 없는 **"같이 쓴 날 n일"** 을 그 아래에.
4. 왼쪽 칸 목록을 Day One처럼: **날짜 블록 + 그날의 한국어 문장 + 내 영어 한 줄**.
5. 첫 화면 숫자 한 줄: "쓴 문장 12 · 담은 표현 5 · 같이 쓴 날 4".
6. 라벨을 한국어로 통일하고, 그림이 없을 때의 빈 상태를 정한다.
7. "일주일 전 오늘" 한 줄.
8. 처음 들어온 사람에게 한 번만 보이는 세 줄 소개.

하지 않을 것: 끊기면 사라지는 연속 기록, 점수·순위, 캐릭터 마스코트. 앞의 둘은 조사에서 회고형 서비스와 맞지 않는다고 나왔고, 마스코트는 사용자가 정한 "AI 티 나는 장식 금지"와 부딪힌다.
