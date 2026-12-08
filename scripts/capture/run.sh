#!/usr/bin/env bash
# `pnpm capture`'s Playwright part. Run whole, it goes in three passes: the samples' dev
# server (about 0.8 GB) for the projects that read samples, then the journeys' preview
# server for the journeys, then a fresh one for the bar's journeys, so the idle dev server
# is not held through a journey, whose six browsers take the rest of an agent's memory cap,
# and the bar's journeys start on an empty instance (the journeys leave the month's budget
# spent and a second room). With arguments (`--project journeys`, `-g <name>`) it is one
# plain run of them. The contact sheet is written after each pass, and the duplicate check
# runs on the shots taken since the first pass began (`GRAEAE_CAPTURE_SINCE`), so the last
# pass checks them all. Every pass always runs, and any failing fails the capture. The
# GRAEAE_CAPTURE* variables reach every pass as they are.
set -uo pipefail
config=scripts/capture/capture.config.ts
if [ $# -gt 0 ]; then exec playwright test -c "$config" "$@"; fi
GRAEAE_CAPTURE_SINCE=$(date +%s)
export GRAEAE_CAPTURE_SINCE
status=0
playwright test -c "$config" --project samples --project primitives --project marks --project bar || status=1
playwright test -c "$config" --project journeys || status=1
playwright test -c "$config" --project bar-journeys || status=1
exit $status
