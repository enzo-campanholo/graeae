# 72: `pnpm run deploy` fails on Windows with pnpm from corepack, and does not say why

Status: resolved

Blocked by: none

**What was seen (2026-12-23, `35bfd06`):** `scripts/deploy.mjs` run on Node's Windows build (24.22.3, win-x64) under Wine 11, with pnpm 12.9.0 set up by `corepack enable pnpm`, as the README's "Deploying" says. No real Windows machine was used.

| Situation | What the deployer gets |
|---|---|
| First deploy, all five values in `.secrets` | Exit 1. The script prints nothing; pnpm adds only `[ELIFECYCLE] Command failed with exit code 1.` [measured] |
| Update, no `.secrets` (the README's "Updating") | Exit 1 with `TypeError [ERR_INVALID_ARG_TYPE]: The "chunk" argument must be of type string… Received type number (NaN)` at `deploy.mjs:96`, which names neither pnpm nor the cause [measured] |

Both happen before anything is built or uploaded, so no instance is harmed. Linux does the same when `pnpm` is not on the `PATH` [measured]. The script has started pnpm this way since it was written (`8f3bae9`), so v0.1.0, v0.1.1 and v0.1.2 all have it [source].

**Why:** two faults in graeae's code.

1. **It starts `pnpm` by name, without a shell** (`deploy.mjs:90`, `:139`, `:140`). On Windows, Node then looks only for `pnpm`, `pnpm.com` and `pnpm.exe` ([libuv, `search_path`](https://github.com/nodejs/node/blob/v24.22.3/deps/uv/src/win/process.c#L289)) [source]. Corepack writes `pnpm` (a shell script), `pnpm.cmd` and `pnpm.ps1`, so the start fails with `ENOENT`, inside `pnpm run` too [measured]. A standalone `pnpm.exe` on the `PATH` is found [measured], so only some Windows deployers meet this.
2. **It drops the error.** When a program cannot start, `spawnSync` returns `status: null` and the reason in `error`. `run()` reads only `status` and exits 1. `secretsOnWorker()` writes `stdout + stderr`, which are both `null`, hence the `TypeError` [source].

`scripts/logs/pull.ts:128` (`pnpm logs` without `CLOUDFLARE_ACCOUNT_ID`) has the first fault. It uses `execFileSync`, which throws, so it at least names `ENOENT` [source].

## Agent Brief

**Category:** bug
**Summary:** The deploy script runs vite and wrangler with the Node it is itself running on, not through `pnpm`, and says so when a program cannot start.

**Current behavior:**
- `deploy.mjs` runs `pnpm exec vite build`, `pnpm exec wrangler deploy` and `pnpm exec wrangler secret list`, and `pull.ts` runs `pnpm exec wrangler whoami`. Each needs an executable called `pnpm` that Node can start directly.
- A program that cannot start ends the deploy with no message, or with an unrelated `TypeError`.

**Desired behavior:**
- All four calls start `process.execPath` with the path of the package's own script: resolve `<package>/package.json` from the repo (vite and wrangler both export it) and read its `bin`. Keep it in one helper that both files use.
- `run()`, `runEchoed()` and `secretsOnWorker()` each report a program that could not start: what was being run and the error's code, on stderr, then exit 1.
- What already works stays as it is: the arguments passed on, output shown as it comes, the exit status of a failed build or deploy, "not found" from `secret list` meaning a new Worker, and `--wait`.

**Not these ways:**
- `shell: true`: it finds `pnpm.cmd` [measured], but joins the arguments unquoted, and the deployer's own arguments are among them. Node advises against it (DEP0190) [doc].
- `pnpm.cmd` by name: Node refuses it without a shell, with `EINVAL` [measured].
- `node $npm_execpath`: pnpm 12 from corepack sets it to a native `pnpm-native.exe`, which Node cannot run as a script [measured].

A throwaway version of the first point was tried on `35bfd06` with `--dry-run`: it built and reached `--dry-run: exiting now.` with exit 0, both on Windows Node under Wine and on Linux with no `pnpm` on the `PATH`. With no `.secrets` and no Cloudflare login, it printed wrangler's own error and `Could not list the secrets on the Worker` [measured].

## Done when

- [x] No script starts `pnpm` by name: `grep -rn '"pnpm"' scripts` finds nothing.
- [x] On Linux, in a scratch clone with dependencies installed and five dummy values in `.secrets`, `node scripts/deploy.mjs --dry-run` with `PATH=/nonexistent` (`node` by its full path) builds and exits 0. Today it exits 1 and prints nothing.
- [x] The same dry run passes on Windows Node under Wine, started as `pnpm run deploy --dry-run` with pnpm from corepack (steps below).
- [x] A program that cannot start is named, with its error code, in each of the three functions. Say in the handoff how each was made to fail.
- [x] `pnpm run deploy --name graeae-test --wait` still deploys from Linux, once with no `.secrets`, so that `secret list` runs for real.
- [x] `pnpm logs` still finds the account without `CLOUDFLARE_ACCOUNT_ID`.
- [x] `CHANGELOG.md` has the fix. Deployers check out the newest tag, so it reaches them only with the next release.
- [x] Typecheck, lint and `pnpm test` pass.

**Out of scope:** an automated test (Vitest runs in the Workers runtime, which cannot start programs, and there is no seam for scripts), running `pnpm test` or the other bash scripts on Windows, and the README's requirements, which are right once this is fixed.

## Windows Node under Wine

Everything goes in one scratch directory outside the repo.

1. `nix-build '<nixpkgs>' -A wineWow64Packages.stable -o wine`. Set `WINEPREFIX` to a folder there, `WINEDEBUG=-all`, `WINEDLLOVERRIDES="mscoree,mshtml,winemenubuilder.exe="` (without the last, Wine writes file associations and icons into `~/.local/share`) and an empty `DISPLAY`, then run `wine/bin/wineboot -i`.
2. Unpack `node-v24.22.3-win-x64.zip` from nodejs.org as `node/`, checked against its `SHASUMS256.txt`. Set `WINEPATH` to that folder as Wine sees it (`Z:\…\node`), and `COREPACK_ENABLE_DOWNLOAD_PROMPT=0`.
3. Give every `wine` command plain files for stdin, stdout and stderr. Node under Wine cannot open a Unix pipe and stops with `EBADF`.
4. `wine node/node.exe node/node_modules/corepack/dist/corepack.js enable pnpm` writes the three `pnpm` files.
5. In a scratch clone, add `nodeLinker: hoisted`, `packageImportMethod: copy` and `verifyDepsBeforeRun: false` to `pnpm-workspace.yaml`, then `wine cmd /c pnpm install --frozen-lockfile --ignore-scripts` (about 30 s). The default layout fails under Wine, on its symlinks; given as flags instead, `pnpm run` goes back to that layout and reinstalls.
6. Put five dummy values in the clone's `.secrets`, then `wine cmd /c pnpm run deploy --dry-run`. Never leave out `--dry-run` here.

## Not yet known

- Whether anything later in a deploy fails on a real Windows machine: the upload itself, `wrangler login` and pnpm's default layout were not reached under Wine [unverified]. It does not hold this ticket open; the next deploy from Windows will tell.

## Comments

> *This was generated by AI during triage.*

Until a release has the fix, a Windows deployer can install pnpm as a standalone `pnpm.exe` instead of through corepack. Under Wine, Node started one from the `PATH` [measured]; no whole deploy was run that way.

> *This was generated by AI during implementation.*

**Implementation (2026-12-23): fixed in `8e212e69`, checked on Linux, on Windows Node under Wine, and on `graeae-test`.**

**Cause.** graeae's code, the two faults above. Both were reproduced before the fix: the silent exit 1 and the `TypeError`, each on Linux with `PATH=/nonexistent` and under Wine with pnpm from corepack [measured].

**What changed.**

- `scripts/package-bin.mjs` is the one helper: the path of a package's own program, from its `package.json`. `deploy.mjs` and `scripts/logs/pull.ts` start it with `process.execPath`.
- `run()`, `runEchoed()` and `secretsOnWorker()` print `Could not run <program and arguments>: <code>` on stderr and exit 1.
- `CHANGELOG.md` has it under "Unreleased".

**How it was checked** [measured].

- **Dry runs.** Exit 0 with a fresh build on both: Linux with `PATH=/nonexistent`, and `pnpm run deploy --dry-run` under Wine 11 (Node 24.22.3 win-x64, pnpm 12.9.0 from corepack).
- **A program that cannot start.** On Linux, a preloaded module (`node --import`) made `process.execPath` name a missing `/gone/node`. From the first read on, that fails `run()` when `.secrets` is there and `secretsOnWorker()` when it is not; from the second read on, the build passes and `runEchoed()` fails. Each named the program and `ENOENT`, and exited 1.
- **What had to stay.** A build broken by a missing import and an argument wrangler does not know each exit 1. With no Cloudflare login, wrangler's own error is printed, then `Could not list the secrets on the Worker`. A Worker name that does not exist still counts as having no secrets, so the missing ones are listed and nothing is deployed.
- **The real deploy.** `pnpm run deploy --name graeae-test --wait` from Linux with no `.secrets`: version `40b4df7e-a80c-4cc1-8b03-f8b1c84f00fa`, served after 1 s.
- **`pnpm logs`.** The token in `.logs/cloudflare-token` has expired, so no lines were pulled. With the calls that need the token stubbed, `pull.ts` ran the real `wrangler whoami` without `CLOUDFLARE_ACCOUNT_ID` and queried the account that `wrangler whoami` prints.
- **Tests.** Typecheck and lint pass. `pnpm test` passes on `8e212e69`: 606 in Vitest, 133 in the browser. An earlier run with Vitest and the journeys side by side, not as `pnpm test` orders them, failed 3 tests and 1 journey: storage calls timed out while the process group was throttled at its memory limit (1.75 GiB). None of them failed in the ordered run.

**Left.** What "Not yet known" says: a whole deploy on a real Windows machine. No member was invited, and the Wine scratch directory is deleted.
