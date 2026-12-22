#!/usr/bin/env bash
# `bash scripts/check-public.sh`: this repo is public, so it fails when a line staged for commit
# holds a personal detail: this machine's home directory, a Windows user folder, a link to a
# private claude.ai artifact, or a term from the owner's own list. The list (friends' names, the
# workers.dev subdomain) is `.git/info/public-denylist`, one plain term a line, matched as whole
# words in any case; git never commits it and every worktree shares it. Prints
# `<file>:<line>: <text>` for each. The pre-commit hook runs it.
set -euo pipefail

added=$(git -c core.quotePath=false diff --cached -U0 --no-color --no-ext-diff --diff-filter=ACMR |
  awk '/^\+\+\+ b\// { file = substr($0, 7); sub(/\t$/, "", file); next }
       /^@@/ { split($3, at, /[+,]/); line = at[2]; next }
       /^\+/ { print file ":" line++ ": " substr($0, 2) }')

terms=$(grep -v '^[[:space:]]*$' "$(git rev-parse --git-path info/public-denylist)" 2>/dev/null || true)
found=$({
  grep -F -e "$HOME/" <<<"$added" || true
  [ -z "$terms" ] || grep -iwF -e "$terms" <<<"$added" || true
  grep -E -e '[\\/]Users[\\/]+[A-Za-z0-9]' -e 'claude\.ai/(code/)?artifact/' <<<"$added" || true
} | sort -u)
[ -z "$found" ] && exit 0

printf '%s\n' "$found" >&2
echo "check-public.sh: these staged lines hold personal details, and this repo is public. Reword them." >&2
exit 1
