---
name: hankki-deploy-prod
description: 우리집 한끼에서 “운영배포해줘”, “운영 배포해 줘”, “검수한 버전 실서비스에 올려줘”처럼 운영 반영을 명시하면 검수한 dev-qa 버전을 main에 반영하고 Fly.io our-table에 배포한다. 개발 배포, 단순 병합·푸시, 질문, 예시, 다른 프로젝트에는 쓰지 않는다.
---

# 우리집 한끼 운영 배포

1. 사용자가 실제로 우리집 한끼 운영 배포를 요청한 경우에만 실행한다. 질문이나 스킬 사용 예시는 실행 지시가 아니다. `git worktree list`에서 dev-qa 작업 폴더를 찾는다. 없으면 원격 dev-qa에서 별도 작업 폴더를 만든다. 그 안의 `dev_agents/cooking`에서 `AGENTS.md`, `TASKS.md`, `DEPLOY.md`의 요청 배포 절차를 확인한다. 기존 main의 예전 deploy.sh는 실행하지 않는다.
2. 원격 main과 dev-qa를 갱신한다. 개발 서버의 `/hankki-release.txt`와 검수 기록을 대조해 요청한 전체 커밋을 `qa`로 고정한다. `bash scripts/deploy.sh verify dev-qa "$qa"`로 확인한다. 아직 개발 배포가 없거나 대상이 모호하면 그 사실을 알리고 대상부터 확정한다. 개발 서버를 임의로 만들거나 최신 브랜치 끝으로 대체하지 않는다.
3. DEPLOY.md에 따라 실제 운영 앱·볼륨·암호와 현재 버전, 복구 경로를 확인한다. 원격 main 기준으로 별도 임시 Git 작업 폴더를 만들고 두 브랜치의 커밋과 파일 차이를 확인한다. 요청된 범위만 있으면 검수한 SHA까지만 병합한다. 이미 반영된 경우 병합은 생략한다. 다른 프로젝트나 미승인 작업이 섞이면 필요한 커밋만 선별한다. 원본 작업 폴더를 전환·초기화하거나 강제 푸시하지 않는다.
4. 병합 결과의 관련 검사를 실행하고 `sha`에 병합 결과 전체 SHA를 담는다. dev-qa의 배포 도구에서 `bash scripts/deploy.sh plan main "$sha" "$qa"`로 검수본과 실행 파일이 일치하는지 확인한다. 차이가 있으면 main에 푸시하지 않고 차이를 보고한다. 같으면 필요할 때만 `git push origin "${sha}:refs/heads/main"`을 실행한다.
5. `bash scripts/deploy.sh deploy main "$sha" "$qa"`로 운영에 한 번 배포한다. 이미 같은 버전이 정상이라면 `bash scripts/deploy.sh verify main "$sha"`만 실행한다. 배포 오류 시 실제 서비스와 릴리스부터 확인한다. 단순 푸시 성공이나 이전 앱의 정상 응답을 새 버전 성공으로 처리하지 않는다.
6. 운영에서는 테스트로 가족 데이터를 쓰지 않는다. 변경한 화면을 검수하고 버전·결과를 카드와 DEPLOY.md에 남긴다. GitHub 반영과 실제 운영 반영, 미확인 범위를 나눠 운영 링크와 함께 보고한다. 도중에 브랜치가 바뀌면 실제 배포 SHA와 원격 최신 SHA를 구분한다.
