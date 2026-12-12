#!/usr/bin/env bash
# `bash scripts/shell.sh '<command>'`: runs a command in shell.nix's environment, as
# `nix-shell --run '<command>'` does, without evaluating shell.nix each time. nix-shell
# spends a second or two and about 280 MB on that at every start; this reads a copy of
# the environment `nix print-dev-env` wrote once, in a few milliseconds.
#
# The copy is kept in ~/.cache/graeae/shell/, shared by every checkout and worktree, and
# keyed on shell.nix and the nixpkgs `<nixpkgs>` resolves to, so changing either makes a
# new one on the next run. It is written from that folder, so the paths it holds (`out`,
# `NIX_LDFLAGS`) name the folder, not the checkout that wrote it. Beside it, its profile
# is a GC root: the Node, pnpm and Chromium the copy names stay in the store until the
# copy is deleted.
#
# The key does not see nixpkgs config or overlays (~/.config/nixpkgs/, NIXPKGS_ALLOW_*)
# or edits inside a nixpkgs checkout that `<nixpkgs>` points at. After changing those, or
# to let the store collect the copies older nixpkgs left (one Node and Chromium each),
# clear it: `rm -rf ~/.cache/graeae/shell`, then `nix-collect-garbage` if you want the space.
set -euo pipefail
if [ $# -ne 1 ]; then
  echo "usage: bash scripts/shell.sh '<command>'" >&2
  exit 2
fi
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
nixpkgs=$(readlink -f "$(nix-instantiate --find-file nixpkgs)")
# v2: written from the cache folder (v1 named the checkout that wrote it).
key=$({ echo v2; cat "$root/shell.nix"; echo "$nixpkgs"; } | sha256sum | cut -c1-16)
dir=${XDG_CACHE_HOME:-$HOME/.cache}/graeae/shell
env=$dir/$key.sh
if [ ! -s "$env" ]; then
  mkdir -p "$dir"
  # One writer at a time; a second waits, then finds the copy made. Where there is no
  # flock (macOS), two may write it at once; each moves a whole copy into place.
  if command -v flock >/dev/null; then
    exec {lock}>>"$dir/.lock"
    flock "$lock"
  fi
  if [ ! -s "$env" ]; then
    if ! (cd "$dir" && nix --extra-experimental-features nix-command print-dev-env \
      --profile "$dir/$key-profile" -f "$root/shell.nix" >"$env.$$"); then
      rm -f "$env.$$"
      exit 1
    fi
    mv "$env.$$" "$env"
  fi
  # Let go of the lock before the command runs, so what it starts does not hold it.
  if [ -n "${lock:-}" ]; then exec {lock}>&-; fi
fi
# As in nix-shell, the environment makes a temporary directory (TMPDIR); it goes when
# the command ends. The command runs in a subshell, so one that ends in `exec` still
# leaves the cleanup to run.
exec bash -c 'source "$1"; trap '\''rm -rf "$NIX_BUILD_TOP"'\'' EXIT; (eval "$2")' shell "$env" "$1"
