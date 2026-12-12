#!/usr/bin/env bash
# `bash scripts/shell.sh '<command>'`: runs a command in shell.nix's environment, as
# `nix-shell --run '<command>'` does, without evaluating shell.nix each time. nix-shell
# spends a second or two and about 280 MB on that at every start; this reads a copy of
# the environment `nix print-dev-env` wrote once, in a few milliseconds.
#
# The copy is kept in ~/.cache/graeae/shell/, shared by every checkout and worktree, and
# keyed on shell.nix and the nixpkgs `<nixpkgs>` resolves to, so changing either makes a
# new one on the next run. Beside it, its profile is a GC root: the Node, pnpm and
# Chromium the copy names stay in the store until the copy is deleted.
set -euo pipefail
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
nixpkgs=$(readlink -f "$(nix-instantiate --find-file nixpkgs)")
key=$({ cat "$root/shell.nix"; echo "$nixpkgs"; } | sha256sum | cut -c1-16)
dir=${XDG_CACHE_HOME:-$HOME/.cache}/graeae/shell
env=$dir/$key.sh
if [ ! -s "$env" ]; then
  mkdir -p "$dir"
  # One writer at a time; a second waits, then finds the copy made.
  exec {lock}>>"$dir/.lock"
  flock "$lock"
  if [ ! -s "$env" ]; then
    nix print-dev-env --profile "$dir/$key-profile" -f "$root/shell.nix" >"$env.$$"
    mv "$env.$$" "$env"
  fi
  exec {lock}>&-
fi
# As in nix-shell, the environment makes a temporary directory (TMPDIR); it goes when
# the command ends.
exec bash -c 'source "$1"; trap '\''rm -rf "$NIX_BUILD_TOP"'\'' EXIT; eval "$2"' shell "$env" "$1"
