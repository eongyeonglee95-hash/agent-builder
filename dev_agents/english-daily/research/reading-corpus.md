# 읽기 자료 코퍼스

2026-12-07 사용자 요청: 여러 분야를 섞고 카테고리를 유지하며, 짧은 글 전체를 읽은 뒤 네 질문에 답한다. 읽기 내용을 RAG에도 담는다.

## 초기 검토 자료

각 자료는 출처를 바탕으로 직접 다시 작성한 두 문단의 영어 학습 글이다. 원 사이트의 전문이나 번역 전문이 아니다. 소스 링크, 출처명, 확인 날짜, 확인 가능한 발행 날짜를 보존한다. 한국어 요약과 표현, 질문은 별도로 작성했다. 연구 결과는 해당 실험의 범위로 설명하고 모든 상황에 일반화하지 않는다.

| 주제 | 분야 | 출처 |
|---|---|---|
| 아이디어도 산책이 필요해 | 심리·생각 | [Stanford Report](https://news.stanford.edu/stories/2014/04/walking-vs-sitting-042414) |
| 달은 조금씩 멀어지는 중 | 과학·자연 | [NASA Science](https://science.nasa.gov/solar-system/moon/10-things-what-we-learn-about-earth-by-studying-the-moon/) |
| AI가 도와준 이야기는 닮아갈까? | 기술·AI·일 | [UCL News](https://www.ucl.ac.uk/news/2024/jul/ai-boosts-individual-creativity-expense-less-varied-content) |
| 말 없이도 전해지는 플라멩코 | 문화·예술 | [UNESCO](https://ich.unesco.org/en/lists?RL=00363) |
| 귀로 떠나는 작은 여행 | 여행·장소 | [U.S. National Park Service](https://www.nps.gov/teachers/classrooms/young-sound-seekers-soundwalk.htm) |
| 김장에 담긴 것은 김치만이 아니야 | 음식·취향 | [UNESCO](https://ich.unesco.org/en/decisions/8.COM/8.23) |
| 고장 난 물건에게 두 번째 기회를 | 생활·관계 | [Repair Café International](https://www.repaircafe.org/en/about/) |
| 작은 QR 코드가 바꾼 일상 | 기술·AI·일 | [DENSO WAVE](https://www.qrcode.com/en/history/) |

UNESCO는 일부 직접 요청에 사람 확인 화면을 반환했다. 공개 검색에 색인된 공식 설명과 등재 결정 내용을 확인했으며 접근 제한을 우회하지 않았다. 원문 링크를 여는 환경에 따라 확인 화면이 나올 수 있다.

## 추가·수정

1. 원 출처를 확인하고 짧고 쉬운 학습용 본문과 네 연결 질문을 작성한다. 직접 인용은 최소화하고 재구성임을 유지한다.
2. `dist/reading-catalog.mjs`에 안정적인 `article-…` ID, 버전, 카테고리, 태그, 출처, 두 문단, 요약, 질문, 표현을 추가한다. 기존 ID는 저장된 초안에 사용되므로 제거하거나 재사용하지 않는다.
3. 기존 내용을 바꾸는 경우 `version`을 올린다. SQLite에 저장된 과거 버전은 유지한다. 브라우저의 평가 요청본도 이전 제목·읽기 버전을 유지한다.
4. 서버를 다시 시작하고 `npm run index:readings`를 실행한다. 새 자료·버전만 임베딩하며 API 비용이 발생한다. 색인을 미루면 첫 코치 평가 때 생성한다.
5. `npm test`와 읽기 UI 검사를 실행한다. 현재 8편 기준의 개수 검사는 새 코퍼스 규모에 맞게 갱신한다.

읽기 문서는 공개 학습 자료이고 사용자 작문은 로컬 개인 기록이다. 같은 SQLite를 사용하지만 테이블과 검색 도구를 분리한다. 원문·카테고리·출처가 함께 반환되므로 링크만 기억하는 방식이 아니다. RSS 자동 갱신은 아래 후보 수집 계층에서 수행하며, 학습 글은 사용자가 선택한 기사만 생성한다.


## RSS 후보와 생성 자료

후보는 `article_candidates`에, 수집 상태는 `feed_state`에 저장한다. 2026-12-07 첫 수집에서 7개 피드의 213개 항목을 URL 기준으로 합쳐 209개 후보를 저장했다. 무료 RSS는 다음 공식 안내에서 확인했다.

- [Smithsonian RSS](https://www.smithsonianmag.com/rss/): 여러 분야의 이야기.
- [ScienceDaily Newsfeeds](https://www.sciencedaily.com/newsfeeds.htm): Psychology와 Offbeat.
- [The Guardian feeds](https://www.theguardian.com/help/feeds): Travel과 Food.
- [NASA RSS](https://www.nasa.gov/rss-feeds/): 우주·과학.
- [Ars Technica feeds](https://arstechnica.com/rss-feeds/): 기술.

서버와 앱이 켜져 있을 때 6시간 캐시를 확인하고 갱신한다. ETag/Last-Modified로 불필요한 다운로드를 줄이며, 실패한 출처의 기존 자료는 남긴다. 원본 요약의 품질이나 본문 접근 가능 여부는 출처마다 다르다. 탐색 메뉴가 섞인 요약은 생략하며 기존 캐시에도 이 정리를 적용한다.

선택 시 본문을 확인한 다음 쉬운 약 120단어 또는 일반 약 160단어 학습용 영어 글, 회상→의견→경험→다음 행동의 네 질문, 표현 세 가지를 만든다. 접근할 수 없는 본문은 생성하지 않는다. 생성 결과는 출처 URL, 발행/확인 날짜, 본문 해시, 모델, 생성 시각과 함께 `reading_articles`에 저장한다. `article-rss-<candidate-id>-<difficulty>` ID를 쓰며 같은 기사·난도는 재사용한다. 해당 글에 어려움 피드백이 있으면 쉬운 난도를 사용한다.

일반 RSS 후보 전체에 임베딩을 만들지 않는다. 선택한 학습 글만 기존 읽기 RAG의 색인 대상이 된다. 생성 시 저장하고, 다음 코치 평가 또는 `npm run index:readings`에서 색인을 채운다. 브라우저는 동적 카탈로그를 함께 보관해 새 자료로 쓴 초안도 복원할 수 있다.
