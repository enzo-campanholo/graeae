#!/usr/bin/env bash
# `bash scripts/heavy.sh '<command>' [args…]`: runs a command that builds the app or drives
# browsers one at a time on this machine (7.5 GB of RAM), queueing behind whoever holds
# the lock. package.json runs test, test:browser, capture and perf through it. A command
# started by one that has its turn runs straight through, and one already inside the lock (a
# brief's own `flock` on the same file, or the pre-push hook under a locked `git push`) skips
# that lock alone. Where there is no flock (macOS), it runs unlocked. Extra args are appended to
# the command, as pnpm appends them to a script.
#
# Its memory is its own: agents share a small slice that systemd-oomd watches, and a run inside
# it can take its agent down. So the command runs in a scope under graeae-heavy.slice, limited to
# 3.5 GB, and first in line for the kernel's out-of-memory killer. Where no user manager can
# start a scope, it runs where it is.
#
# It then waits its turn with the other projects on this machine that take the same second lock
# (artifactory's `scripts/heavy`), so two such runs never add up. Always after its own lock, never
# before, so the two queues cannot wait for each other.
set -euo pipefail
runtime="${XDG_RUNTIME_DIR:-/tmp}"
lock="${GRAEAE_HEAVY_LOCK:-$runtime/graeae-heavy.lock}"
machine="${HEAVY_COMMANDS_LOCK:-$runtime/heavy-commands.lock}"
run() { if [ $# -eq 1 ]; then exec bash -c "$1"; else exec bash -c "$1 \"\$@\"" heavy "${@:2}"; fi; }

# The second pass: this repo's lock is ours, and this shell is in the scope.
if [ "${1:-}" = --locked ]; then
  shift
  exec 9>>"$machine"
  flock -n 9 || { echo "heavy.sh: waiting for another project's heavy command ($machine)" >&2; flock 9; }
  # The command does not get the open lock file, so nothing it leaves running can hold up the
  # other projects. A signal reaches it as part of its group, and this shell keeps the turn until
  # it has ended.
  trap : HUP INT TERM
  status=0
  (GRAEAE_HEAVY_TURN=1 run "$@") 9>&- || status=$?
  exit "$status"
fi

{ [ -z "${GRAEAE_HEAVY_TURN:-}" ] && command -v flock >/dev/null && [ -r /proc/locks ]; } || run "$@"
: >>"$lock"
inode=$(stat -c %i "$lock")
holders=$(awk -v i=":$inode\$" '$2 == "FLOCK" && $6 ~ i { print $5 }' /proc/locks)
take=(flock "$lock")
p=$$
while [ "$p" -gt 1 ]; do
  for h in $holders; do [ "$h" = "$p" ] && take=(env); done
  p=$(awk '/^PPid:/ { print $2 }' "/proc/$p/status")
done
[ "${take[0]}" = env ] || flock -n "$lock" true || echo "heavy.sh: waiting for $lock (held by PID ${holders:-?})" >&2
# systemd would otherwise fill in the command's own `$` words before bash sees them.
scope=(systemd-run --user --scope --quiet --collect --expand-environment=no)
if "${scope[@]}" true 2>/dev/null; then
  scope+=(--slice=graeae-heavy.slice -p MemoryMax=3500M)
  echo 1000 2>/dev/null >/proc/self/oom_score_adj || true
else
  scope=()
fi
exec "${take[@]}" "${scope[@]}" bash "$0" --locked "$@"
