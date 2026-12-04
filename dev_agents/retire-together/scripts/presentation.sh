#!/bin/zsh
set -e
cd "${0:A:h}/.."
if lsof -iTCP:8811 -sTCP:LISTEN -t >/dev/null 2>&1; then
  echo '8811 포트가 사용 중입니다. 시연 서버인지 확인하세요: http://127.0.0.1:8811/?presentation=1#property'
  exit 0
fi
npm --prefix web run build
exec .venv/bin/python scripts/presentation.py
