# graeae

## Agent skills

### Issue tracker

Issues are markdown files under `.scratch/<feature>/` in this repo. `docs/agents/issue-tracker.md` gives their conventions and the steps for closing one.

### Triage labels

The five default triage roles, each recorded as a `Status:` line in the issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Research

Findings go in `docs/research/<topic>.md`. See `docs/research/README.md`.

## Working in the repo

Node, pnpm and `GRAEAE_CHROMIUM` (the Chromium any Playwright script launches, as `executablePath`) come from `shell.nix`: run commands as `bash scripts/shell.sh '<command>'`, which is `nix-shell --run '<command>'` from a cached copy of the environment (60 ms and a few MB a start instead of nix-shell's 1–2 s and 280 MB; the script says how the copy is kept). The shell outside it has no `node`.

- `pnpm dev`: the whole app locally (Worker, Durable Object and front end), on the real media server, so sharing needs real secrets in `.dev.vars`. `pnpm dev:fake-media` runs it on the fakes instead.
- `pnpm test`: builds the front end with `--mode fake-media` (unless `dist/` already holds that build of the same files: `scripts/fake-media-build.sh`), runs the tests in the Workers runtime (Vitest), then the browser journeys one at a time and, beside them, the media client's loopback (Playwright, `test/loopback`: the real media client in Chromium against a stand-in media server) and the button's deploy script (`test/deploy`, no browser); a report gives both counts and the exit status. Once a build exists, `pnpm exec vitest run <file>` runs one file and `pnpm exec playwright test <file> -g <name>` one journey. Every test runs on the fakes; nothing automated may call Cloudflare.
- The whole suite runs on GitHub, in about 5 minutes, after every push that carries code (`.github/workflows/tests.yml`; `scripts/test-part.sh` splits it over seven machines). No hook runs it here. While building, run the test files you touch; run the whole `pnpm test` here only when GitHub cannot. After a push, wait for the run of your last commit with code: `gh run list --workflow tests.yml --event push --commit <full sha>` gives its state (without `--event push` it also lists the pull request's run, always skipped), and `gh run view <id> --log-failed` what failed (`gh run watch` does not work with this machine's token). Until it has passed, do not merge the branch, deploy it or call the work done. A failed browser part keeps its traces: `gh run download <id>`. Do not run a failed part again to get it to pass: find the cause, or name it in a ticket.
- `pnpm typecheck`, `pnpm lint`.
- `pnpm capture`: screenshots of every surface and state on the fakes, at 1920x953 and 1366x768, dark and light, and of the room on a phone (390x664 and 750x342, with touch), into `.review/captures/<label>/` with a contact sheet (`GRAEAE_CAPTURE=<label>`, and `GRAEAE_CAPTURE_AGAINST=<label>` to compare with an earlier set). It is not a test; see `scripts/capture/`.
- `pnpm perf`: times each move around the app on the fakes and fails when one flashes a loading state (painted for under 300ms). `GRAEAE_PERF_RTT=60` adds a round trip to HTTP and the sockets. Not a test; see `scripts/perf/`.
- `pnpm run deploy`: see `scripts/deploy.mjs`.
- `deploy/`: what Cloudflare's "Deploy to Cloudflare" button copies into a deployer's own repo. A copy is never updated, so its `deploy.mjs` only fetches the newest release and runs that release's `pnpm run deploy --name <Worker>`, which every release must keep working.
- `pnpm real-media`: one member of a deployed instance in a real Chromium, on the real media server, driven by typed or piped commands; not a test. See `scripts/real-media/member.ts`. Every owner action (signing this machine in, rooms, invites, removing members) goes through `pnpm as-owner` (`scripts/owner.ts`); `/setup` signs the owner out of every other device.

This machine has 7.5 GB of RAM: at most two agents run at once, subagents and delegates included. `pnpm test`, `test:browser`, `capture` and `perf` queue behind each other by themselves (`scripts/heavy.sh`), then behind artifactory's heavy commands. Each runs in a memory pool of its own, up to 3.5 GB, outside the one the agents share, so stopping an agent may leave its run going (`systemctl --user stop graeae-heavy.slice` ends it, whoever's it is).

Review a change in at most three rounds. After the first, review only the fixes and what they affect. If problems remain after the third, stop and ask the owner.

While working a ticket, ask the owner only for what no agent on this machine can do (a second machine, a Windows browser, a secret), all of it in one message with each step written out. For webrtc-internals numbers, ask for the saved dump file (`scripts/real-media/webrtc-dump.ts` reads it).

Sharing a window of a browser that also holds a watching graeae tab (another profile or the same one) sends that tab's sound back out, and it loops until the watching tab is muted. To share and watch on one Windows machine, use two browsers, as `scripts/owner-checks.sh` does.

Seam 1 tests use the harness in `test/harness.ts`: HTTP, sockets, the test's clock, the fake media server's controls (`instance.media`) and the instance's log lines (`instance.logs()`) only. `test/harness.test.ts`, the harness's own test, may reach inside the instance.

## Logs

Before debugging a deployed instance or reading a Windows run's evidence, read `docs/logs.md`. Every log line goes through `src/shared/log.ts`; the top of that file lists the events, their fields and what is never logged.

## Migrations

Schema changes are SQL files in `src/instance/migrations/`, named `NNNN-what-it-does.sql` and numbered 1, 2, 3… with none shared or skipped. They are forward-only: never edit one that has merged.

- A ticket that adds a migration renumbers it to follow the last one on `main` after merging `main` in, and before reporting done.
- A ticket that adds a migration tests it on an instance that already holds earlier data: start the harness on the migrations before it, add data over HTTP, `restart` on the full list, and check the data over HTTP. Where today's code cannot make that data on the older schema, as with media, `test/migrations.test.ts` shows the way round.
