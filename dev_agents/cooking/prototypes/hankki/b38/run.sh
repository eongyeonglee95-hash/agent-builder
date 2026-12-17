#!/usr/bin/env bash
# B-38 UI and recommendation fixtures must run with the same version of mobile/.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
cd "$here/../../.."
revision=d16c14a9aa661b30e74beee80cda8bab7138b8f3
dir=$(mktemp -d "${TMPDIR:-/tmp}/hankki-b38.XXXXXX")
trap 'rm -rf "$dir"' EXIT
git archive "$revision" -- mobile verify-recommendations.cjs | tar -xf - -C "$dir"
mkdir -p "$dir/prototypes/hankki"
cp "$here/kitchen-preview.mjs" "$dir/prototypes/hankki/"
cp "$here/verify-seasonal-home.cjs" "$dir/"
export PLAYWRIGHT_MODULE="${PLAYWRIGHT_MODULE:-$PWD/../retire-together/web/node_modules/@playwright/test}"
cd "$dir"
case "${1:-test}" in
  test) node verify-recommendations.cjs --unit && node verify-seasonal-home.cjs ;;
  serve) node prototypes/hankki/kitchen-preview.mjs ;;
  browser) node verify-seasonal-home.cjs --browser ;;
  *) echo 'usage: bash run.sh [test|serve|browser]' >&2; exit 2 ;;
esac
