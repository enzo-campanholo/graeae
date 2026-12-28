#!/usr/bin/env bash
# `bash scripts/test-part.sh <part> [args…]`: one part of what `pnpm test` runs, for a GitHub
# runner of its own (.github/workflows/tests.yml). The parts together are the whole suite, and
# `rest` is every Playwright test no other part names, so a new file or project always runs. Extra
# args go to the part's own command (`--list` prints its journeys).
#
# The long files are named here, to make the parts take about as long as each other.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
part=${1:?which part}
shift

second="phone|dino|leaderboard"
stage="stage|viewport|replacing|screen|controls|watching"

# One at a time, in the order of the config's projects. Playwright matches a file argument against
# the path, and --grep-invert against "<project> <file> <test>".
playwright() { pnpm exec playwright test --no-deps --workers=1 "$@"; }

[[ " $* " == *" --list "* ]] || bash scripts/fake-media-build.sh
case "$part" in
  worker) pnpm exec vitest run "$@" ;;
  media) pnpm exec playwright test --no-deps --project="media client" --project="deploy folder" "$@" ;;
  dropped | gone) playwright "browser/$part\.spec\.ts" "$@" ;;
  second) playwright "browser/($second)\.spec\.ts" "$@" ;;
  stage) playwright "browser/($stage)\.spec\.ts" "$@" ;;
  rest) playwright --grep-invert "^ ?(media client |deploy folder |[a-z, ]+ (dropped|gone|$second|$stage)\.spec\.ts )" "$@" ;;
  *) echo "test-part.sh: no part called $part" >&2; exit 2 ;;
esac
