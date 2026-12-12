#!/usr/bin/env bash
# `bash scripts/fake-media-build.sh`: `vite build --mode fake-media`, the build Seam 1, Seam 2,
# `pnpm capture` and `pnpm perf` run on, unless `dist/` already holds one made from the same
# files. Each of those commands starts with it, so a check run again on unchanged code skips
# the build.
#
# What a build was made from is kept beside it, in both `dist/client/` and `dist/graeae/`:
# every file git does not ignore, outside the tests, scripts and docs, with the env files Vite
# reads, the installed packages (`node_modules/.pnpm/lock.yaml`, which pnpm rewrites at every
# install) and the stamp the build puts in every log line (`git describe --dirty`). Every build
# empties both folders, a production one included, so a build of anything else, or one that did
# not finish, leaves no match and this builds again. It also builds when `vite preview` would
# not serve `dist/`: every build points `.wrangler/deploy/config.json` at its output, so one with
# `--outDir` elsewhere moves preview there. Outside a git checkout it always builds.
#
# The key does not see hand edits inside `node_modules`, variables in the environment that
# change the build (`NODE_ENV`, `VITE_*`, `CLOUDFLARE_ENV`), or files a global gitignore hides.
# After changing one of those, `rm -rf dist` before the next check.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
# Only in a checkout of its own: a copy inside another repository may be ignored by it.
[ "$(git rev-parse --show-toplevel 2>/dev/null)" = "$(pwd -P)" ] || exec pnpm exec vite build --mode fake-media
made=(dist/client/.fake-media-inputs dist/graeae/.fake-media-inputs)
preview=.wrangler/deploy/config.json

inputs() {
  echo fake-media
  git describe --always --dirty
  git ls-files -z --cached --others --exclude-standard --deduplicate |
    grep -z -v -E '^(test|scripts|docs|\.scratch|\.impeccable|\.githooks)/|\.md$' |
    xargs -0 sha256sum 2>&1 || true
  for file in .env .env.* .dev.vars*; do if [ -f "$file" ]; then sha256sum "$file"; fi; done
  # Without pnpm's record of what it installed, a key that matches nothing stored.
  cat node_modules/.pnpm/lock.yaml 2>/dev/null || echo "no install record: $$ $(date +%s%N)"
}

key=$(inputs | sha256sum | cut -c1-64)
built() {
  grep -qF '"configPath":"../../dist/graeae/wrangler.json"' "$preview" 2>/dev/null || return 1
  for file in "${made[@]}"; do
    if [ ! -f "$file" ] || [ "$(cat "$file")" != "$key" ]; then return 1; fi
  done
}
if built; then
  echo "fake-media build: dist/ is already built from these files"
  exit 0
fi
pnpm exec vite build --mode fake-media
for file in "${made[@]}"; do echo "$key" >"$file"; done
