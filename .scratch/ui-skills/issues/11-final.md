# Final cross-discipline review

Type: task
Status: ready-for-agent
Blocked by: 10
Spec: ../spec.md

Skill: `better-interface, then interface-review` (`~/.claude/skills/better-interface, then interface-review/SKILL.md`).
Captures: `GRAEAE_CAPTURE=p11-final`, against the label of the last merged phase (the orchestrator names it in the worker's prompt).

## What to do

Run `better-interface` over the whole UI as it now is and fix every finding above nit. Then `interface-review` over the effort's whole diff (base: the commit `main` was at before ticket 01, named in the spec) for anything introduced or regressed. Base is local; no `gh`, no fetch, no worktree outside the repo.

## Done when

The spec's quality bar holds for this phase: tests, perf, captures, both design reviews with no `worse` and no blocking finding, and the Opus code review. Then it is merged into `main` and deployed to `graeae-test`.

## Comments
