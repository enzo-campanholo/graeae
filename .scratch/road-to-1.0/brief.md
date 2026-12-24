# Every agent on the road to 1.0

Read first: `CLAUDE.md`, `PRODUCT.md`, `GLOSSARY.md`, `CODING_STANDARDS.md`, `docs/agents/*.md`,
[map.md](map.md), then your ticket. Skim `CHANGELOG.md` for what is done.

- **The owner is away.** Ask nothing: decide, and write down what and why. Never reverse a decision
  the owner recorded (spec, ADRs, `docs/design/decided.md`, ticket comments); question it in your
  report instead.
- **The machine has 7.5 GB of RAM and other agents are on it.** Start no subagents. One heavy
  command at a time. `pnpm test`, `capture` and `perf` queue by themselves (`scripts/heavy.sh`); put
  any other browser run behind the same script. Stop every server and browser you start.
- **Node** runs only as `bash scripts/shell.sh '<command>'`. Install no new dependency. A new
  worktree needs `pnpm install --frozen-lockfile --prefer-offline` once.
- **Do not** push, merge, deploy, publish anything outside this machine, or call Cloudflare, unless
  your task says so. Keep out of other worktrees, `src/app/lib/dino/`, the dino parts of
  `Stage.svelte`, `feat/persona4-theme` and `.references/`.
- **This repository is public.** Nothing personal goes into it: no real names, addresses, tokens or
  the hostname of anyone's instance beyond what the repo already names.
- **Report what you saw.** Label claims as `docs/research/README.md` does. A check that failed or was
  skipped is said as such. No finding is better than a weak one: leave out what you could not show.

## For an investigation

Change no product code. Write the findings file your ticket names, and commit it. Each finding:

- what happens, to whom, in which ordinary scene, and how often;
- how you know: the steps, a failing test or a screenshot, with `file:line`;
- the cause, and the smallest change that removes it, with the files and tests it touches;
- size (S under an hour of an agent, M, L), risk, and a verdict: **do before 1.0**, **after**, or
  **leave**, with the reason.

Put the findings in order of what they are worth, best first, and end with what you looked at and
found sound, so nobody looks again.

## For a build ticket

- Work test first (`mattpocock-skills:tdd`) and commit each part as it passes, so that a rate limit
  or a crash loses little. The account's limit is shared by every agent: read what you need, not
  everything, and do not repeat a check that already passed on the same files.
- While building, run the test files you touch. Run the whole `pnpm test` once, at the end. The media
  loopback's timing test is known to fail on `main` too (`.scratch/dino-leaderboard/issues/04-*.md` on
  `feat/dino-leaderboard`): name it if it fails, and do not chase it.
- Finish with a handoff under your ticket's `## Comments`: what changed, how it was checked, what you
  decided and what is left. Tick what holds. Leave `Status:` for the orchestrator.
