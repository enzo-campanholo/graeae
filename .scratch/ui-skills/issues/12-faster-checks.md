# A faster check loop

Type: task
Status: resolved
Blocked by: none
Spec: ../spec.md

The UI skills pass runs `pnpm test`, `capture` and `perf` many times a day, on a machine whose
agents share one cgroup (throttled at 4352 MB). The owner asked for a faster, lighter loop for
the workers and reviewers, as long as nothing breaks.

## What to do

Make `pnpm test`, `pnpm capture` and `pnpm perf` faster and lighter without weakening any check:
the same counts or more, nothing skipped, no assertion loosened, no production timing changed,
nothing new reachable in the production build. Measure before and after, and write the findings
to `docs/research/faster-checks.md`. Branch `chore/faster-checks`, from `main` at 85cfe11.

## Done when

Typecheck, lint, `pnpm test` twice, `pnpm capture` and `pnpm perf` pass on the branch; the
production build holds no sample code; an Opus code review (Standards, Spec, correctness) finds
nothing blocking. It merges into `main` and into `feat/ui-skills`. It changes no app behaviour,
so it needs no deploy unless the review finds that the production build changed.

## Comments

### Closed (orchestrator)

Branch chore/faster-checks, merged into main at fc732a95 (fast-forward) and into feat/ui-skills.
Code review: round 1 changes required (B1 the build key missed direct dependencies, B2 it missed
the preview redirect, B3 builds outside git; S1 to S3), all fixed in cd97d367; round 2 approved
with one should (shell.sh held the cache lock through the command) and one nit (the build skip
inside another repository), both fixed by the orchestrator in fc732a95. Numbers on this machine:
`pnpm test` 525 s to about 400 s, `pnpm capture` 131 s to 61 s, a shell start 1.5 s and 281 MB to
60 ms, peak about 2.4 GB; 590 Vitest and 84 browser tests pass, two flaky journeys fixed
(`language.spec.ts:80`, `moves.spec.ts:236`). Details in `docs/research/faster-checks.md`. No
deploy: no app code changed. The worktree and branch are removed.
