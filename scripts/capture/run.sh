#!/usr/bin/env bash
# `pnpm capture`'s Playwright part. Run whole, it goes in two passes, the samples' dev server
# (about 0.8 GB) for the first three projects and the journeys' preview server for the last,
# so the idle dev server is not held through the journey, whose six browsers take the rest
# of an agent's memory cap. With arguments (`--project journeys`, `-g <name>`) it is one
# plain run of them. The contact sheet is written after each pass, and the duplicate check
# runs on the shots taken since the first pass began (`GRAEAE_CAPTURE_SINCE`), so the last
# pass checks both. Both passes always run, and either failing fails the capture. The
# GRAEAE_CAPTURE* variables reach both passes as they are.
set -uo pipefail
config=scripts/capture/capture.config.ts
if [ $# -gt 0 ]; then exec playwright test -c "$config" "$@"; fi
GRAEAE_CAPTURE_SINCE=$(date +%s)
export GRAEAE_CAPTURE_SINCE
status=0
playwright test -c "$config" --project samples --project primitives --project marks --project bar || status=1
playwright test -c "$config" --project journeys --project bar-journeys || status=1
exit $status
