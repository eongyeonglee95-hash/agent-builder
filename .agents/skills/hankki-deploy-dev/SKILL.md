---
name: hankki-deploy-dev
description: 우리집 한끼의 로컬 미리보기 실행과 확인. “개발기에 올려줘”, “개발 배포해줘”, “로컬에 띄워줘”는 이 Mac에서 로그인 없이 최신 작업을 보는 요청이다. 운영 반영에는 hankki-deploy-prod를 쓴다.
---

# 우리집 한끼 로컬 미리보기

1. 현재 작업 중인 저장소의 `dev_agents/cooking`에서 `AGENTS.md`와 `TASKS.md`를 확인한다. 브랜치를 바꾸거나 Fly 개발 앱을 만들지 않는다.
2. `node prototypes/hankki/preview.mjs --stitch`로 [오늘 한끼](http://127.0.0.1:4197/#home)를 연다. 같은 폴더에서 이미 실행 중이면 재사용한다. 다른 작업이 포트를 사용하면 빈 포트를 `PORT`로 지정하고 실제 주소를 알린다. 예시 데이터는 브라우저에만 저장한다. 기존 사용자 기록은 지우지 않는다.
3. `/api/config`의 공유 설정이 꺼져 있는지와 변경한 화면을 확인한다. 로컬 실행만으로 Git 푸시나 운영 배포를 하지 않는다.
