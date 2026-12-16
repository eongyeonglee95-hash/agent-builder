#!/usr/bin/env bash
# Git 반영과 배포는 별개다. 대상·커밋을 생략하면 실행하지 않는다.
set -euo pipefail
cd "$(dirname "$0")/.."
exec python3 scripts/deploy.py "$@"
