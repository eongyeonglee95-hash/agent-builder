#!/usr/bin/env bash
# 우리집 한끼 올리기: 커밋된 것만 깨끗한 복사본에서 Fly.io로 올리고, 실제 주소의 캐시 이름으로 확인한다.
# 쓰는 법: dev_agents/cooking/scripts/deploy.sh   (어느 폴더에서 실행해도 됨)
set -euo pipefail
ROOT=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
cd "$ROOT"
git push -q origin main 2>/dev/null && echo "GitHub에 올렸어요." || echo "GitHub 푸시는 건너뛰었어요."
want=$(git show HEAD:dev_agents/cooking/mobile/sw.js | head -1 | sed -E "s/.*'(.*)'.*/\1/")
tmp=$(mktemp -d)/deploy
git worktree add -q --detach "$tmp" HEAD
trap 'git -C "$ROOT" worktree remove --force "$tmp" >/dev/null 2>&1 || true' EXIT
echo "올리는 중: $(git log --oneline -1 HEAD)"
(cd "$tmp/dev_agents/cooking" && fly deploy --ha=false 2>&1 | grep -E "deployed|Error|error" || true)
live=$(curl -s https://our-table.fly.dev/sw.js | head -1 | sed -E "s/.*'(.*)'.*/\1/")
if [ "$live" = "$want" ]; then echo "올라갔어요: $live"; else echo "확인 필요: 실제 주소 $live, 기대 $want"; exit 1; fi
