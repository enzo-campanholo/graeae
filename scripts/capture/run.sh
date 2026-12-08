#!/usr/bin/env bash
# `pnpm capture`'s Playwright part. Run whole, it goes in two passes, the samples' dev server
# (about 0.8 GB) for the first three projects and the journeys' preview server for the last,
# so the idle dev server is not held through the journey, whose six browsers take the rest
# of an agent's memory cap. With arguments (`--project journeys`, `-g <name>`) it is one
# plain run of them. The contact sheet is written after each pass; the last has every shot.
set -euo pipefail
config=scripts/capture/capture.config.ts
if [ $# -gt 0 ]; then exec playwright test -c "$config" "$@"; fi
playwright test -c "$config" --project samples --project primitives --project marks
exec playwright test -c "$config" --project journeys
