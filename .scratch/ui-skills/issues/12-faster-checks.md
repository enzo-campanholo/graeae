# A faster check loop

Type: task
Status: ready-for-agent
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
