#!/usr/bin/env bash
# `bash scripts/fake-media-build.sh`: `vite build --mode fake-media`, the build Seam 1, Seam 2,
# `pnpm capture` and `pnpm perf` run on, unless `dist/` already holds one made from the same
# files. Each of those commands starts with it, so a check run again on unchanged code skips
# the build.
#
# What a build was made from is kept beside it, in both `dist/client/` and `dist/graeae/`:
# every file git does not ignore, outside the tests, scripts and docs, with the env files Vite
# reads, the installed packages and the stamp the build puts in every log line
# (`git describe --dirty`). Every build empties both folders, a production one included, so a
# build of anything else, or one that did not finish, leaves no match and this builds again.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
made=(dist/client/.fake-media-inputs dist/graeae/.fake-media-inputs)

inputs() {
  echo fake-media
  git describe --always --dirty
  git ls-files -z --cached --others --exclude-standard --deduplicate |
    grep -z -v -E '^(test|scripts|docs|\.scratch|\.impeccable|\.githooks)/|\.md$' |
    xargs -0 sha256sum 2>&1 || true
  for file in .env .env.* .dev.vars*; do if [ -f "$file" ]; then sha256sum "$file"; fi; done
  cat node_modules/.modules.yaml 2>/dev/null || true
}

key=$(inputs | sha256sum | cut -c1-64)
built() {
  for file in "${made[@]}"; do
    if [ ! -f "$file" ] || [ "$(cat "$file")" != "$key" ]; then return 1; fi
  done
}
if built; then
  echo "fake-media build: dist/ is already built from these files"
  exit 0
fi
vite build --mode fake-media
for file in "${made[@]}"; do echo "$key" >"$file"; done
