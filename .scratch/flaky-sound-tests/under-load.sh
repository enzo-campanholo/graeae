#!/usr/bin/env bash
# `bash .scratch/flaky-sound-tests/under-load.sh <n> '<command>'`: runs the command while n
# processes spin, and ends them however it ends (each also ends itself after 15 minutes).
# Run it inside scripts/heavy.sh, so it never loads another checkout's browser run.
set -uo pipefail
pids=
trap 'kill -9 $pids 2>/dev/null' EXIT
trap 'exit 130' INT TERM HUP
echo "load before: $(cat /proc/loadavg)"
for _ in $(seq 1 "$1"); do timeout --foreground -s KILL 900 bash -c 'while :; do :; done' & pids="$pids $!"; done
bash -c "$2"
status=$?
echo "load after: $(cat /proc/loadavg)"
for pid in $pids; do pkill -9 -P "$pid"; done
exit $status
