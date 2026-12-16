# 우리집 한끼 (Codex)

오늘 한끼(TD-01)의 추천 사진을 만들거나 바꾸거나 검수할 때는 [오늘 한끼 사진 규약](PHOTO_GUIDE.md)을 먼저 읽는다. Claude와 함께 쓰는 원본이다. 기준과 생성 문구를 바꿀 때도 그 파일을 고친다.

이 폴더의 `CLAUDE.md`를 공통 작업 규칙으로 따른다. 특히 `TASKS.md`에 정한 단계는 사용자에게 매번 재확인하지 않고, 승인된 범위에서 다음 실행 가능한 단계로 이어간다.

시안을 앱에 적용할 때마다 [개발 계획](PLAN.md#frontend)에 따라 [Stitch](https://stitch.google.com/projects/747046202736251583)에도 동기화하고 화면 링크와 검증 결과를 칸반에 기록한다.

## 우리집 한끼 배포

- 개발기나 미리보기 요청은 [로컬 실행](../../.agents/skills/hankki-deploy-dev/SKILL.md)으로 처리한다. 4197에서 로그인 없이 예시 가족으로 확인한다.
- 운영 반영을 명시했을 때만 [운영 배포](../../.agents/skills/hankki-deploy-prod/SKILL.md)와 [배포 가이드](DEPLOY.md#요청할-때만-배포하기)에 따라 로컬 검수본을 our-table에 배포한다. 커밋과 푸시는 배포와 구분한다.
