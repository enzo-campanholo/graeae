#!/usr/bin/env bash
# `bash scripts/test.sh`: the whole of `pnpm test`, which package.json runs under heavy.sh. When
# every test passes and no file changed meanwhile, it keeps what they passed on.
# `bash scripts/test.sh --passed`: whether these same files have already passed here, for the
# pre-push hook, which runs right after an agent's own `pnpm test` more often than not.
#
# What they passed on: every file git does not ignore but Markdown, the docs and the tickets
# (which the hook does not test either), the env files, the installed packages, Node and
# Chromium. `pnpm test` itself always runs everything.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
passed=node_modules/.cache/graeae/tests-passed

inputs() {
  node --version
  echo "chromium ${GRAEAE_CHROMIUM:-}"
  # Without a list of the files, a key that matches nothing stored.
  git ls-files --cached --others --exclude-standard --deduplicate >/dev/null 2>&1 || echo "no file list: $$ $(date +%s%N)"
  git ls-files -z --cached --others --exclude-standard --deduplicate |
    grep -z -v -E '^(docs|\.scratch)/|\.md$' |
    # Git lists untracked files first, and a commit makes them tracked.
    sort -z |
    xargs -0 sha256sum 2>&1 || true
  for file in .env .env.* .dev.vars*; do if [ -f "$file" ]; then sha256sum "$file"; fi; done
  # Without pnpm's record of what it installed, a key that matches nothing stored.
  cat node_modules/.pnpm/lock.yaml 2>/dev/null || echo "no install record: $$ $(date +%s%N)"
}
key() { inputs | sha256sum | cut -c1-64; }

if [ "${1:-}" = --passed ]; then
  [ -f "$passed" ] && [ "$(cat "$passed")" = "$(key)" ]
  exit
fi

before=$(key)
bash scripts/fake-media-build.sh
vitest run
playwright test "$@"
# Arguments may pick out some of the journeys, and a file edited meanwhile may not be what ran.
if [ $# -eq 0 ] && [ "$(key)" = "$before" ]; then
  mkdir -p "$(dirname "$passed")"
  echo "$before" >"$passed"
fi
