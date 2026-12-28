#!/usr/bin/env bash
# `bash scripts/test.sh`: the whole of `pnpm test`, which package.json runs under heavy.sh. Args go
# to Playwright. GitHub runs the same tests in parts (scripts/test-part.sh).
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
bash scripts/fake-media-build.sh
vitest run
playwright test "$@"
