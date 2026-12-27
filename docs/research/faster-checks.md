# Making the check loop faster without weakening it

Measured 2026-12-12 on this machine (7.5 GB, the `app-t3code.slice` at MemoryHigh 4352M), against
Playwright 1.65.1, Vitest 5.1.0, Vite 8.3.8, `@cloudflare/vite-plugin` 1.69.1, wrangler 4.162.0 and
Chromium 158.0.8127.107 from `shell.nix`, from graeae `85cfe11e` (before) to branch
`chore/faster-checks` (after). Every run is on the fakes.

Labels: **[source]** read in this repo at `85cfe11e` or the branch, **[doc]** stated in a tool's
documentation, **[measured]** from a run on this machine, **[inferred]** reasoned from these,
**[unverified]** an open gap.

## Answer

| Run | Before (`85cfe11e`) | After (branch) | Peak memory before → after (process tree, PSS) |
| --- | --- | --- | --- |
| A command's start (`nix-shell --run` → `scripts/shell.sh`) | 1.2–1.8 s, 281 MB | 60 ms, a few MB | 281 MB → ~0 |
| `pnpm test`, first run on a change | 525 s (8 m 45 s), 2 journeys failed, 3 skipped | ~401 s (6 m 41 s), all passed | 2370 MB → 2440 MB |
| `pnpm test`, again on unchanged code | as above | 397–398 s (6 m 38 s) | as above |
| `pnpm capture` | 131 s | 60–63 s | 3248 MB → 2164–2187 MB |
| `pnpm perf` | 22 s | 22 s (18 s with the build skipped) | 1526 MB → 1528 MB |

Same counts or more everywhere: Vitest 40 files and 590 tests, Playwright 84 tests (before: 79
passed, 2 failed, 3 skipped behind the failures), capture 3 tests and 180 shots, perf 1 test. No
test was skipped, no assertion loosened, no timing in the app changed.

What changed, biggest first:

1. **The media client's loopback runs beside the journeys** (`playwright.config.ts`: `workers: 2`
   overall, `workers: 1` on each journey project). The journeys still run one at a time on the one
   instance; the loopback needs no app. Playwright half: 481 s → 365 s.
2. **`pnpm capture` drops its 350 ms wait before each of its 180 shots and its second server**
   (`vite dev`, 1 GB). The samples are shot in the fake-media build under the same `vite preview`
   as the journeys. 131 s → 60 s, and 1.1 GB less at its peak.
3. **Seam 1 runs three files at a time** (`vitest.config.ts`). 39–41 s → 29–34 s, +110 MB.
4. **`scripts/fake-media-build.sh` skips the build on unchanged code**: 3–4 s → 30 ms a run.
5. **`scripts/shell.sh`** replaces `nix-shell --run`: 1–2 s and 280 MB a command → 60 ms.
6. Two journeys that failed on `main` under load now wait for the animation they measure.

## Evidence

### Before: where the time went

- **[measured]** `pnpm test` at `85cfe11e` (run `b-test`, after the watchdog's false alarms of
  15:42–15:50 were over): build 4.1 s; Vitest 38.9 s (Duration 38.18 s, 40 files, 590 tests; the
  slowest files `relay.test.ts` 12.4 s, `people.test.ts` 9.5 s, `you.test.ts` 6.9 s); Playwright
  481 s (79 passed, 2 failed, 3 skipped). Peak process-tree PSS 2370 MB, slice peak 3207 MB with
  everything else on the machine.
- **[measured]** Inside Playwright, the journey projects' test times sum to 345 s, all in one worker
  (`workers: 1` at `85cfe11e`), and the media client's loopback (`test/loopback`) to 130 s, run after
  them in the same worker. The loopback needs no app server: it is the real media client against a
  stand-in media server **[source]** (`playwright.config.ts`, `test/loopback/`).
- **[measured]** `pnpm capture` at `85cfe11e` (`b-capture`): 131 s, of which build 4 s and Playwright
  126.6 s (samples 21.6 + 9.5 s, journeys 88.6 s). Peak tree PSS 3248 MB, of which `vite dev
  --mode fake-media` (the samples' server) 1002 MB and `vite preview` with workerd ~570 MB.
- **[measured]** `pnpm perf` at `85cfe11e`: 22 s (build 3.7 s, Playwright 17.7 s). Peak 1526 MB.
- **[measured]** `nix-shell --run true`: 1.24–1.8 s and 281 MB peak RSS, on every command.

### After: the final runs

- **[measured]** On the branch's head, through the pnpm scripts: `pnpm typecheck` and `pnpm lint`
  exit 0; `pnpm test` twice, each 40 files and 590 tests (Duration 28.5 s and 28.3 s) then 84 passed
  in Playwright (6.1 m), 397 s and 398 s, peak tree PSS 2440 and 2441 MB; `pnpm capture` 3 passed in
  61 s, 180 shots, peak 2178 MB; `pnpm perf` 1 passed in 18 s, peak 1501 MB. All four found the
  build already made and skipped it; a first run on a change builds first, 3–4 s more.

### 1. The loopback beside the journeys

- **[source]** The journeys share one instance and `/setup` signs the owner out of every other
  device, so two journeys cannot run at once on one instance (`CLAUDE.md`, `test/browser/app.ts`).
  The loopback starts no app and no instance.
- **[doc]** A project's `workers` caps that project's parallel workers below the config's
  (<https://playwright.dev/docs/api/class-testproject#test-project-workers>). With `workers: 2` and
  `workers: 1` on every journey project, the journeys keep one lane, in their dependency order, and
  the loopback takes the other.
- **[measured]** Branch run `n1-test`: 84 passed in 365 s (6.1 m), exit 0. Journey test times sum to
  351 s (345 s before), the loopback's to 129 s (130 s before): neither slows the other. Peak tree PSS
  2421 MB (2370 MB before): about 2.2 GB while the loopback runs beside the journeys in the first
  140 s, 1.7 GB after, and the peak from a many-member journey, as before. Slice peak 3314 MB.
- **[inferred]** Each test still runs alone in its browser context against the same server with the
  same timeouts; only when the loopback runs changes.

### 2. `pnpm capture`: one server, no fixed wait

- **[source]** A page with `?sample` draws from `$sample` and asks the instance nothing: the room,
  rooms, You, invite and owner pages skip their loads when a sample is set, and `/api/log` takes
  lines only from remembered devices (`src/app/sample/`, `src/app/router/router.svelte.ts`). So the
  samples can run on the journeys' empty instance without leaving anything in it. `vite.config.ts`
  now resolves `$sample` to the samples under `pnpm dev` and in the fake-media build only; the
  production build still gets `sample/none.ts`.
- **[doc]** `animations: "disabled"` on a screenshot: "finite animations are fast-forwarded to
  completion, so they'll fire `transitionend` event; infinite animations are canceled to initial
  state" (<https://playwright.dev/docs/api/class-page#page-screenshot-option-animations>). The 350 ms
  wait was for the colours' 150 ms transitions and the 180–240 ms arrivals, which this already ends.
- **[measured]** Two branch runs (`fc-new`, `fc-new2`): 3 passed, 181 files each, 63 s and 60 s,
  peak tree PSS 2187 and 2164 MB. Against the `85cfe11e` set, 142 of 180 shots are byte-identical.
  Of the rest, pixel by pixel: 16 differ by at most 5 levels in at most 19 pixels (antialiasing);
  the invites and rooms pages show the run's random port and ids; the usage figure reads 21 GB
  against 22 GB, as the journey sets the budget from usage that grows with the run's length; and
  two shots differed by a tooltip.
- **[measured]** The two tooltip shots leant on the wait. In `room--sample-rail` the pointer rests
  on "Show the bar", whose tooltip opens after 400 ms (`tooltip-provider.svelte`'s `delayDuration`):
  `85cfe11e` caught it after its 350 ms and the screenshot's own time; without the wait it was
  missing. In `room--member-reconnecting` a "Hide the bar" tooltip was still closing when the
  pointer moved away. The scripts now wait for what each shot means: the rail's tooltip open (its
  accessible description), and no tooltip after the pointer leaves. With that, the second run
  matches `85cfe11e` in both, and its rail tooltip's key is drawn at full colour where `85cfe11e`
  caught it mid-transition.
- **[measured]** The final run (`fc-final`, an hour after the `85cfe11e` set) differs from it only as
  above, and in the usage pages' marker for today on the month's bar, one pixel along.
- **[inferred]** Where the 70 s went: the wait alone is 180 × 350 ms = 63 s, and `vite dev`
  transforms modules on request where the build serves them ready.
- **[inferred]** The capture flake at `journeys.capture.ts:120` ("`· you`" link not visible in 5 s)
  came from the machine being short of memory with `vite dev`'s 1 GB on top of the rest (the slice
  was capped at 1.79 GB then). **[unverified]** It did not recur in the runs here, but it did not
  happen in the `85cfe11e` run here either.

### 3. Seam 1 at three files

- **[measured]** `vitest run --maxWorkers=N`, two rounds each: two files 41.5 s and 39.0 s, peak 839
  and 832 MB; three files 34.3 s and 28.6 s, 947 MB; four files 40.9 s, 1036 MB. Every round 40 files
  and 590 tests passed. Seam 1 runs alone before Playwright, so 950 MB stays under the browser half's
  2.4 GB peak.
- **[source]** Every test starts a fresh instance on empty storage with its own fake clock
  (`startInstance` in `test/harness.ts`), and the Workers pool gives each test file its own
  runtime. **[inferred]** How many files run at once changes no test.

### 4. The build, skipped when nothing it reads changed

- **[source]** `scripts/fake-media-build.sh` keys the build on: the mode; `git describe --always
  --dirty`, the stamp the build writes into every log line (`vite.config.ts`'s `build()`); the
  contents of every file git does not ignore outside `test/`, `scripts/`, `docs/`, `.scratch/`,
  `.githooks/` and `*.md`, which the build never imports; the env files; and
  `node_modules/.pnpm/lock.yaml`, pnpm's record of every package it installed, direct ones included
  (missing, the key matches nothing). The key is written into both `dist/client/` and
  `dist/graeae/` after the build succeeds, and both must match, as must
  `.wrangler/deploy/config.json`, which must point `vite preview` at `dist/graeae/`. Outside a git
  checkout it always builds. (Before the review fixes below it read `node_modules/.modules.yaml`,
  which lists only hoisted transitive packages.)
- **[inferred]** The key does not see hand edits inside `node_modules`, variables in the
  environment that change the build (`NODE_ENV`, `VITE_*`, `CLOUDFLARE_ENV`), or files a global
  gitignore hides. None comes up in normal use; after one, `rm -rf dist`.
- **[measured]** A second run on unchanged files: 23–54 ms. A production `vite build` removes both
  key files, so the next run builds. A line added to `src/shared/log.ts`: builds; taken out again:
  builds; a line added to `test/harness.ts`: skips.
- **[inferred]** Vite empties both output folders at the start of each build, so a build of another
  mode, or one that fails part way, leaves at least one key file gone.

### 5. `scripts/shell.sh`

- **[source]** It sources `nix print-dev-env` output cached in `~/.cache/graeae/shell/`, keyed on
  `shell.nix` and the nixpkgs path it resolves to, with a `--profile` GC root so the store paths
  stay, under a lock.
- **[measured]** First run 1.28 s, then 62 ms. Its environment differs from `nix-shell --run`'s only
  in `name`, `out`, `NIX_LDFLAGS`, `TMPDIR`, `SHELL` (bash against bash-interactive) and the first
  `PATH` entry. Exit codes pass through; its temporary build directory is removed.

### 6. Two journeys that failed on `main`

- **[measured]** At `85cfe11e`, `language.spec.ts:80` failed (`cancelBox.y` 578.30 against
  `pickBox.y` 578.57) and `moves.spec.ts:236` failed (`toBeCloseTo` off by 0.75 px), and three
  journeys after them were skipped. Both measure boxes while an arrival runs: the notice rises 4px
  over 180 ms (`FootPanel`), the owner overlay scales in from 98.5% over 220 ms.
- **[source]** Each now waits for its animations to finish before measuring, as `moves.spec.ts`'s
  other layout checks already did (`settled`). The comparisons and tolerances are unchanged.

## Tried and rejected

- **Two instances, so journeys run two at a time.** One more `vite preview` with workerd is
  ~550 MB **[measured]**, and a second journey lane adds its browsers' peaks to the first's
  **[inferred]**: about 3 GB, over the 2.5 GB a heavy run may take.
- **`wrangler dev` or a bare `vite preview` instead of `pnpm exec vite preview`.** Ready in 1366 ms
  and 1459 ms against 1950 ms, 532–545 MB against 558 MB **[measured]**: half a second, once a run.
- **Shorter instance timers through a seam** (faltering 30 s, grace 30 s, reconnecting 10 s). They
  are the app's real timings, which Seam 2 runs on without a clock **[source]**; shortening them
  would test other timings.
- **Shorter "no message" waits in Seam 1** (`WAIT_MS`, 2 s, in 7 places in `people` and `you`).
  A shorter wait would let a late message pass unseen **[inferred]**.
- **Larger steps in `relay.test.ts`'s eleven hours** (9 s steps, ~9 s of CPU). The steps are what
  lets heartbeats happen in between **[source]**.
- **Chromium flags that share renderer processes.** They would change what the journeys run on.
- **Playwright's clock.** Seam 2's instance has no test clock and the loopback's WebRTC runs in
  real time **[source]**.
- **Vitest at four files.** No faster than two, and 200 MB more **[measured]**.

## Review fixes

From the code review of the branch (`.review/faster-checks/review-code.md`, outside
the repo):

- **`scripts/fake-media-build.sh`** keys on `node_modules/.pnpm/lock.yaml` instead of
  `.modules.yaml`, which has no direct dependency, so a `pnpm install` after a build changes the
  key; skips only while `.wrangler/deploy/config.json` points `vite preview` at
  `dist/graeae/wrangler.json`, since a build with `--outDir` elsewhere moves preview there and
  leaves `dist/` and its keys as they were; always builds outside a git checkout, where
  `git ls-files` hashes nothing; runs `pnpm exec vite`, so it works outside `pnpm run`; and says in
  its header what the key does not see.
- **[measured]** Each case, run in this worktree: after a build, a line appended to
  `node_modules/.pnpm/lock.yaml` builds, then skips; putting it back builds, then skips; with the
  file moved away, it builds every time. After `vite build --mode fake-media --outDir /tmp/fc/outdir`
  (which pointed `config.json` at `/tmp/fc/outdir/graeae/wrangler.json`), it builds and points
  `config.json` back at `dist/`, then skips. With `.wrangler/` deleted, it builds once, then skips.
  In a copy of the checkout without `.git` it builds on every run, writing no key. On the unchanged
  tree: 23–27 ms, skipped.
- **`scripts/shell.sh`** runs `nix --extra-experimental-features nix-command print-dev-env`, so it
  needs no Nix setting `nix-shell` did not; takes the lock only where there is `flock`; writes the
  copy from its cache folder, so it names no checkout (a `v2` in the key makes the copy anew); runs
  the command in a subshell, so one that ends in `exec` still has its temporary directory removed;
  removes a half-written copy when `print-dev-env` fails; prints a usage line without one
  argument; and says how to clear the cache and the GC roots it leaves.
- **[measured]** A new copy took 1.22 s, then 50 ms a start; `out` is now
  `~/.cache/graeae/shell/outputs/out`. `exit 7` exits 7; a command ending in `exec true` leaves no
  temporary directory; no argument exits 2 with the usage line; a broken `shell.nix` exits 1 and
  leaves only the lock file in the cache.
- **[measured]** After the fixes, `pnpm typecheck` and `pnpm lint` exit 0, and one `pnpm test`, which
  built first as `HEAD` had moved, passed 40 files and 590 tests then 84 journeys in 400 s, peak
  tree PSS 2459 MB.

## 2026-12-24: the lanes stopped overlapping, and the push ran everything twice

Measured on the same machine, from `0379bcd1` (before) to branch `perf/faster-checks` (after),
with 623 Vitest tests and 175 in Playwright in every run.

| Run | Before | After |
| --- | --- | --- |
| Playwright half | 11.5 and 12.0 min | 9.3 and 9.3 min |
| `pnpm test` | 722 s | about 590 and 595 s, without the wait for the lock |
| A push right after `pnpm test` passed on the same files | `pnpm test` again | under 1 s |

- **[measured]** The media client's loopback had stopped running beside the journeys: the first
  journey after the ownerless ones started at 131.6 s, once the loopback was over, and the second
  worker sat idle from then on.
- **[source]** Playwright groups projects into phases by their `dependencies` and starts a phase only
  when the one before has ended. `a0f2aa3f` gave the journeys a dependency, `no owner yet`, which put
  them a phase after the loopback. The loopback and the deploy folder now depend on it too, so they
  share the journeys' phase.
- **[source]** `scripts/test.sh` keeps a hash of what a whole passing `pnpm test` ran on: every file
  git does not ignore but Markdown, docs and tickets, the env files, the installed packages, Node
  and Chromium. The pre-push hook skips the suite only when the hash still matches in that checkout.
  `pnpm test` itself always runs everything, and a run with arguments, or one during which a file
  changed, is not kept.
- **[measured]** Peak tree PSS 2565 and 2471 MB, against 2424 and 2123 MB before, each time in the
  journeys after the loopback has ended, so the overlap does not set it. While the two lanes overlap it
  stays under 2260 MB.

**Where the journeys' time goes** **[measured]**, from Playwright's own steps: of about 590 s, some
200 s is waiting on the app's real timers, the 10, 20 and 30 seconds of reconnecting, grace and
faltering. In one full run and in 1 of 24 repeats of `stage.spec.ts:247`, a member whose page had
closed was counted as lost, and `leave()` waited out their 30-second grace. Why that socket closed
uncleanly is **[unverified]**; closing the pages one by one, or 300 ms later, showed no clear difference.

**Tried and left out:**

- **Traces off.** 64 journeys took 2.2 min either way **[measured]**.
- **Typecheck and lint at once in the pre-commit hook.** 17 s against 20 to 22 s, for 600 MB more
  **[measured]**.
- **A second instance for a second lane of journeys.** Still ruled out by the 2.5 GB a heavy run may
  take. It would bring the Playwright half to about 6 minutes **[inferred]**, for about 500 MB more for
  the server and another browser on top.

## 2026-12-24, later: fewer journeys, and shared waits

From `2f9700b8` (before) to branch `perf/trim-tests` (after), on the same machine. Which journeys
went, what covers each and what was folded where is in ticket 76.

| Run | Before | After |
| --- | --- | --- |
| Tests | 623 Vitest, 175 Playwright | 623 Vitest, 170 Playwright |
| Playwright half | 9.3 and 9.3 min | 6.7 min |
| `pnpm test` | about 590 and 595 s | 432 s |

- **[measured]** Peak tree PSS 2545 MB, as before. The changed journey files had passed twice in a
  row, 84 of 84.
- **[source]** A journey that said a tab that only shares reports no usage waited 43 s for what the fake
  media client makes certain: it answers null without a receiving connection, and a report is made
  only from an answer. Another journey asserts that such a tab has no receiving connection.

## 2026-12-24, last: a pool of its own, and two copies of the app

Branch `perf/own-memory`, on top of `perf/trim-tests`. The 2.5 GB a heavy run could take, above, was
what fits beside the agents in the memory they share; a run now has its own 3.5 GB (`scripts/heavy.sh`).

| `pnpm test` | Whole run | Playwright half | Peak tree PSS |
| --- | --- | --- | --- |
| One copy, two workers | 432 and 442 s | 6.7 and 6.8 min | 2545 and 2600 MB |
| Two copies, three workers | 328 and 308 s, one loopback failure | 4.8 and 4.6 min | 3160 and 3379 MB |
| **Two copies, two workers** | 357, 351 and 343 s | 5.4, 5.3 and 5.1 min | 3447, 3521 and 3277 MB |

- **[measured]** The scope never reached its limit in the run watched for it, where its anonymous memory
  peaked at 1844 MB; much of the
  PSS is mapped files. The machine kept about 2.4 GB available throughout.
- **[measured]** With three workers a loopback test missed its 10 ms by 0.4 ms once in two runs, and never
  in ten full runs with two workers. That the extra journey caused it is **[inferred]**.
- **[source]** Each copy is a `vite preview` process with its own in-memory instance. Vite stops a second
  preview of a project unless it is given `--bypass-lock`; the check only guards against starting the same
  one twice.

## 2026-12-26: the same branches, with 1.0 and the leaderboard merged in

| `pnpm test` | Whole run | Playwright half | Tests |
| --- | --- | --- | --- |
| `main` (`d6f0c254`) | about 1,220 s | 19.8 min | 776 Vitest, 248 Playwright |
| `perf/faster-checks` | 1,124 s | 18.1 min | the same |
| `perf/trim-tests` | 971 s | 15.6 min | 776 Vitest, 243 Playwright |
| `perf/own-memory` | 619 and 622 s | 9.7 and 9.7 min | the same |

- **[measured]** One run each but for the last. `main`'s whole run is its Playwright half and its Vitest run
  added up; other agents were at work on the machine during it.
- **[measured]** `gone.spec.ts` is now the longest file on the first copy, 189 s for 8 journeys, most of it
  the app's real timers.

## 2026-12-27: the whole suite on GitHub, not in the pre-push hook

From `main` (`af344be0`) to branch `ci/tests-on-github`. A push no longer runs the suite here; GitHub runs it
on seven standard runners at once (`.github/workflows/tests.yml`), free for a public repo. The hash that let the
hook skip a suite these files had just passed went with the hook.

| The whole suite | Time | Passed |
| --- | --- | --- |
| Here, in the pre-push hook | about 10 min 23 s | 4 of 4 |
| GitHub, one runner, before the tests of ticket 04 (`flaky-sound-tests`) were fixed | 11 to 12 min | 4 of 12 |
| GitHub, seven runners, six of the seven fixed | about 5 min | 11 of 12 |
| **GitHub, seven runners, all seven fixed** | 4 min 22 s to 5 min 11 s | 12 of 12 |

- **[measured]** A run uses 22 to 24 machine minutes in all, over the seven runners.
- **[measured]** The parts list the same 243 Playwright tests as the whole suite, each once.
- No test was removed or loosened, and none is retried.
