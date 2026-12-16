---
name: hankki-deploy-prod
description: 우리집 한끼의 운영 반영을 명시적으로 요청하면 로컬에서 검수한 버전을 main에 반영하고 Fly.io our-table에 배포한다. 로컬 실행, 커밋·푸시만 요청한 경우와 배포에 대한 질문은 제외한다.
---

# 우리집 한끼 운영 배포

1. 실제 운영 배포 요청일 때만 진행한다. 현재 저장소의 `dev_agents/cooking`에서 `AGENTS.md`, `TASKS.md`, `DEPLOY.md`와 변경 내역을 확인한다. 원격 개발 앱이나 특정 개발 브랜치에 의존하지 않는다.
2. 요청한 코드가 담긴 전체 커밋을 `reviewed`로 고정하고 그 버전을 로컬에서 검수한다. 작업 폴더에 다른 수정이 있으면 해당 커밋으로 별도 작업 폴더를 만든다. 예시 가족과 임시 DB를 쓰고 변경 범위에 맞는 검사를 실행한다.
3. 원격 main을 갱신하고 배포 후보와 비교한다. 다른 프로젝트나 미승인 작업이 섞이면 원격 main 기반 별도 작업 폴더에서 필요한 커밋만 반영한다. 실행 파일이 달라지면 그 후보를 로컬에서 다시 검수한다. 다른 세션의 작업 폴더를 초기화하거나 강제 푸시하지 않는다.
4. 운영 앱 our-table의 현재 릴리스와 복구 이미지, 도쿄 머신과 hankki_data 볼륨, 가족 암호 등록을 확인한다. 배포 도구가 plan·deploy·verify를 구분하는지 확인하고 `bash scripts/deploy.sh plan main "$sha" "$reviewed"`로 운영 후보와 검수본을 대조한다. 일치하면 필요할 때만 `git push origin "${sha}:refs/heads/main"`을 실행한다.
5. 이미 같은 버전이면 `bash scripts/deploy.sh verify main "$sha"`로 확인한다. 새 버전은 `bash scripts/deploy.sh deploy main "$sha" "$reviewed"`로 한 번 배포한다. 오류 시 실제 릴리스와 상태를 확인하고 필요한 단계만 재시도한다. 운영 가족 데이터를 사용하지 않고 배포 주소를 검수해 실제 SHA와 결과를 카드와 DEPLOY.md에 남긴다.
