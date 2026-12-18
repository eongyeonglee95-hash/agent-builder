# 지난 식사 메모에 물어보기

`POST /api/meal-memory`는 “애가 맵다고 했던 닭 요리, 다음엔 어떻게 하기로 했더라?”처럼 요리 이름을 잊은 질문을 받는다. 가족이 저장한 식사 날짜, 요리 이름, 메모 원문과 해당 식사 기록 링크를 돌려준다. 냉장고·양념 찬장·가족 설정과 직접 저장한 레시피도 조회한다. 추천하기 전에 제외 재료, 부족한 재료와 등록된 기한을 검사한다. 성분이 불분명한 제품은 직접 확인할 항목으로 표시한다.

## 이 맥에서 실행하기

테스트한 조합은 Apple Silicon, MLX LM 0.32.2와 Qwen3-4B-Instruct-2507 4비트다. 첫 실행 때 공개 모델을 다운로드한다. 아래 개발 설정에서는 질문과 가족 메모를 이 맥의 모델에만 보낸다. [MLX LM](https://github.com/ml-explore/mlx-lm) · [모델 카드](https://huggingface.co/mlx-community/Qwen3-4B-Instruct-2507-4bit)

```sh
uvx --from mlx-lm==0.32.2 mlx_lm.server --model mlx-community/Qwen3-4B-Instruct-2507-4bit --host 127.0.0.1 --port 4327
```

예시 질문을 바로 시험하려면 별도 터미널의 요리 프로젝트 폴더에서 개발기를 켜고 [식사 기록에 물어보기](http://127.0.0.1:4197/meal-memory)를 연다. 12월 15일 기준의 가상 가족을 메모리 DB에 넣는다. 기존 개발기 홈과 브라우저의 가족 기록은 별도로 동작한다.

```sh
MEAL_MEMORY_MODEL_PORT=4327 node prototypes/hankki/preview.mjs --stitch --meal-memory
```

실제 서버의 API를 임시 DB로 시험하려면 아래와 같이 별도 포트에 띄운다. 이 예시는 별도 폴더에 새 가족 DB를 만든다. 답을 확인하려면 이 주소에서 예시 식사 기록을 먼저 저장한다.

```sh
HOST=127.0.0.1 PORT=4328 SYNC=on DATA_DIR=.data/memory-demo MEAL_MEMORY_MODEL_PORT=4327 node server.mjs
```

```sh
curl -sS http://127.0.0.1:4328/api/meal-memory \
  -H 'Content-Type: application/json' \
  --data '{"question":"애가 맵다고 했던 닭 요리, 다음엔 어떻게 하기로 했더라?"}'
```

응답의 `status`는 `found`(기록 찾음), `partial`(자료가 일부뿐), `missing`(해당 기록 없음), `scope`(다른 자료 필요) 중 하나다. `answer`는 바로 보여 줄 수 있는 답이고 `sources`에는 선택한 식사 기록의 ID, 날짜, 요리, 인용한 필드와 앱의 `#entry?id=…` 링크가 들어 있다. 가족 암호가 있는 서버에서는 기존 가족 로그인 쿠키가 필요하다. 공유 저장소와 `MEAL_MEMORY_MODEL_PORT`를 켜야 기능이 동작한다.

## 기록을 찾는 방식

1. 한 가족 서버의 최신 SQLite `entries`를 읽는다. 요리 이름, 날짜, 조리 메모, 맛과 식감, 가족별 메모를 대상으로 삼는다. 모델 입력으로는 선택한 필드만 보낸다. 사진·가족 암호는 입력에서 빠진다. 이 서비스는 하나의 가족 서버에 연결된 DB 한 개를 사용한다.
2. 한국 시각의 날짜 범위와 질문에 명시된 요리명을 확인한다. 한국어 음절 쌍, 요리 이름, 맵다·매워했다 같은 표현의 겹침으로 후보를 최대 다섯 건 고른다. 기간별 횟수와 날짜별 목록은 DB 기록에서 직접 센다.
3. 로컬 모델이 고른 번호를 실제 후보와 대조하고, 날짜와 원문은 서버에서 붙인다. 원문을 인용해 “다음에 바꾸자”는 계획과 “이미 바꿨다”는 결과를 구분한다.
4. 냉장고·레시피·가족 설정 질문은 네 종류의 저장 자료를 SQLite에서 한 번에 읽는다. 앱과 같은 재료·가족 설정 규칙으로 후보를 걸러낸 뒤 근거가 된 자료를 조합하고, 과거 반응을 묻는 경우 그 요리의 최근 식사 메모를 함께 반환한다. 재료명 일치는 분량이나 제품 성분까지 보증하지 않는다.
5. 답변 도중 메모가 바뀌면 409를 반환하므로 새 기록으로 다시 물을 수 있다. 모델 사용 중은 429, 연결 또는 응답 형식 오류는 502, 설정되지 않은 서버는 503이다. 운영 추론 연결과 기능을 끄는 방법은 [배포 가이드](../DEPLOY.md#meal-memory-prod)를 따른다.

## 검증하기

```sh
node --test scripts/test-meal-memory.mjs
node scripts/eval-meal-memory.mjs --search-only
MEAL_MEMORY_MODEL_PORT=4327 node scripts/eval-meal-memory.mjs
```

평가기는 임시 SQLite DB 두 개에 가상 가족을 따로 넣고, 각 질문에서 모델에 전달한 후보와 DB에서 직접 찾은 근거, 답, 시간(ms)을 한 줄의 JSON으로 출력한다. 시험 질문 04번 직전에는 메모를 바꾸고, 05번 직전에는 지운다. 평가에 쓴 모델은 위 모델 카드의 리비전 `50d427756c6b1b2fe0c0a10f67fbda1fc8e82c1b`이다. [30문제 채점표](rag-questions.md) · [실제 답과 근거](meal-memory-evaluation.md)
