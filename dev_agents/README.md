# 공통 개발 환경

`dev_agents/.env.local`은 서버 전용 공통 자격 증명을 보관한다. 이 파일은 Git에서 제외되며 키를 프런트엔드 번들에 넣지 않는다.

각 에이전트 폴더 안에서 공통 환경을 적용해 명령을 실행할 수 있다.

```sh
node ../with-env.mjs <실행 명령> [인자...]
```

Node 서버는 `import { agentEnvironment } from '../with-env.mjs'`를 사용해 환경 객체를 읽을 수도 있다. 우선순위는 실행 환경 > 해당 에이전트 `.env.local` > 해당 에이전트 `.env` > 공통 `.env.local`이다. 기존 프로젝트의 실행 방식은 자동으로 변경되지 않는다.

2026-12-07: 사용자 요청으로 `retire-together/.env`의 `OPENAI_API_KEY`만 공통 위치에 복사했다. 원래 파일은 유지했다. 향후 키를 교체할 때 두 위치를 함께 확인한다.
